import { dayPeriodKey, mediaCreditCost, periodKeyFor, quotaMessage, usageLimit, type QuotaMessage } from '@alpha-kelassi/types'
import { supabaseAdmin } from '@/lib/admin-guard'
import { rawRedis } from '@/lib/redis'
import type { Entitlements } from '@/lib/subscription/server'
import { MediaError, logMedia } from './errors'

/**
 * Crédits du Studio, sur le compteur de quotas existant (type `media_credits`,
 * période mensuelle). Règle affichée à l'élève :
 *   - écrire et réécrire le script est gratuit ;
 *   - les crédits sont RÉSERVÉS quand il valide le script (début des étapes
 *     payantes : voix et rendu) ;
 *   - ils sont RENDUS automatiquement si la génération échoue ou est annulée.
 * Chaque passe de rendu a sa propre clé (`media:<job>:<attempt>`), si bien
 * qu'une nouvelle tentative du même appel ne débite jamais deux fois.
 */

export { mediaCreditCost }

export function creditRequestKey(jobId: string, attempt: number): string {
  return `media:${jobId}:${attempt}`
}

export interface CreditReservation {
  allowed: boolean
  duplicate: boolean
  used: number
  limit: number | null
  remaining: number | null
  message: QuotaMessage
  requestKey: string
}

/** Garde-fou de coût global : crédits consommés par jour, tous élèves confondus. */
function globalDailyCap(): number | null {
  const raw = process.env['MEDIA_GLOBAL_DAILY_CREDITS']
  if (!raw) return null
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 ? n : null
}

async function reserveGlobal(amount: number): Promise<boolean> {
  const cap = globalDailyCap()
  const redis = rawRedis()
  if (cap === null || !redis) return true
  const key = `media:global:${dayPeriodKey()}`
  try {
    const total = await redis.incrby(key, amount)
    if (total === amount) await redis.expire(key, 26 * 3600)
    if (total > cap) {
      await redis.decrby(key, amount)
      return false
    }
    return true
  } catch (err) {
    // Panne Redis : on n'empêche pas l'élève de générer (le quota individuel reste appliqué en base).
    logMedia('global_cap_unavailable', { error: err instanceof Error ? err.message : String(err) })
    return true
  }
}

async function releaseGlobal(amount: number): Promise<void> {
  const redis = rawRedis()
  if (globalDailyCap() === null || !redis) return
  try { await redis.decrby(`media:global:${dayPeriodKey()}`, amount) } catch { /* sans effet */ }
}

export async function reserveCredits(ent: Entitlements, jobId: string, attempt: number, amount: number): Promise<CreditReservation> {
  const requestKey = creditRequestKey(jobId, attempt)
  const limit = usageLimit('media_credits', ent.plan)
  const period = periodKeyFor('media_credits')

  if (!(await reserveGlobal(amount))) {
    throw new MediaError('STUDIO_DISABLED', 'plafond quotidien global atteint')
  }

  const { data, error } = await supabaseAdmin.rpc('consume_usage_amount', {
    p_user_id: ent.userId,
    p_type: 'media_credits',
    p_period_key: period,
    p_limit: limit,
    p_request_key: requestKey,
    p_amount: amount,
  })
  if (error) {
    await releaseGlobal(amount)
    throw new MediaError('QUOTA_UNAVAILABLE', error.message)
  }
  const raw = (data ?? {}) as { allowed?: boolean; duplicate?: boolean; used?: number; bonus?: number }
  const used = Number(raw.used ?? 0)
  const bonus = Number(raw.bonus ?? 0)
  const allowed = raw.allowed !== false
  if (!allowed || raw.duplicate) await releaseGlobal(amount)
  return {
    allowed,
    duplicate: raw.duplicate === true,
    used,
    limit: limit === null ? null : limit + bonus,
    remaining: limit === null ? null : Math.max(0, limit + bonus - used),
    message: quotaMessage('media_credits', ent.plan, used, bonus),
    requestKey,
  }
}

/**
 * Rend les crédits d'une passe. true = rendus maintenant, false = déjà rendus
 * (ou jamais consommés), null = la base n'a pas répondu (à retenter).
 */
export async function refundCredits(userId: string, requestKey: string, amount: number): Promise<boolean | null> {
  const { data, error } = await supabaseAdmin.rpc('refund_usage', {
    p_user_id: userId, p_type: 'media_credits', p_request_key: requestKey,
  })
  if (error) {
    logMedia('credit_refund_failed', { userId, requestKey, error: error.message })
    return null
  }
  const refunded = (data as { refunded?: boolean } | null)?.refunded === true
  if (refunded) await releaseGlobal(amount)
  return refunded
}

/** Interrupteur général (variable MEDIA_STUDIO_ENABLED=false pour fermer le Studio). */
export function isStudioEnabled(): boolean {
  return process.env['MEDIA_STUDIO_ENABLED'] !== 'false'
}
