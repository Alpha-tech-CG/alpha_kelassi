-- Migration 089 — Bibliothèque partagée du Studio et cache durable de Cognix IA (30/11/2026)
--
-- Objectif : produire une seule fois, livrer ensuite à tous.
--
-- • media_library / media_library_assets : un podcast ou une vidéo déjà produit
--   pour un chapitre (ou une partie), des voix, un style… est servi tel quel à
--   tout élève qui demande la même chose : prêt tout de suite, 0 crédit. La clé
--   (cache_key) contient l'empreinte du texte du cours et une « version de
--   bibliothèque » : modifier le cours ou changer de style relance la production.
-- • media_generation_jobs : origine (élève / bibliothèque), clé de cache, lien
--   vers l'entrée de bibliothèque utilisée ou produite.
-- • ai_answer_cache : réponses de Cognix IA aux premières questions d'une
--   conversation, par classe et question normalisée ; resservies sans appel à
--   Gemini (et sans décompter le quota de l'élève).
--
-- Tout est lu et écrit par le serveur (clé service) : RLS activée, aucune
-- politique pour les élèves. Retour arrière :
-- supabase/rollback/089_bibliotheque_studio_cache_ia_rollback.sql

-- ════════════════════════════════════════════════════════════════════════════
-- 1. Bibliothèque du Studio
-- ════════════════════════════════════════════════════════════════════════════

create table if not exists public.media_library (
  id                uuid primary key default gen_random_uuid(),
  cache_key         text not null unique,
  content_type      text not null check (content_type in ('video', 'podcast')),
  chapter_id        uuid references public.chapters(id) on delete cascade,
  part_key          text,                      -- null = chapitre entier
  voice_id          text not null references public.media_voices(id),
  style             text,
  formats           text[] not null default '{}',
  include_quiz      boolean not null default false,
  include_subtitles boolean not null default false,
  language          text not null default 'fr',
  library_version   smallint not null,
  source_hash       text not null,             -- empreinte du texte du cours utilisé
  title             text not null,
  source_title      text not null,
  duration_minutes  smallint not null,
  script            jsonb,
  source_job_id     uuid references public.media_generation_jobs(id) on delete set null,
  status            text not null default 'ready' check (status in ('ready', 'retired')),
  uses              integer not null default 0,
  created_at        timestamptz not null default now(),
  last_used_at      timestamptz
);

create index if not exists media_library_chapter_idx on public.media_library (chapter_id, content_type);

create table if not exists public.media_library_assets (
  id               uuid primary key default gen_random_uuid(),
  library_id       uuid not null references public.media_library(id) on delete cascade,
  kind             text not null check (kind in ('video', 'podcast', 'subtitles_vtt', 'subtitles_srt', 'transcript', 'summary')),
  format           text check (format in ('16:9', '9:16', '1:1')),
  storage_provider text not null check (storage_provider in ('s3', 'supabase')),
  storage_key      text not null,
  mime_type        text not null,
  bytes            bigint,
  duration_seconds numeric(8, 2)
);

create index if not exists media_library_assets_idx on public.media_library_assets (library_id);

alter table public.media_library enable row level security;
alter table public.media_library_assets enable row level security;
revoke all on public.media_library, public.media_library_assets from anon, authenticated;

-- ════════════════════════════════════════════════════════════════════════════
-- 2. Demandes : origine, clé de cache, lien vers la bibliothèque
-- ════════════════════════════════════════════════════════════════════════════

alter table public.media_generation_jobs add column if not exists origin text not null default 'student';
alter table public.media_generation_jobs drop constraint if exists media_generation_jobs_origin_check;
alter table public.media_generation_jobs add constraint media_generation_jobs_origin_check
  check (origin in ('student', 'library'));
alter table public.media_generation_jobs add column if not exists cache_key text;
alter table public.media_generation_jobs add column if not exists library_id uuid references public.media_library(id) on delete set null;
-- Ce qu'il faut pour ranger le résultat dans la bibliothèque : partie, empreinte du cours, version,
-- et pour une demande « en attente » la production qu'elle suit (followJobId).
alter table public.media_generation_jobs add column if not exists library_meta jsonb not null default '{}';

-- Production en cours pour une même clé (deux élèves en même temps : le second attend le premier).
create index if not exists media_jobs_cache_key_active_idx on public.media_generation_jobs (cache_key)
  where cache_key is not null and status in ('queued', 'extracting', 'scripting', 'generating_audio', 'rendering_video');

-- ════════════════════════════════════════════════════════════════════════════
-- 3. Cache durable des réponses de Cognix IA
-- ════════════════════════════════════════════════════════════════════════════

create table if not exists public.ai_answer_cache (
  id            uuid primary key default gen_random_uuid(),
  question_key  text not null unique,          -- « <classe>:<empreinte de la question normalisée> »
  level         text not null,
  question      text not null,
  answer        text not null,
  hits          integer not null default 0,
  created_at    timestamptz not null default now(),
  last_used_at  timestamptz
);

alter table public.ai_answer_cache enable row level security;
revoke all on public.ai_answer_cache from anon, authenticated;
