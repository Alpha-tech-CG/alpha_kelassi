import { NextRequest, NextResponse, after } from 'next/server'
import { z } from 'zod'
import { authenticate } from '@/lib/supabase/api'
import { supabaseAdmin } from '@/lib/admin-guard'
import { moderateMedia, moderateMessage } from '@/lib/moderation'
import { rateLimit, tooMany } from '@/lib/rate-limit'
import { validateGroupPhotoPath } from '@/lib/groups/settings'

export const maxDuration = 60

const schema = z.object({
  /** Description affichée dans les infos du groupe ; '' ou null pour l'effacer. */
  description: z.string().max(500).nullable().optional(),
  /** Photo déposée par l'appli dans group-media (`<groupe>/<créateur>/group-….jpg`), null pour la retirer. */
  photo_path: z.string().max(200).nullable().optional(),
})

/**
 * PATCH /api/groups/:id — photo et description du groupe (migr 088).
 * Réservé au créateur. Comme les messages : enregistré tout de suite, vérifié
 * par l'IA ensuite ; refusé → retiré et signalé aux admins.
 */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { user } = await authenticate(req)
  if (!user) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 })
  if (!(await rateLimit(`group-edit:${user.id}`, 20, 3600))) return tooMany()

  let body: z.infer<typeof schema>
  try { body = schema.parse(await req.json()) }
  catch { return NextResponse.json({ error: { code: 'BAD_REQUEST' } }, { status: 400 }) }

  const { data: group } = await supabaseAdmin.from('study_groups').select('id, created_by, photo_path').eq('id', id).maybeSingle()
  if (!group) return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Groupe introuvable.' } }, { status: 404 })
  if (group.created_by !== user.id) {
    return NextResponse.json({ error: { code: 'FORBIDDEN', message: 'Seul le créateur du groupe peut le modifier.' } }, { status: 403 })
  }

  const update: { description?: string | null; photo_path?: string | null } = {}
  if (body.description !== undefined) update.description = body.description?.trim() || null
  let mime: string | null = null
  if (body.photo_path !== undefined) {
    if (body.photo_path) {
      mime = validateGroupPhotoPath(body.photo_path, id, user.id)
      if (!mime) return NextResponse.json({ error: { code: 'BAD_REQUEST', message: 'Photo invalide.' } }, { status: 400 })
      const [folder, name] = [body.photo_path.slice(0, body.photo_path.lastIndexOf('/')), body.photo_path.split('/').pop()!]
      const { data: found } = await supabaseAdmin.storage.from('group-media').list(folder, { search: name, limit: 1 })
      if (!found?.some((f: { name: string }) => f.name === name)) {
        return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Photo introuvable, réessaie.' } }, { status: 400 })
      }
    }
    update.photo_path = body.photo_path
  }
  if (!Object.keys(update).length) return NextResponse.json({ data: {} })

  const { error } = await supabaseAdmin.from('study_groups').update(update).eq('id', id)
  if (error) {
    console.error('[PATCH /api/groups/:id]', error)
    return NextResponse.json({ error: { code: 'DB_ERROR', message: 'La modification n’a pas pu être enregistrée. Réessaie.' } }, { status: 500 })
  }

  const previous = group.photo_path as string | null
  after(async () => {
    if (update.photo_path !== undefined && previous && previous !== update.photo_path) {
      await supabaseAdmin.storage.from('group-media').remove([previous]).catch(() => null)
    }
    const flag = async (what: string, reason: string, category?: string) => {
      await supabaseAdmin.from('moderation_flags').insert({
        message_id: null, flagged_user_id: user.id, reporter_id: user.id,
        reason: `auto ${what} du groupe ${id} (${category ?? 'inapproprie'}) : ${reason}`.slice(0, 300),
      })
    }
    if (update.description) {
      const v = await moderateMessage(update.description, { allowLinks: true })
      if (!v.ok) {
        await supabaseAdmin.from('study_groups').update({ description: null }).eq('id', id).eq('description', update.description)
        await flag('description', v.reason ?? '', v.category)
      }
    }
    if (update.photo_path && mime) {
      const { data: file } = await supabaseAdmin.storage.from('group-media').download(update.photo_path)
      if (!file) return
      const v = await moderateMedia(new Uint8Array(await file.arrayBuffer()), mime)
      if (!v.ok) {
        await supabaseAdmin.from('study_groups').update({ photo_path: null }).eq('id', id).eq('photo_path', update.photo_path)
        await supabaseAdmin.storage.from('group-media').remove([update.photo_path]).catch(() => null)
        await flag('photo', v.reason ?? '', v.category)
      }
    }
  })

  return NextResponse.json({ data: update })
}
