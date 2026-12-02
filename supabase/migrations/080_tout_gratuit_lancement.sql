-- Migration 080 — Tout gratuit au lancement Play Store
--
-- Contexte : au lancement, les paiements sont reportés (pas encore de RCCM,
-- statut non-commerçant). On ne vend donc aucun abonnement. Pour que l'app ne
-- comporte aucun contenu verrouillé, tout utilisateur CONNECTÉ obtient le
-- niveau effectif Pro Max (3).
--
-- Point unique : l'API (getEntitlements) ET les politiques RLS de contenu
-- (lessons/exercises/quizzes/documents/videos/pdfs) dérivent toutes de
-- `user_plan_level()` via `current_user_plan_level()`. Basculer cette seule
-- fonction suffit.
--
-- RÉVERSIBLE : restaurer la version d'origine avec
-- `supabase/rollback/080_tout_gratuit_lancement_rollback.sql`
-- (copie exacte du corps défini en migration 057), puis réactiver la vente
-- côté app mobile (flag PAYMENTS_ENABLED).
--
-- Les anonymes (p_user_id null) restent au niveau 0 : rien n'est exposé sans
-- authentification. Les quotas d'usage restent ceux de Pro Max (plafonds les
-- plus hauts), ce qui est l'état « tout débloqué » attendu.

create or replace function public.user_plan_level(p_user_id uuid)
returns int language sql stable security definer set search_path = public as $$
  select case when p_user_id is null then 0 else 3 end
$$;

-- Les droits d'exécution posés en 057 restent valables (pas de re-grant requis).
