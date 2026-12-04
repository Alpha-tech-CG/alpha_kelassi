-- Retour arrière de la 091 : retire les dates de refus de photo.

alter table public.users drop column if exists avatar_rejected_at;
alter table public.users drop column if exists cover_rejected_at;
