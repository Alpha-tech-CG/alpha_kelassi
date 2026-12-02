-- Migration 088 — Groupes v3, emploi du temps, notifications (30/11/2026)
--
-- Demandes des élèves (suite du 29/11) :
-- • Groupes : photo du groupe, description, messages épinglés (par le créateur,
--   3 au plus, comme dans les messageries). Le fond d'écran est un réglage local
--   du téléphone (pas en base).
-- • Emploi du temps : cours à l'école + séances de révision à la maison, avec
--   rappels programmés sur le téléphone (notifications locales).
-- • Notifications push (Expo) : jetons des téléphones, préférences par type
--   (messages de groupe, corrections prêtes), correction « vue » par l'élève
--   pour la pastille du bouton Tuteur.
-- Prérequis : migration 087 (photos de profil, réactions).

-- ── 1. Groupes : photo, description, épingles ─────────────────────────────────
alter table public.study_groups add column if not exists description text;
alter table public.study_groups drop constraint if exists study_groups_description_len;
alter table public.study_groups add constraint study_groups_description_len check (description is null or char_length(description) <= 500);
-- Photo dans le bucket group-media : <group_id>/<créateur>/group-<…>.jpg (lecture = membres, migr 083).
alter table public.study_groups add column if not exists photo_path text;
-- Écrits par le serveur (PATCH /api/groups/:id, modération après coup) : aucun droit client.

alter table public.group_messages add column if not exists pinned_at timestamptz;
alter table public.group_messages add column if not exists pinned_by uuid references public.users(id) on delete set null;
grant select (pinned_at) on public.group_messages to authenticated;
create index if not exists group_messages_pinned_idx on public.group_messages (group_id, pinned_at desc) where pinned_at is not null;

-- Épingler / désépingler : réservé au créateur du groupe ; au-delà de 3, la plus ancienne saute.
create or replace function public.pin_group_message(p_message uuid, p_pin boolean)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_group   uuid;
  v_removed text;
begin
  if auth.uid() is null then raise exception 'NOT_AUTHENTICATED'; end if;
  select group_id, removed_reason into v_group, v_removed from public.group_messages where id = p_message;
  if v_group is null then raise exception 'NOT_FOUND'; end if;
  if not exists (select 1 from public.study_groups where id = v_group and created_by = auth.uid()) then
    raise exception 'NOT_OWNER';
  end if;
  if p_pin and v_removed is null then
    update public.group_messages set pinned_at = now(), pinned_by = auth.uid() where id = p_message;
    update public.group_messages set pinned_at = null, pinned_by = null
     where group_id = v_group and pinned_at is not null
       and id not in (select id from public.group_messages
                       where group_id = v_group and pinned_at is not null
                       order by pinned_at desc limit 3);
  else
    update public.group_messages set pinned_at = null, pinned_by = null where id = p_message;
  end if;
end; $$;
revoke execute on function public.pin_group_message(uuid, boolean) from public, anon;
grant execute on function public.pin_group_message(uuid, boolean) to authenticated;

-- Un message retiré par la modération ne reste pas épinglé.
create or replace function public.unpin_removed_message()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if new.removed_reason is not null and new.pinned_at is not null then
    new.pinned_at := null; new.pinned_by := null;
  end if;
  return new;
end; $$;
drop trigger if exists unpin_removed_message_trg on public.group_messages;
create trigger unpin_removed_message_trg before update of removed_reason on public.group_messages
  for each row execute function public.unpin_removed_message();

-- Liste des discussions : + photo du groupe (le type de retour change → drop/create).
drop function if exists public.my_groups_overview();
create function public.my_groups_overview()
returns table (
  id uuid, name text, type group_type, created_by uuid, member_count bigint,
  last_kind text, last_content text, last_removed text, last_sender_id uuid, last_sender_name text,
  last_at timestamptz, unread bigint, photo_path text
)
language sql stable security definer set search_path = public, pg_temp as $$
  select g.id, g.name, g.type, g.created_by,
         (select count(*) from public.group_members x where x.group_id = g.id),
         lm.kind, left(lm.content, 120), lm.removed_reason, lm.sender_id, pp.full_name,
         coalesce(lm.created_at, gm.joined_at),
         (select count(*) from public.group_messages u
           where u.group_id = g.id and u.sender_id <> auth.uid()
             and u.created_at > coalesce(r.last_read_at, gm.joined_at)),
         g.photo_path
    from public.group_members gm
    join public.study_groups g on g.id = gm.group_id
    left join public.group_reads r on r.group_id = g.id and r.user_id = auth.uid()
    left join lateral (
      select m.kind, m.content, m.removed_reason, m.sender_id, m.created_at
        from public.group_messages m where m.group_id = g.id
       order by m.created_at desc limit 1
    ) lm on true
    left join public.public_profiles pp on pp.id = lm.sender_id
   where gm.user_id = auth.uid()
   order by coalesce(lm.created_at, gm.joined_at) desc;
