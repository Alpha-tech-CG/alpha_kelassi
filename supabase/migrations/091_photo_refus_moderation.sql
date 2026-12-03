-- Migration 091 — Prévenir l'élève quand sa photo est refusée par la modération (03/12/2026)
--
-- Jusqu'ici, quand l'IA refusait une photo de profil / de couverture (après coup,
-- cf. api/profile/photo), le serveur remettait la colonne à null et supprimait le
-- fichier EN SILENCE : la photo disparaissait au rechargement sans un mot pour
-- l'élève. On ajoute une date de refus par type de photo ; l'appli la lit au
-- chargement, prévient l'élève une fois, puis la mémorise comme « vue ».
--
-- Colonnes PRIVÉES (comme avatar_path / cover_path, migr 087) : écrites seulement
-- par le serveur (service role). Pas de miroir dans public_profiles : un refus ne
-- regarde que l'élève concerné.

alter table public.users add column if not exists avatar_rejected_at timestamptz;
alter table public.users add column if not exists cover_rejected_at  timestamptz;
