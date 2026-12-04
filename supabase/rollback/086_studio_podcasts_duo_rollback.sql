-- Retour arrière de la migration 086 (podcasts à deux voix).
-- À n'exécuter qu'après avoir supprimé (ou basculé) les demandes de 15/20 min
-- et celles qui utilisent un duo : sinon les contraintes ne se reposent pas.

delete from public.media_voices where kind = 'duo';

alter table public.media_generation_jobs drop constraint if exists media_generation_jobs_duration_minutes_check;
alter table public.media_generation_jobs add constraint media_generation_jobs_duration_minutes_check
  check (duration_minutes in (1, 3, 5, 10));

alter table public.media_voices drop constraint if exists media_voices_kind_check;
alter table public.media_voices drop column if exists host_names;
alter table public.media_voices drop column if exists kind;

alter table public.media_voices drop constraint if exists media_voices_gender_check;
alter table public.media_voices add constraint media_voices_gender_check check (gender in ('female', 'male'));

alter table public.media_voices drop constraint if exists media_voices_provider_check;
alter table public.media_voices add constraint media_voices_provider_check check (provider = 'elevenlabs');
