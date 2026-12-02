-- Retour arrière de la migration 089 (bibliothèque du Studio, cache Cognix IA).
-- Les fichiers de la bibliothèque (Supabase Storage, dossier library/) restent :
-- à supprimer à part si besoin.

drop table if exists public.ai_answer_cache;

drop index if exists public.media_jobs_cache_key_active_idx;
alter table public.media_generation_jobs drop column if exists library_meta;
alter table public.media_generation_jobs drop column if exists library_id;
alter table public.media_generation_jobs drop column if exists cache_key;
alter table public.media_generation_jobs drop constraint if exists media_generation_jobs_origin_check;
alter table public.media_generation_jobs drop column if exists origin;

drop table if exists public.media_library_assets;
drop table if exists public.media_library;
