import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { LEVEL_META, STUDY_LEVELS } from '@alpha-kelassi/types'
import { requireAdmin, supabaseAdmin } from '@/lib/admin-guard'
import { isUuid } from '@/lib/query-validation'

const schema = z.object({
  study_level: z.enum(STUDY_LEVELS),
  reason: z.string().trim().min(5).max(500),
})

/**
 * PATCH /api/admin/users/:id/class — change la classe d'un élève.
 * L'élève ne peut plus la changer lui-même après l'inscription (migrations 081 et
 * 090) : seule la console le fait, par la clé de service. La filière (track_type)
 * suit la classe. Motif obligatoire, action journalisée (account_admin_audit).
 */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin()
  if ('error' in guard) return guard.error
  const { id } = await params
  if (!isUuid(id)) return NextResponse.json({ error: { code: 'BAD_REQUEST' } }, { status: 400 })

  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: { code: 'BAD_REQUEST', message: 'Classe ou motif invalide (motif : 5 caractères au moins).' } }, { status: 400 })
  }
  const { study_level, reason } = parsed.data
  const track_type = LEVEL_META[study_level].track

  const { data: before } = await supabaseAdmin.from('users')
    .select('email, study_level_pref, track_type').eq('id', id).maybeSingle()
  if (!before) return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Compte introuvable.' } }, { status: 404 })

  const { data, error } = await supabaseAdmin.from('users')
    .update({ study_level_pref: study_level, track_type })
    .eq('id', id).select('id, study_level_pref, track_type').single()
  if (error) {
    console.error('[/api/admin/users/[id]/class]', error.message)
    return NextResponse.json({ error: { code: 'DB_ERROR', message: 'Une erreur est survenue, réessaie plus tard.' } }, { status: 500 })
  }

  const { error: auditError } = await supabaseAdmin.from('account_admin_audit').insert({
    admin_id: guard.userId, user_id: id, user_email: before.email ?? null, action: 'change_class', reason,
    detail: { from: before.study_level_pref ?? null, to: study_level, track_type },
  })
  if (auditError) console.error('[/api/admin/users/[id]/class] journal', auditError.message)

  return NextResponse.json({ data })
}
