import { NextRequest, NextResponse } from 'next/server'
import { authenticate } from '@/lib/supabase/api'
import { z } from 'zod'
import { STUDY_LEVELS } from '@alpha-kelassi/types'

const schema = z.object({
  track_type: z.enum(['generale', 'technique', 'professionnel']).default('generale'),
  // Toutes les classes de l'enum `study_level`, séries techniques comprises :
  // une liste figée ici rejetait en silence tout élève de G2, G3, BG, R…
  level: z.enum(STUDY_LEVELS),
  // Un parcours peut n'avoir pas encore de matières (créées au fur et à mesure)
  subject_ids: z.array(z.string().uuid()).max(12).default([]),
})

/** POST /api/onboarding/complete — finalise l'onboarding */
export async function POST(req: NextRequest) {
  const { user, supabase } = await authenticate(req)
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })

  let body: z.infer<typeof schema>
  try {
    body = schema.parse(await req.json())
  } catch {
    return NextResponse.json({ error: 'Corps invalide' }, { status: 400 })
  }

  const { track_type, level, subject_ids } = body

  // Classe verrouillée après l'inscription (anti-triche, migration 081) : un élève déjà
  // inscrit ne peut pas changer de classe ; seule l'équipe Cognix le peut depuis l'admin.
  const { data: current } = await supabase
    .from('users')
    .select('onboarding_completed, study_level_pref, track_type')
    .eq('id', user.id)
    .maybeSingle()
  if (
    current?.onboarding_completed &&
    (current.study_level_pref !== level || (current.track_type ?? 'generale') !== track_type)
  ) {
    return NextResponse.json(
      { error: { code: 'CLASS_LOCKED', message: 'Ta classe ne peut plus être changée. Contacte l’équipe Cognix si elle est incorrecte.' } },
      { status: 403 }
    )
  }

  // Marque l'onboarding terminé + sauvegarde les préférences (filière + parcours)
  const { error: updateError } = await supabase
    .from('users')
    .update({
      onboarding_completed: true,
      track_type,
      study_level_pref: level,
      subject_ids_pref: subject_ids,
    })
    .eq('id', user.id)
  // Sans ce contrôle, un échec d'écriture passait pour un succès : l'élève
  // repartait sur l'accueil avec son ancien parcours.
  if (updateError) {
    return NextResponse.json(
      { error: { code: 'UPDATE_FAILED', message: 'Impossible d’enregistrer ton parcours.' } },
      { status: 500 }
    )
  }

  // Crée les entrées user_progress pour les matières choisies (si l'élève en a choisi)
  if (subject_ids.length > 0) {
    await supabase.from('user_progress').upsert(
      subject_ids.map((sid) => ({ user_id: user.id, subject_id: sid })),
      { onConflict: 'user_id,subject_id', ignoreDuplicates: true }
    )
  }

  return NextResponse.json({ data: { completed: true } })
}
