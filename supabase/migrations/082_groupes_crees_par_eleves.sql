-- Migration 082 — Groupes créés par les élèves (28/11/2026)
--
-- Les groupes sont ceux des élèves : chacun crée le sien et invite ses camarades
-- avec un code à 6 caractères. Avant, un groupe privé ne pouvait accueillir
-- personne (pas d'invitation depuis 079-P3) et la page « Découvrir » listait des
-- groupes du pays entier.
--
--   • study_groups.invite_code : code unique, généré à la création.
--   • study_groups.study_level : classe du créateur, pour proposer les groupes
--     ouverts aux élèves de la même classe seulement.
--   • create_study_group(name, is_private) : crée le groupe ET inscrit le créateur
--     en admin en une seule transaction (avant : deux requêtes côté appli).
--   • join_group_by_code(code) : rejoint un groupe, privé compris, avec son code.
--   • Le créateur peut supprimer son groupe.

alter table public.study_groups add column if not exists invite_code text;
alter table public.study_groups add column if not exists study_level public.study_level;

create or replace function public.gen_group_code()
returns text language plpgsql volatile set search_path = public, pg_temp as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   -- sans 0/O/1/I
  code text;
begin
  loop
    code := '';
    for i in 1..6 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.study_groups where invite_code = code);
  end loop;
  return code;
end; $$;
revoke execute on function public.gen_group_code() from public, anon, authenticated;

update public.study_groups set invite_code = public.gen_group_code() where invite_code is null;
alter table public.study_groups alter column invite_code set not null;
create unique index if not exists study_groups_invite_code_key on public.study_groups(invite_code);
create index if not exists idx_study_groups_level on public.study_groups(study_level) where type <> 'prive';

create or replace function public.study_groups_defaults()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.invite_code is null then new.invite_code := public.gen_group_code(); end if;
  if new.study_level is null then
    select study_level_pref into new.study_level from public.users where id = new.created_by;
  end if;
  return new;
end; $$;
revoke execute on function public.study_groups_defaults() from public, anon, authenticated;

drop trigger if exists study_groups_defaults_trg on public.study_groups;
create trigger study_groups_defaults_trg before insert on public.study_groups
  for each row execute function public.study_groups_defaults();

-- Le code ne se change pas à la main (seul le serveur le génère).
create or replace function public.study_groups_lock_code()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  new.invite_code := old.invite_code;
  return new;
end; $$;
drop trigger if exists study_groups_lock_code_trg on public.study_groups;
create trigger study_groups_lock_code_trg before update on public.study_groups
  for each row execute function public.study_groups_lock_code();

-- ── Création : groupe + créateur admin, d'un coup ────────────────────────────
create or replace function public.create_study_group(p_name text, p_private boolean default true)
returns table (id uuid, invite_code text)
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_uid uuid := auth.uid();
  v_name text := btrim(coalesce(p_name, ''));
  v_id uuid;
  v_code text;
begin
  if v_uid is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if length(v_name) < 3 or length(v_name) > 80 then raise exception 'BAD_NAME'; end if;
  -- Garde-fou anti-spam : 10 groupes créés au plus par élève.
  if (select count(*) from public.study_groups g where g.created_by = v_uid) >= 10 then
    raise exception 'TOO_MANY_GROUPS';
  end if;

  insert into public.study_groups (name, type, created_by)
  values (v_name, case when p_private then 'prive'::group_type else 'classe'::group_type end, v_uid)
  returning study_groups.id, study_groups.invite_code into v_id, v_code;

  insert into public.group_members (group_id, user_id, role) values (v_id, v_uid, 'admin');
  return query select v_id, v_code;
end; $$;
revoke execute on function public.create_study_group(text, boolean) from public, anon;
grant execute on function public.create_study_group(text, boolean) to authenticated;

-- ── Rejoindre avec un code (privé compris) ───────────────────────────────────
create or replace function public.join_group_by_code(p_code text)
returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
begin
  if v_uid is null then raise exception 'NOT_AUTHENTICATED'; end if;
  select g.id into v_id from public.study_groups g
   where g.invite_code = upper(btrim(coalesce(p_code, '')));
  if v_id is null then raise exception 'CODE_NOT_FOUND'; end if;
  if (select count(*) from public.group_members m where m.group_id = v_id) >= 200 then
    raise exception 'GROUP_FULL';
  end if;
  insert into public.group_members (group_id, user_id, role)
  values (v_id, v_uid, 'member') on conflict do nothing;
  return v_id;
end; $$;
revoke execute on function public.join_group_by_code(text) from public, anon;
grant execute on function public.join_group_by_code(text) to authenticated;

-- ── Le créateur peut supprimer son groupe ────────────────────────────────────
drop policy if exists "groups: delete own" on public.study_groups;
create policy "groups: delete own" on public.study_groups for delete to authenticated
  using (created_by = auth.uid());
