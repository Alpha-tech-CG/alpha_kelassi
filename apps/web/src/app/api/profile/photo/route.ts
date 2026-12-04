import { NextRequest, NextResponse, after } from 'next/server'
import { z } from 'zod'
import { authenticate } from '@/lib/supabase/api'
import { supabaseAdmin } from '@/lib/admin-guard'
import { moderateMedia } from '@/lib/moderation'
import { rateLimit, tooMany } from '@/lib/rate-limit'
import { PHOTO_COLUMN, PHOTO_REJECTED_COLUMN, PROFILE_MEDIA_BUCKET, validateProfilePhotoPath, type ProfilePhotoKind } from '@/lib/profile/photos'

export const maxDuration = 60

const schema = z.object({
  kind: z.enum(['avatar', 'cover']),
  /** Chemin déposé par l'appli dans profile-media, ou null pour retirer la photo. */
  path: z.string().max(200).nullable(),
})

/**
 * POST /api/profile/photo — change ou retire la photo de profil / de couverture.
 *
 * Comme les photos des groupes : la photo s'affiche tout de suite, l'IA la
 * vérifie ensuite (after()) ; si elle est refusée, elle est retirée du profil,
 * le fichier est effacé et un signalement est créé pour les admins.
 */
export async function POST(req: NextRequest) {
  const { user } = await authenticate(req)
  if (!user) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 })
  if (!(await rateLimit(`profile-photo:${user.id}`, 12, 3600))) return tooMany()

  let body: z.infer<typeof schema>
  try { body = schema.parse(await req.json()) }
  catch { return NextResponse.json({ error: { code: 'BAD_REQUEST' } }, { status: 400 }) }

  const kind = body.kind as ProfilePhotoKind
  const column = PHOTO_COLUMN[kind]
  const rejectedColumn = PHOTO_REJECTED_COLUMN[kind]
  let mime: string | null = null

  if (body.path) {
    mime = validateProfilePhotoPath(body.path, user.id, kind)
    if (!mime) return NextResponse.json({ error: { code: 'BAD_REQUEST', message: 'Photo invalide.' } }, { status: 400 })
    // Le fichier doit vraiment exister (déposé par l'appli juste avant).
    const name = body.path.split('/')[1]!
    const { data: found } = await supabaseAdmin.storage.from(PROFILE_MEDIA_BUCKET).list(user.id, { search: name, limit: 1 })
    if (!found?.some((f) => f.name === name)) {
      return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Photo introuvable, réessaie.' } }, { status: 400 })
    }
  }

  const { data: before } = await supabaseAdmin.from('users').select(column).eq('id', user.id).maybeSingle()
  const previous = (before as Record<string, string | null> | null)?.[column] ?? null

  // L'élève agit (nouvelle photo ou retrait) : un éventuel refus précédent est résolu.
  const { error } = await supabaseAdmin.from('users').update({ [column]: body.path, [rejectedColumn]: null }).eq('id', user.id)
  if (error) {
    console.error('[/api/profile/photo]', error)
    return NextResponse.json({ error: { code: 'DB_ERROR', message: 'La photo n’a pas pu être enregistrée. Réessaie.' } }, { status: 500 })
  }

  const newPath = body.path
  after(async () => {
    // L'ancienne photo ne sert plus.
    if (previous && previous !== newPath) {
      await supabaseAdmin.storage.from(PROFILE_MEDIA_BUCKET).remove([previous]).catch(() => null)
    }
    if (!newPath || !mime) return
    const { data: file } = await supabaseAdmin.storage.from(PROFILE_MEDIA_BUCKET).download(newPath)
    if (!file) return
    const verdict = await moderateMedia(new Uint8Array(await file.arrayBuffer()), mime)
    if (verdict.ok) return
    // Refusée : on la retire seulement si l'élève ne l'a pas déjà remplacée,
    // et on note la date du refus pour que l'appli puisse le lui dire.
    await supabaseAdmin.from('users').update({ [column]: null, [rejectedColumn]: new Date().toISOString() }).eq('id', user.id).eq(column, newPath)
    await supabaseAdmin.storage.from(PROFILE_MEDIA_BUCKET).remove([newPath]).catch(() => null)
    await supabaseAdmin.from('moderation_flags').insert({
      message_id: null, flagged_user_id: user.id, reporter_id: user.id,
      reason: `auto photo de ${kind === 'avatar' ? 'profil' : 'couverture'} (${verdict.category ?? 'inapproprie'}) : ${verdict.reason ?? ''}`.slice(0, 300),
    })
  })

  return NextResponse.json({ data: { kind, path: newPath } })
}
