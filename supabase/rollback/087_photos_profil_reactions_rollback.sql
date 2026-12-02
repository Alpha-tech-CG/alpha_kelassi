-- Retour arrière de la migration 087 (photos de profil / couverture, réactions).
-- Les fichiers du bucket profile-media ne sont pas effacés ici : les vider depuis
-- le tableau de bord Supabase avant de supprimer le bucket si besoin.

drop function if exists public.react_to_group_message(uuid, text);
alter table public.group_messages drop column if exists reactions;

drop policy if exists "profile-media: read related" on storage.objects;
drop policy if exists "profile-media: own upload" on storage.objects;
drop function if exists public.profile_media_owner(text);

create or replace function public.sync_public_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.public_profiles (id, full_name) values (new.id, new.full_name)
    on conflict (id) do update set full_name = excluded.full_name;
  return new;
end; $$;
revoke execute on function public.sync_public_profile() from public;

drop trigger if exists sync_public_profile_trg on public.users;
create trigger sync_public_profile_trg
  after insert or update of full_name on public.users
  for each row execute function public.sync_public_profile();

alter table public.public_profiles drop column if exists avatar_path;
alter table public.public_profiles drop column if exists cover_path;
alter table public.users drop column if exists avatar_path;
alter table public.users drop column if exists cover_path;
