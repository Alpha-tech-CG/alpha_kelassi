export const SUPABASE_URL =
  process.env['EXPO_PUBLIC_SUPABASE_URL'] ?? 'https://evtqdztycnttegzoleqb.supabase.co'

export const SUPABASE_ANON_KEY =
  process.env['EXPO_PUBLIC_SUPABASE_ANON_KEY'] ?? 'sb_publishable_W8oU1xSuAm-w3OyyyiyCWA_44vLMC1P'

export const API_URL =
  process.env['EXPO_PUBLIC_API_URL'] ?? 'https://alpha-kelassi-web.vercel.app'

/**
 * Vente d'abonnements dans l'app. Désactivée au lancement Play Store : les
 * paiements sont reportés (RCCM à obtenir) et vendre du contenu numérique
 * dans l'app Android via FeexPay violerait la politique Google Play Billing.
 * Pendant ce temps, tout est gratuit (migration 080 : tout utilisateur = Pro Max).
 * Repasser à `true` quand les paiements reviennent (voir rollback 080).
 */
export const PAYMENTS_ENABLED: boolean = false
