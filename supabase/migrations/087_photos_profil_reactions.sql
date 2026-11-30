-- Migration 087 — Photo de profil, photo de couverture, réactions dans les groupes (29/11/2026)
--
-- Demande des élèves : pouvoir mettre sa photo de profil et une photo de
-- couverture à la place du bandeau bleu ; des groupes plus « messagerie »
-- (réactions par emoji sous les messages).
--
-- • Photos : bucket PRIVÉ `profile-media`, chemin `<user_id>/<avatar|cover>-<…>.jpg`.
--   L'appli dépose le fichier dans son dossier, puis POST /api/profile/photo
--   (serveur) l'enregistre sur le profil et le fait vérifier par l'IA après coup.
--   Les colonnes avatar_path / cover_path ne sont PAS modifiables par les clients.
--   Lecture : soi-même et les personnes qui voient déjà le nom (can_see_profile,
--   migr 079 : co-membres d'un groupe, parent/enfant, mission de correction, admin).
--   Pas de bucket public : plateforme pour mineurs (cf. migr 072).
-- • Réactions : colonne jsonb `reactions` sur group_messages ({ "<user_id>": "👍" }),
--   modifiée uniquement par la RPC react_to_group_message ; le temps réel déjà en
--   place (UPDATE de group_messages) les diffuse sans nouvelle table.

-- ── 1. Photos de profil et de couverture ─────────────────────────────────────
alter table public.users add column if not exists avatar_path text;
alter table public.users add column if not exists cover_path  text;

alter table public.public_profiles add column if not exists avatar_path text;
alter table public.public_profiles add column if not exists cover_path  text;
update public.public_profiles pp
   set avatar_path = u.avatar_path, cover_path = u.cover_path
  from public.users u
 where u.id = pp.id;

create or replace function public.sync_public_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.public_profiles (id, full_name, avatar_path, cover_path)
  values (new.id, new.full_name, new.avatar_path, new.cover_path)
  on conflict (id) do update
    set full_name = excluded.full_name,
        avatar_path = excluded.avatar_path,
        cover_path = excluded.cover_path;
  return new;
end; $$;
revoke execute on function public.sync_public_profile() from public;

drop trigger if exists sync_public_profile_trg on public.users;
create trigger sync_public_profile_trg
  after insert or update of full_name, avatar_path, cover_path on public.users
  for each row execute function public.sync_public_profile();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-media', 'profile-media', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.profile_media_owner(p_name text)
returns uuid language sql immutable set search_path = public, pg_temp as $$
  select case when split_part(p_name, '/', 1) ~ '^[0-9a-f-]{36}$' then split_part(p_name, '/', 1)::uuid end;
$$;

drop policy if exists "profile-media: read related" on storage.objects;
create policy "profile-media: read related" on storage.objects for select to authenticated
  using (bucket_id = 'profile-media' and public.can_see_profile(public.profile_media_owner(name)));

drop policy if exists "profile-media: own upload" on storage.objects;
create policy "profile-media: own upload" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'profile-media'
    and split_part(name, '/', 1) = auth.uid()::text
    and split_part(name, '/', 2) ~ '^(avatar|cover)-[A-Za-z0-9_-]{6,64}\.(jpg|jpeg|png|webp)$'
  );
-- Pas de UPDATE ni de DELETE client : le serveur remplace et nettoie les anciens fichiers.

-- ── 2. Réactions aux messages de groupe ──────────────────────────────────────
alter table public.group_messages add column if not exists reactions jsonb not null default '{}'::jsonb;
grant select (reactions) on public.group_messages to authenticated;

create or replace function public.react_to_group_message(p_message uuid, p_emoji text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_group   uuid;
  v_removed text;
  v_current jsonb;
  v_uid     text := auth.uid()::text;
begin
  if auth.uid() is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if p_emoji is not null and p_emoji not in ('👍', '❤️', '😂', '😮', '😢', '🙏') then
    raise exception 'BAD_EMOJI';
  end if;

  select group_id, removed_reason, reactions into v_group, v_removed, v_current
    from public.group_messages where id = p_message for update;
  if v_group is null or not public.is_group_member(v_group) then raise exception 'NOT_MEMBER'; end if;
  if v_removed is not null then return v_current; end if;

  -- Même emoji qu'avant ou null : on retire la réaction (comme dans les messageries).
  if p_emoji is null or v_current ->> v_uid = p_emoji then
    v_current := v_current - v_uid;
  else
    v_current := jsonb_set(v_current, array[v_uid], to_jsonb(p_emoji));
  end if;

  update public.group_messages set reactions = v_current where id = p_message;
  return v_current;
end; $$;
revoke execute on function public.react_to_group_message(uuid, text) from public, anon;
grant execute on function public.react_to_group_message(uuid, text) to authenticated;
