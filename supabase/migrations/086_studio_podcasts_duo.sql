-- Migration 086 — Studio : podcasts à deux voix (Gemini) jusqu'à 20 minutes (29/11/2026)
--
-- Le Studio propose désormais SOIT une vidéo expliquée (1 à 10 min, voix off
-- ElevenLabs), SOIT un podcast façon discussion entre deux animateurs (5 à
-- 20 min, synthèse vocale Gemini à deux voix). Le script n'est plus montré à
-- l'élève : tout s'enchaîne jusqu'au fichier final.
--
-- • media_voices : fournisseur « gemini », type de voix (narrator / duo),
--   genre « mixed » pour un duo, prénoms des deux animateurs ; deux duos.
-- • media_generation_jobs : durées 15 et 20 minutes (podcast).
--
-- Additive : aucune donnée existante n'est modifiée. Retour arrière :
-- supabase/rollback/086_studio_podcasts_duo_rollback.sql

alter table public.media_voices drop constraint if exists media_voices_provider_check;
alter table public.media_voices add constraint media_voices_provider_check
  check (provider in ('elevenlabs', 'gemini'));

alter table public.media_voices drop constraint if exists media_voices_gender_check;
alter table public.media_voices add constraint media_voices_gender_check
  check (gender in ('female', 'male', 'mixed'));

alter table public.media_voices add column if not exists kind text not null default 'narrator';
alter table public.media_voices drop constraint if exists media_voices_kind_check;
alter table public.media_voices add constraint media_voices_kind_check
  check (kind in ('narrator', 'duo'));

-- Prénoms des animateurs d'un duo : [A (curieux, pose les questions), B (explique)].
alter table public.media_voices add column if not exists host_names text[];

-- Duos Gemini : provider_voice_id = « voix de A|voix de B » (voix prédéfinies Gemini TTS).
insert into public.media_voices (id, provider, provider_voice_id, kind, host_names, label, gender, tone, description, languages, order_index) values
  ('duo-lea-sam', 'gemini', 'Puck|Kore',    'duo', array['Sam', 'Léa'], 'Léa & Sam', 'mixed', 'energique', 'Duo vif et complice : Sam pose les questions, Léa explique', '{fr,en}', 1),
  ('duo-awa-noe', 'gemini', 'Charon|Aoede', 'duo', array['Noé', 'Awa'], 'Awa & Noé', 'mixed', 'calme',     'Duo posé et chaleureux : Noé s''interroge, Awa raconte',      '{fr,en}', 2)
on conflict (id) do nothing;

alter table public.media_generation_jobs drop constraint if exists media_generation_jobs_duration_minutes_check;
alter table public.media_generation_jobs add constraint media_generation_jobs_duration_minutes_check
  check (duration_minutes in (1, 3, 5, 10, 15, 20));
