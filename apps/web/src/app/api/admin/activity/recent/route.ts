import { NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { requireAdmin, supabaseAdmin } from '@/lib/admin-guard'

/**
 * GET /api/admin/activity/recent — les derniers événements d'usage (table
 * app_events), tous élèves confondus, avec le nom de l'élève. Alimente le flux
 * « En direct » qui se rafraîchit par sondage côté client (pas de worker
 * permanent : plan Hobby).
 */
export async function GET() {
  const guard = await requireAdmin()
  if ('error' in guard) return guard.error

  // app_events n'est pas dans les types générés : client non typé pour cette table.
  const sbAny = supabaseAdmin as unknown as SupabaseClient
  const { data, error } = await sbAny
    .from('app_events')
    .select('id, user_id, name, platform, props, created_at')
    .order('created_at', { ascending: false })
    .limit(60)
  if (error) {
    console.error('[/api/admin/activity/recent]', error)
    return NextResponse.json({ error: { code: 'DB_ERROR', message: 'Une erreur est survenue, réessaie plus tard.' } }, { status: 500 })
  }

  const rows = (data ?? []) as { id: number; user_id: string | null; name: string; platform: string | null; props: Record<string, unknown> | null; created_at: string }[]
  const ids = [...new Set(rows.map((r) => r.user_id).filter((v): v is string => !!v))]
  const { data: users } = ids.length
    ? await supabaseAdmin.from('users').select('id, full_name, email').in('id', ids)
    : { data: [] as { id: string; full_name: string | null; email: string | null }[] }
  const byId = new Map((users ?? []).map((u) => [u.id, u]))

  const events = rows.map((r) => ({
    id: r.id,
    name: r.name,
    platform: r.platform,
    props: r.props,
    created_at: r.created_at,
    user: r.user_id ? (byId.get(r.user_id) ?? null) : null,
    user_id: r.user_id,
  }))

  return NextResponse.json({ data: events })
}
