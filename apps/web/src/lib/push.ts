import { supabaseAdmin } from '@/lib/admin-guard'
import { redis } from '@/lib/redis'
import { buildExpoMessages, PREF, type PushMessage } from '@/lib/push-messages'

export type { PushKind, PushMessage } from '@/lib/push-messages'

const EXPO_URL = 'https://exp.host/--/api/v2/push/send'

/**
 * Notifications push vers l'appli (service Expo, gratuit) — migr 088.
 *
 * Les jetons sont enregistrés par l'appli (RPC register_push_token). Sur
 * Android, l'envoi n'aboutit que si les identifiants FCM sont posés dans EAS
 * (google-services.json) : sans eux, Expo répond une erreur par message et
 * l'appli garde ses pastilles et ses rappels locaux.
 */

/**
 * Envoie une notification aux élèves donnés qui l'acceptent (préférence par
 * type). `throttleKey` : une seule notification par élève et par clé toutes les
 * `throttleSec` secondes (un groupe très actif ne fait pas vibrer en continu).
 */
export async function sendPush(userIds: string[], msg: PushMessage, opts: { throttleKey?: string; throttleSec?: number } = {}) {
  const ids = [...new Set(userIds)].filter(Boolean)
  if (!ids.length) return

  const { data: prefs } = await supabaseAdmin.from('users').select(`id, ${PREF[msg.data.kind]}`).in('id', ids)
  let allowed = (prefs ?? []).filter((p: Record<string, unknown>) => p[PREF[msg.data.kind]] !== false).map((p: { id: string }) => p.id)

  if (opts.throttleKey) {
    const kept: string[] = []
    for (const id of allowed) {
      const ok = await redis.set(`push:${opts.throttleKey}:${id}`, '1', { nx: true, ex: opts.throttleSec ?? 30 }).catch(() => 'OK')
      if (ok) kept.push(id)
    }
    allowed = kept
  }
  if (!allowed.length) return

  const { data: rows } = await supabaseAdmin.from('push_tokens').select('token').in('user_id', allowed)
  const tokens = (rows ?? []).map((r: { token: string }) => r.token)
  if (!tokens.length) return

  for (const chunk of buildExpoMessages(tokens, msg)) {
    try {
      const res = await fetch(EXPO_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(chunk),
      })
      const json = await res.json().catch(() => null) as { data?: { status: string; details?: { error?: string } }[] } | null
      // Téléphone désinstallé ou jeton expiré : on oublie le jeton.
      const dead = (json?.data ?? [])
        .map((t, i) => (t.status === 'error' && t.details?.error === 'DeviceNotRegistered' ? chunk[i]!.to : null))
        .filter((t): t is string => !!t)
      if (dead.length) await supabaseAdmin.from('push_tokens').delete().in('token', dead)
    } catch (err) {
      console.warn('[push] envoi impossible', err instanceof Error ? err.message : err)
    }
  }
}
