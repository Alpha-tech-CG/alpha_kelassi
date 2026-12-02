-- 090 — Un élève ne lit que le contenu de sa classe (30/11/2026)
--
-- Jusqu'ici, tout compte connecté lisait le contenu de TOUTES les classes ouvertes
-- (matières, chapitres, leçons, exercices, QCM, flashcards, annales, vidéos, cours
-- structurés). Les écrans filtraient par le profil, mais une requête directe (ou
-- `/examens?level=…`) ouvrait n'importe quelle classe.
--
-- Règle, appliquée par la base :
--   * admin, enseignant VÉRIFIÉ, tuteur VÉRIFIÉ : toutes les classes (inchangé) ;
--   * parent : les classes de ses enfants liés ;
--   * élève (et enseignant/tuteur pas encore vérifié) : sa classe, une fois
--     l'inscription terminée (onboarding_completed). Avant, il ne voit que la
--     liste des matières (noms) pour finir son inscription.
-- Le catalogue public anonyme (migration 052, titres seulement) n'est pas touché :
-- les nouvelles policies visent le rôle `authenticated`.
--
-- Mise en œuvre : des policies RESTRICTIVE, ajoutées par-dessus les policies
-- existantes (qui gardent leur logique d'offre). Retour arrière : les supprimer.
--
-- Corrige aussi un trou de la 081 : un élève pouvait remettre
-- onboarding_completed à false, puis changer de classe.

-- ── Classes lisibles par l'utilisateur connecté ─────────────────────────────
create or replace function public.reader_levels()
returns public.study_level[]
language sql security definer stable set search_path = public as $$
  select coalesce((
    select case
      when u.role = 'admin'
        or (u.role = 'teacher' and exists (select 1 from public.teacher_profiles t where t.user_id = u.id and t.is_verified))
        or (u.role = 'tutor'   and exists (select 1 from public.tutor_profiles   t where t.user_id = u.id and t.is_verified))
        then enum_range(null::public.study_level)
      when u.role = 'parent'
        then array(
          select distinct c.study_level_pref
            from public.parent_links pl
            join public.users c on c.id = pl.child_id
           where pl.parent_id = u.id
             and c.study_level_pref is not null
             and public.level_is_visible(c.study_level_pref))
      when u.onboarding_completed and u.study_level_pref is not null
           and public.level_is_visible(u.study_level_pref)
        then array[u.study_level_pref]
      else '{}'::public.study_level[]
    end
    from public.users u
    where u.id = auth.uid()
  ), '{}'::public.study_level[])
$$;

-- Inscription en cours : l'élève choisit encore sa classe et ses matières.
create or replace function public.reader_is_onboarding()
returns boolean
language sql security definer stable set search_path = public as $$
  select coalesce((select not u.onboarding_completed from public.users u where u.id = auth.uid()), false)
$$;

create or replace function public.subject_level(sid uuid)
returns public.study_level
language sql security definer stable set search_path = public as $$
  select s.level from public.subjects s where s.id = sid
$$;

create or replace function public.chapter_level(cid uuid)
returns public.study_level
language sql security definer stable set search_path = public as $$
  select s.level from public.chapters c join public.subjects s on s.id = c.subject_id where c.id = cid
$$;

create or replace function public.course_level(cid uuid)
returns public.study_level
language sql security definer stable set search_path = public as $$
  select c.level from public.courses c where c.id = cid
$$;

create or replace function public.course_objective_level(oid uuid)
returns public.study_level
language sql security definer stable set search_path = public as $$
  select c.level from public.course_objectives o join public.courses c on c.id = o.course_id where o.id = oid
$$;

revoke all on function public.reader_levels()                 from public;
revoke all on function public.reader_is_onboarding()          from public;
revoke all on function public.subject_level(uuid)             from public;
revoke all on function public.chapter_level(uuid)             from public;
revoke all on function public.course_level(uuid)              from public;
revoke all on function public.course_objective_level(uuid)    from public;
grant execute on function public.reader_levels()              to authenticated;
grant execute on function public.reader_is_onboarding()       to authenticated;
grant execute on function public.subject_level(uuid)          to authenticated;
grant execute on function public.chapter_level(uuid)          to authenticated;
grant execute on function public.course_level(uuid)           to authenticated;
grant execute on function public.course_objective_level(uuid) to authenticated;

-- ── Policies restrictives (lecture, comptes connectés) ──────────────────────
-- `(select public.reader_levels())` est calculé une fois par requête.

drop policy if exists "classe: subjects" on public.subjects;
create policy "classe: subjects" on public.subjects as restrictive
  for select to authenticated
  using (level = any((select public.reader_levels())::public.study_level[]) or (select public.reader_is_onboarding()));

drop policy if exists "classe: chapters" on public.chapters;
create policy "classe: chapters" on public.chapters as restrictive
  for select to authenticated
  using (public.subject_level(subject_id) = any((select public.reader_levels())::public.study_level[]));

drop policy if exists "classe: lessons" on public.lessons;
create policy "classe: lessons" on public.lessons as restrictive
  for select to authenticated
  using (public.chapter_level(chapter_id) = any((select public.reader_levels())::public.study_level[]));

drop policy if exists "classe: exercises" on public.exercises;
create policy "classe: exercises" on public.exercises as restrictive
  for select to authenticated
  using (public.chapter_level(chapter_id) = any((select public.reader_levels())::public.study_level[]));

drop policy if exists "classe: chapter_flashcards" on public.chapter_flashcards;
create policy "classe: chapter_flashcards" on public.chapter_flashcards as restrictive
  for select to authenticated
  using (public.chapter_level(chapter_id) = any((select public.reader_levels())::public.study_level[]));

drop policy if exists "classe: quizzes" on public.quizzes;
create policy "classe: quizzes" on public.quizzes as restrictive
  for select to authenticated
  using (level = any((select public.reader_levels())::public.study_level[]));

drop policy if exists "classe: documents" on public.documents;
create policy "classe: documents" on public.documents as restrictive
  for select to authenticated
  using (level = any((select public.reader_levels())::public.study_level[]));

drop policy if exists "classe: videos" on public.videos;
create policy "classe: videos" on public.videos as restrictive
  for select to authenticated
  using (level = any((select public.reader_levels())::public.study_level[]));

drop policy if exists "classe: courses" on public.courses;
create policy "classe: courses" on public.courses as restrictive
  for select to authenticated
  using (level = any((select public.reader_levels())::public.study_level[]));

drop policy if exists "classe: course_objectives" on public.course_objectives;
create policy "classe: course_objectives" on public.course_objectives as restrictive
  for select to authenticated
  using (public.course_level(course_id) = any((select public.reader_levels())::public.study_level[]));

drop policy if exists "classe: course_lessons" on public.course_lessons;
create policy "classe: course_lessons" on public.course_lessons as restrictive
  for select to authenticated
  using (public.course_objective_level(objective_id) = any((select public.reader_levels())::public.study_level[]));

drop policy if exists "classe: curriculum_items" on public.curriculum_items;
create policy "classe: curriculum_items" on public.curriculum_items as restrictive
  for select to authenticated
  using (public.subject_level(subject_id) = any((select public.reader_levels())::public.study_level[]));

-- quiz_questions, exercise_solutions et document_chunks lisent déjà leur parent
-- (quizzes, exercises, documents) dans un EXISTS soumis à la RLS : couverts.

-- ── Verrou de classe : plus de retour à l'inscription ───────────────────────
create or replace function public.lock_study_level()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if old.onboarding_completed is true
     and (new.study_level_pref is distinct from old.study_level_pref
          or new.track_type is distinct from old.track_type
          or new.onboarding_completed is distinct from old.onboarding_completed)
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
  before update of study_level_pref, track_type, onboarding_completed on public.users
  for each row execute function public.lock_study_level();

-- ── Journal : changement de classe par la console ───────────────────────────
-- PATCH /api/admin/users/:id/class (clé de service) écrit `change_class`.
alter table public.account_admin_audit drop constraint if exists account_admin_audit_action_check;
alter table public.account_admin_audit add constraint account_admin_audit_action_check
  check (action in ('create', 'ban', 'unban', 'confirm_email', 'reset_password', 'change_class'));

-- Vérification suggérée (connecté comme élève de bac_c) :
--   select distinct level from subjects;           -- bac_c seulement
--   select count(*) from lessons l join chapters c on c.id = l.chapter_id
--     join subjects s on s.id = c.subject_id where s.level <> 'bac_c';  -- 0
--   update users set onboarding_completed = false where id = auth.uid();  -- CLASS_LOCKED
