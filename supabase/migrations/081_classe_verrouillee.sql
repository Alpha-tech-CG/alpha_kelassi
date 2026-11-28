-- 081 — Classe verrouillée après l'inscription (28/11/2026)
--
-- Un élève pouvait changer de classe (Profil > Niveau d'examen, ou un appel direct :
-- la règle « users: update own » autorise toute la ligne). Ça permettait de tricher
-- (classements, défis, sujets d'une autre série). Désormais, une fois l'inscription
-- terminée (onboarding_completed = true), study_level_pref et track_type ne changent
-- plus que par un admin ou le serveur (service_role).

create or replace function public.lock_study_level()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.onboarding_completed is true
     and (new.study_level_pref is distinct from old.study_level_pref
          or new.track_type is distinct from old.track_type)
     and coalesce(auth.role(), '') <> 'service_role'
     and coalesce(public.current_user_role()::text, '') <> 'admin'
  then
    raise exception 'CLASS_LOCKED: la classe ne peut être changée que par l''équipe Cognix'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists lock_study_level on public.users;
create trigger lock_study_level
  before update of study_level_pref, track_type on public.users
  for each row execute function public.lock_study_level();
