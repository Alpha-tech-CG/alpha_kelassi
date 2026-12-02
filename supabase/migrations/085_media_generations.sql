-- Migration 085 — Studio : vidéos animées et podcasts générés par l'IA (29/11/2026)
--
-- Un élève choisit un chapitre (ou colle un texte, ou importe un PDF), un
-- style, une voix, une durée et un format. Le serveur produit un script par
-- scènes (Gemini), que l'élève relit et modifie, puis la narration
-- (ElevenLabs) et la vidéo (Remotion Lambda).
--
-- • media_voices             : catalogue des voix proposées (lecture publique).
-- • media_generation_jobs    : une demande de génération et son avancement.
-- • media_generation_assets  : les fichiers produits (MP4, MP3, sous-titres…).
-- • usage 'media_credits'    : les crédits de génération, sur le compteur de
--                              quotas existant (migration 057), avec un montant
--                              variable par consommation.
--
-- Toutes les écritures passent par l'API (clé service) : l'élève ne lit que
-- ses propres demandes et fichiers. Retour arrière :
-- supabase/rollback/085_media_generations_rollback.sql

-- ════════════════════════════════════════════════════════════════════════════
-- 1. Catalogue des voix
-- ════════════════════════════════════════════════════════════════════════════

create table if not exists public.media_voices (
  id                text primary key,                       -- clé stable côté app
  provider          text not null default 'elevenlabs' check (provider in ('elevenlabs')),
  provider_voice_id text not null,
  label             text not null,
  gender            text not null check (gender in ('female', 'male')),
  tone              text not null check (tone in ('pedagogique', 'energique', 'calme', 'narratif')),
  description       text not null default '',
  languages         text[] not null default '{fr}',
  sample_url        text,
  is_active         boolean not null default true,
  order_index       smallint not null default 0,
  created_at        timestamptz not null default now()
);

alter table public.media_voices enable row level security;
drop policy if exists "media_voices: read active" on public.media_voices;
create policy "media_voices: read active" on public.media_voices for select to authenticated
  using (is_active or public.current_user_role() = 'admin');

-- Voix « premade » d'ElevenLabs : elles parlent français avec le modèle
-- multilingue. Les identifiants sont à vérifier avec la clé API (GET /v1/voices)
-- avant l'ouverture ; un admin peut les changer sans toucher au code.
insert into public.media_voices (id, provider_voice_id, label, gender, tone, description, order_index) values
  ('prof-claire',   'XB0fDUnXU5powFXDhCwa', 'Claire',  'female', 'pedagogique', 'Voix posée de professeure, idéale pour les cours', 1),
  ('prof-antoine',  'JBFqnCBsd6RMkjVDRZzb', 'Antoine', 'male',   'pedagogique', 'Voix claire et rassurante, rythme de cours',      2),
  ('coach-lea',     'cgSgspJ2msm6clMCkdW9', 'Léa',     'female', 'energique',   'Dynamique, pour les révisions express',           3),
  ('coach-hugo',    'TX3LPaxmHKxFdv7VOQHJ', 'Hugo',    'male',   'energique',   'Énergique, pour garder la motivation',            4),
  ('calme-ines',    'XrExE9yKIg1WjnnlVkGX', 'Inès',    'female', 'calme',       'Douce et lente, pour bien mémoriser',             5),
  ('conteur-marc',  'onwK4e9ZLuTAKqWW03F9', 'Marc',    'male',   'narratif',    'Voix de conteur, pour l''histoire et les récits',  6)
on conflict (id) do nothing;

-- ════════════════════════════════════════════════════════════════════════════
-- 2. Demandes de génération
-- ════════════════════════════════════════════════════════════════════════════

