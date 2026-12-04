-- Migration 083 — Messagerie de groupe v2 (28/11/2026)
--
-- • Photos et audios : bucket privé `group-media`, chemin `<group_id>/<user_id>/<fichier>`.
--   Lecture réservée aux membres du groupe, dépôt dans son propre dossier.
-- • Modération APRÈS publication : le message s'affiche tout de suite ; s'il est
--   refusé ensuite (IA), l'auteur le supprime ou le créateur du groupe le retire,
--   il est remplacé chez tous par « message retiré ». Le contenu d'origine part
--   dans des colonnes que les clients ne peuvent pas lire (removed_*), pour les
--   admins Cognix.
-- • Les membres lisent donc aussi les lignes retirées (vides) : c'est ce qui
--   permet au temps réel de prévenir tout le monde du retrait.

alter table public.group_messages add column if not exists kind text not null default 'text';
alter table public.group_messages drop constraint if exists group_messages_kind_check;
alter table public.group_messages add constraint group_messages_kind_check check (kind in ('text', 'image', 'audio'));
alter table public.group_messages add column if not exists media_path text;
alter table public.group_messages add column if not exists duration_ms integer;
alter table public.group_messages add column if not exists removed_reason text;   -- moderation | author | owner | admin
alter table public.group_messages add column if not exists removed_content text;
alter table public.group_messages add column if not exists removed_media_path text;
alter table public.group_messages drop constraint if exists group_messages_removed_reason_check;
alter table public.group_messages add constraint group_messages_removed_reason_check
  check (removed_reason is null or removed_reason in ('moderation', 'author', 'owner', 'admin'));

-- Anciennes lignes bloquées : on range leur contenu à l'abri.
update public.group_messages
   set removed_reason = 'moderation', removed_content = content, content = ''
 where ai_blocked and removed_reason is null;

-- Colonnes lisibles par les clients (les removed_* restent réservées au serveur).
revoke select on public.group_messages from anon, authenticated;
grant select (id, group_id, sender_id, content, photo_url, ai_blocked, created_at, is_priority,
              kind, media_path, duration_ms, removed_reason)
  on public.group_messages to authenticated;
revoke insert, update, delete, truncate on public.group_messages from anon, authenticated;

drop policy if exists "messages: read as member" on public.group_messages;
create policy "messages: read as member" on public.group_messages for select to authenticated
  using (public.is_group_member(group_id));

-- Realtime : les retraits (UPDATE) doivent arriver aux membres.
alter table public.group_messages replica identity full;

-- ── Bucket group-media ───────────────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('group-media', 'group-media', false, 10485760,
        array['image/jpeg', 'image/png', 'image/webp', 'audio/mp4', 'audio/m4a', 'audio/x-m4a', 'audio/aac', 'audio/mpeg'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.group_media_group(p_name text)
returns uuid language sql immutable set search_path = public, pg_temp as $$
  select case when split_part(p_name, '/', 1) ~ '^[0-9a-f-]{36}$' then split_part(p_name, '/', 1)::uuid end;
$$;

drop policy if exists "group-media: member read" on storage.objects;
create policy "group-media: member read" on storage.objects for select to authenticated
  using (bucket_id = 'group-media' and public.is_group_member(public.group_media_group(name)));

drop policy if exists "group-media: member upload" on storage.objects;
create policy "group-media: member upload" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'group-media'
    and public.is_group_member(public.group_media_group(name))
    and split_part(name, '/', 2) = auth.uid()::text
  );
