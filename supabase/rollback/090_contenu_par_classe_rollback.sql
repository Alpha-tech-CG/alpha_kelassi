-- Retour arrière de la 090 : retire les policies restrictives par classe et remet
-- le verrou de classe de la 081 (sans onboarding_completed).

drop policy if exists "classe: subjects"           on public.subjects;
drop policy if exists "classe: chapters"           on public.chapters;
drop policy if exists "classe: lessons"            on public.lessons;
drop policy if exists "classe: exercises"          on public.exercises;
drop policy if exists "classe: chapter_flashcards" on public.chapter_flashcards;
drop policy if exists "classe: quizzes"            on public.quizzes;
drop policy if exists "classe: documents"          on public.documents;
drop policy if exists "classe: videos"             on public.videos;
drop policy if exists "classe: courses"            on public.courses;
drop policy if exists "classe: course_objectives"  on public.course_objectives;
drop policy if exists "classe: course_lessons"     on public.course_lessons;
drop policy if exists "classe: curriculum_items"   on public.curriculum_items;

drop function if exists public.reader_levels();
drop function if exists public.reader_is_onboarding();
drop function if exists public.subject_level(uuid);
drop function if exists public.chapter_level(uuid);
drop function if exists public.course_level(uuid);
drop function if exists public.course_objective_level(uuid);

create or replace function public.lock_study_level()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if old.onboarding_completed is true
     and (new.study_level_pref is distinct from old.study_level_pref
          or new.track_type is distinct from old.track_type)
     and current_user in ('authenticated', 'anon')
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

-- La contrainte de account_admin_audit garde 'change_class' : les lignes déjà
-- journalisées restent valides. (Pour la resserrer, supprimer d'abord ces lignes.)