create table if not exists public.media_generation_jobs (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references public.users(id) on delete cascade,

  -- Source du cours (le texte est extrait à la création, avec les droits de l'élève).
  source_type        text not null check (source_type in ('chapter', 'lesson', 'text', 'pdf')),
  source_id          uuid,
  source_title       text not null check (char_length(source_title) between 1 and 200),
  source_text        text not null check (char_length(source_text) between 1 and 60000),
  -- L'élève a confirmé avoir le droit d'utiliser le document importé (PDF/texte).
  source_rights_confirmed boolean not null default false,

  -- Options choisies dans l'interface.
  language           text not null default 'fr' check (language ~ '^[a-z]{2}$'),
  style              text not null check (style in ('cartoon_educatif', 'tableau_blanc', 'minimal_moderne', 'anime_educatif', 'corporate')),
  voice_id           text not null references public.media_voices(id),
  duration_minutes   smallint not null check (duration_minutes in (1, 3, 5, 10)),
  formats            text[] not null default '{16:9}' check (formats <@ array['16:9', '9:16', '1:1']::text[] and cardinality(formats) between 0 and 3),
  want_video         boolean not null default true,
  want_podcast       boolean not null default false,
  include_quiz       boolean not null default false,
  include_subtitles  boolean not null default true,
  check (want_video or want_podcast),
  check (not want_video or cardinality(formats) >= 1),

  -- Avancement.
  status             text not null default 'queued' check (status in (
                       'queued', 'extracting', 'scripting', 'awaiting_script_approval',
                       'generating_audio', 'rendering_video', 'completed', 'failed', 'canceled')),
  current_step       text check (current_step in ('extraction', 'script', 'audio', 'animation', 'render', 'upload')),
  progress           smallint not null default 0 check (progress between 0 and 100),

  -- Script par scènes (validé par Zod côté serveur avant écriture).
  script             jsonb,
  script_version     integer not null default 0,
  script_edited      boolean not null default false,
  script_approved_at timestamptz,

  -- Crédits : réservés à la validation du script, remboursés en cas d'échec.
  credits_cost       smallint check (credits_cost between 0 and 100),
  credits_status     text not null default 'none' check (credits_status in ('none', 'reserved', 'refunded')),
  credit_request_key text,

  -- Relances et erreurs.
  attempt            smallint not null default 0,   -- n° de la passe de rendu (0 = première)
  step_attempts      smallint not null default 0,   -- essais de l'étape en cours
  error_code         text,
  error_message      text,
  provider_state     jsonb not null default '{}',   -- identifiants de rendu, progression fournisseurs
  locked_until       timestamptz,                   -- verrou : une seule exécution par demande

  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  completed_at       timestamptz,
  canceled_at        timestamptz
);

create index if not exists media_jobs_user_idx   on public.media_generation_jobs (user_id, created_at desc);
create index if not exists media_jobs_active_idx on public.media_generation_jobs (status, updated_at)
  where status in ('queued', 'extracting', 'scripting', 'generating_audio', 'rendering_video');

alter table public.media_generation_jobs enable row level security;
drop policy if exists "media_jobs: read own" on public.media_generation_jobs;
create policy "media_jobs: read own" on public.media_generation_jobs for select to authenticated
  using (user_id = auth.uid() or public.current_user_role() = 'admin');

-- ════════════════════════════════════════════════════════════════════════════
-- 3. Fichiers produits
-- ════════════════════════════════════════════════════════════════════════════

create table if not exists public.media_generation_assets (
  id               uuid primary key default gen_random_uuid(),
  job_id           uuid not null references public.media_generation_jobs(id) on delete cascade,
  user_id          uuid not null references public.users(id) on delete cascade,
  kind             text not null check (kind in (
                     'video', 'podcast', 'subtitles_vtt', 'subtitles_srt', 'transcript', 'summary', 'scene_audio')),
  format           text check (format in ('16:9', '9:16', '1:1')),
  scene_id         text,
  attempt          smallint not null default 0,
  storage_provider text not null default 's3' check (storage_provider in ('s3', 'supabase')),
  storage_key      text not null,
  mime_type        text not null,
  bytes            bigint check (bytes >= 0),
  duration_seconds numeric(8, 2),
  created_at       timestamptz not null default now()
);

create index if not exists media_assets_job_idx on public.media_generation_assets (job_id, kind);

alter table public.media_generation_assets enable row level security;
drop policy if exists "media_assets: read own" on public.media_generation_assets;
create policy "media_assets: read own" on public.media_generation_assets for select to authenticated
  using (user_id = auth.uid() or public.current_user_role() = 'admin');

-- Aucune écriture directe depuis l'application : tout passe par l'API.
revoke insert, update, delete on public.media_voices            from anon, authenticated;
revoke insert, update, delete on public.media_generation_jobs   from anon, authenticated;
revoke insert, update, delete on public.media_generation_assets from anon, authenticated;
revoke select on public.media_generation_jobs, public.media_generation_assets from anon;

-- ════════════════════════════════════════════════════════════════════════════
-- 4. Crédits de génération sur les quotas existants
-- ════════════════════════════════════════════════════════════════════════════

-- Nouveau type d'usage. La contrainte d'origine (057) porte un nom généré :
-- on retire toute contrainte CHECK de usage_counters qui porte sur usage_type.
do $$
declare c record;
begin
  for c in
    select con.conname
      from pg_constraint con
      join pg_attribute att on att.attrelid = con.conrelid and att.attnum = any (con.conkey)
     where con.conrelid = 'public.usage_counters'::regclass
       and con.contype = 'c'
       and att.attname = 'usage_type'
  loop
    execute format('alter table public.usage_counters drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.usage_counters add constraint usage_counters_usage_type_check
  check (usage_type in ('ai_questions', 'tutor_corrections', 'priority_group_questions', 'media_credits'));

-- Montant d'une consommation (1 pour tous les usages existants).
alter table public.usage_events add column if not exists amount integer not null default 1 check (amount between 1 and 100);

-- Consomme p_amount unités d'un coup, atomiquement et de façon idempotente.
create or replace function public.consume_usage_amount(
  p_user_id uuid, p_type text, p_period_key text, p_limit integer, p_request_key text, p_amount integer
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_counter public.usage_counters;
  v_event   public.usage_events;
begin
  if p_request_key is null or length(p_request_key) < 8 then
    raise exception 'REQUEST_KEY_REQUIRED';
  end if;
  if p_amount is null or p_amount < 1 or p_amount > 100 then
    raise exception 'INVALID_AMOUNT';
  end if;

  insert into public.usage_counters (user_id, usage_type, period_key)
  values (p_user_id, p_type, p_period_key)
  on conflict do nothing;

  select * into v_counter from public.usage_counters
   where user_id = p_user_id and usage_type = p_type and period_key = p_period_key
   for update;

  select * into v_event from public.usage_events
   where user_id = p_user_id and usage_type = p_type and request_key = p_request_key
   for update;

  if found and v_event.status = 'consumed' then
    return jsonb_build_object('allowed', true, 'duplicate', true,
      'used', v_counter.used, 'bonus', v_counter.bonus, 'limit', p_limit);
  end if;

  if p_limit is not null and v_counter.used + p_amount > p_limit + v_counter.bonus then
    return jsonb_build_object('allowed', false, 'duplicate', false,
      'used', v_counter.used, 'bonus', v_counter.bonus, 'limit', p_limit);
  end if;

  update public.usage_counters
     set used = used + p_amount, updated_at = now()
   where user_id = p_user_id and usage_type = p_type and period_key = p_period_key
   returning * into v_counter;

  insert into public.usage_events (user_id, usage_type, period_key, request_key, status, amount)
  values (p_user_id, p_type, p_period_key, p_request_key, 'consumed', p_amount)
  on conflict (user_id, usage_type, request_key)
  do update set status = 'consumed', period_key = excluded.period_key, amount = excluded.amount, updated_at = now();

  return jsonb_build_object('allowed', true, 'duplicate', false,
    'used', v_counter.used, 'bonus', v_counter.bonus, 'limit', p_limit);
end;
$$;

-- Le remboursement rend désormais le montant consommé (toujours 1 pour les
-- usages d'avant cette migration : comportement inchangé pour eux).
create or replace function public.refund_usage(p_user_id uuid, p_type text, p_request_key text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_event public.usage_events;
begin
  select * into v_event from public.usage_events
   where user_id = p_user_id and usage_type = p_type and request_key = p_request_key
   for update;
  if not found or v_event.status <> 'consumed' then
    return jsonb_build_object('refunded', false);
  end if;

  update public.usage_counters
     set used = greatest(used - v_event.amount, 0), updated_at = now()
   where user_id = p_user_id and usage_type = p_type and period_key = v_event.period_key;
  update public.usage_events set status = 'refunded', updated_at = now() where id = v_event.id;
  return jsonb_build_object('refunded', true);
end;
$$;

revoke execute on function public.consume_usage_amount(uuid, text, text, integer, text, integer) from public, anon, authenticated;
grant  execute on function public.consume_usage_amount(uuid, text, text, integer, text, integer) to service_role;
revoke execute on function public.refund_usage(uuid, text, text) from public, anon, authenticated;
grant  execute on function public.refund_usage(uuid, text, text) to service_role;
