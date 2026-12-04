import { NextResponse } from 'next/server'
import { z } from 'zod'
import { LEVEL_META, STUDY_LEVELS } from '@alpha-kelassi/types'
import { authenticate } from '@/lib/supabase/api'
import { supabaseAdmin } from '@/lib/admin-guard'

/**
 * Élèves exceptionnellement autorisés à changer de classe eux-mêmes depuis l'app.
 *
 * La classe est normalement verrouillée après l'inscription pour tout le monde
 * (anti-triche : classements, défis, sujets d'une autre série — migrations 081 et
 * 090), et seule la console admin peut la modifier. Ces comptes-là ont, à leur
 * demande, le droit de la changer directement dans l'app. Liste volontairement
 * figée ici : aucune autre personne ne passe.
 */
const SELF_CLASS_CHANGE_EMAILS = new Set([
  'blanchemouniet@gmail.com',
  'fresneilm139@gmail.com',
  'ndialysa7@gmail.com',
])

const schema = z.object({ study_level: z.enum(STUDY_LEVELS) })

/**
 * PATCH /api/account/class — l'élève (autorisé) change sa propre classe.
 * On passe par la clé de service pour contourner le verrou (migration 081) ; la
 * filière (track_type) suit la classe, et l'action est journalisée comme côté admin.
 */
export async function PATCH(req: Request) {
  const { user } = await authenticate(req)
  if (!user) {
    return NextResponse.json({ error: { code: 'UNAUTHENTICATED', message: 'Non authentifié.' } }, { status: 401 })
  }

  const email = (user.email ?? '').trim().toLowerCase()
  if (!SELF_CLASS_CHANGE_EMAILS.has(email)) {
    return NextResponse.json(
      { error: { code: 'FORBIDDEN', message: 'Ta classe ne peut être changée que par l’équipe Cognix.' } },
      { status: 403 }
    )
  }

  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: { code: 'BAD_REQUEST', message: 'Classe invalide.' } }, { status: 400 })
  }
  const study_level = parsed.data.study_level
  const track_type = LEVEL_META[study_level].track

  const { data: before } = await supabaseAdmin.from('users')
    .select('study_level_pref, track_type').eq('id', user.id).maybeSingle()

  const { data, error } = await supabaseAdmin.from('users')
    .update({ study_level_pref: study_level, track_type })
    .eq('id', user.id).select('id, study_level_pref, track_type').single()
  if (error) {
    console.error('[/api/account/class]', error.message)
    return NextResponse.json({ error: { code: 'DB_ERROR', message: 'Une erreur est survenue, réessaie plus tard.' } }, { status: 500 })
  }

  const { error: auditError } = await supabaseAdmin.from('account_admin_audit').insert({
    admin_id: user.id, user_id: user.id, user_email: user.email ?? null, action: 'change_class',
    reason: 'Changement de classe par l’élève (accès autorisé dans l’app)',
    detail: { from: before?.study_level_pref ?? null, to: study_level, track_type, self_service: true },
  })
  if (auditError) console.error('[/api/account/class] journal', auditError.message)

  return NextResponse.json({ data })
}
