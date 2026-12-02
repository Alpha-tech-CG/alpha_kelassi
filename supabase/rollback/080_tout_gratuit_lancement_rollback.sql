-- Rollback de la migration 080 — restaure le calcul normal des droits.
--
-- À exécuter quand les paiements sont réactivés (RCCM obtenu) : le niveau
-- redevient celui des abonnements réels (admin = 3, sinon max des abonnements
-- actifs/pending non expirés, sinon 0). Corps identique à la migration 057.
--
-- ⚠️ Après ce rollback, repasser aussi le flag PAYMENTS_ENABLED à true côté
-- app mobile et reconstruire l'APK/AAB, sinon l'app ne proposera toujours pas
-- l'achat.

create or replace function public.user_plan_level(p_user_id uuid)
returns int language sql stable security definer set search_path = public as $$
  select case
    when p_user_id is null then 0
    when exists (select 1 from public.users where id = p_user_id and role = 'admin') then 3
    else coalesce((
      select max(public.plan_level(s.plan::text))
      from public.subscriptions s
      where s.user_id = p_user_id
        and s.status in ('active', 'pending')
        and coalesce(s.started_at, s.created_at) <= now()
        and (s.expires_at is null or s.expires_at > now())
    ), 0)
  end
$$;