$$;
revoke execute on function public.my_groups_overview() from public, anon;
grant execute on function public.my_groups_overview() to authenticated;

-- ── 2. Emploi du temps (école + révisions à la maison) ─────────────────────────
create table if not exists public.timetable_entries (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references public.users(id) on delete cascade,
  kind           text not null check (kind in ('ecole', 'revision')),
  weekday        smallint not null check (weekday between 1 and 7),   -- 1 = lundi … 7 = dimanche
  start_time     time not null,
  end_time       time not null,
  subject_id     uuid references public.subjects(id) on delete set null,
  label          text not null check (char_length(label) between 1 and 80),
  place          text check (place is null or char_length(place) <= 60),
  remind_minutes smallint check (remind_minutes is null or remind_minutes between 0 and 180),  -- null = pas de rappel
  created_at     timestamptz not null default now(),
  constraint timetable_entries_times check (end_time > start_time)
);
create index if not exists timetable_entries_user_idx on public.timetable_entries (user_id, weekday, start_time);

alter table public.timetable_entries enable row level security;
drop policy if exists "timetable: own" on public.timetable_entries;
create policy "timetable: own" on public.timetable_entries for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.timetable_entries from anon;
grant select, insert, update, delete on public.timetable_entries to authenticated;

-- Garde-fou : 120 créneaux par élève au plus.
create or replace function public.timetable_limit()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if (select count(*) from public.timetable_entries where user_id = new.user_id) >= 120 then
    raise exception 'TIMETABLE_FULL';
  end if;
  return new;
end; $$;
drop trigger if exists timetable_limit_trg on public.timetable_entries;
create trigger timetable_limit_trg before insert on public.timetable_entries
  for each row execute function public.timetable_limit();

-- ── 3. Notifications push ──────────────────────────────────────────────────────
create table if not exists public.push_tokens (
  token      text primary key check (char_length(token) <= 200),
  user_id    uuid not null references public.users(id) on delete cascade,
  platform   text check (platform in ('android', 'ios', 'web')),
  updated_at timestamptz not null default now()
);
create index if not exists push_tokens_user_idx on public.push_tokens (user_id);
alter table public.push_tokens enable row level security;
revoke all on public.push_tokens from anon, authenticated;   -- uniquement via les RPC ci-dessous

-- Un téléphone = un jeton ; s'il change de compte, le jeton suit le compte connecté.
create or replace function public.register_push_token(p_token text, p_platform text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if p_token is null or char_length(p_token) > 200 or p_token !~ '^(Expo|Exponent)PushToken\[' then
    raise exception 'BAD_TOKEN';
  end if;
  insert into public.push_tokens (token, user_id, platform, updated_at)
  values (p_token, auth.uid(), p_platform, now())
  on conflict (token) do update set user_id = auth.uid(), platform = excluded.platform, updated_at = now();
end; $$;
revoke execute on function public.register_push_token(text, text) from public, anon;
grant execute on function public.register_push_token(text, text) to authenticated;

create or replace function public.unregister_push_token(p_token text)
returns void language sql security definer set search_path = public, pg_temp as $$
  delete from public.push_tokens where token = p_token and user_id = auth.uid();
$$;
revoke execute on function public.unregister_push_token(text) from public, anon;
grant execute on function public.unregister_push_token(text) to authenticated;

-- Préférences (lues par le serveur avant d'envoyer).
alter table public.users add column if not exists push_groups boolean not null default true;
alter table public.users add column if not exists push_corrections boolean not null default true;
grant update (push_groups, push_corrections) on public.users to authenticated;

-- ── 4. Corrections : vue par l'élève (pastille du bouton Tuteur) ──────────────
alter table public.correction_missions add column if not exists student_seen_at timestamptz;
