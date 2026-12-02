import { NextRequest, NextResponse, after } from 'next/server'
import { authenticate } from '@/lib/supabase/api'
import { supabaseAdmin } from '@/lib/admin-guard'
import { moderateAfterPublish } from '@/lib/groups/messages'
import { groupPushBody } from '@/lib/groups/settings'
import { sendPush } from '@/lib/push'
import { rateLimit, tooMany } from '@/lib/rate-limit'
import { z } from 'zod'
import {
  consumeUsage, getEntitlements, planRequired, quotaExceeded, refundUsage, requestKeyOf, UsageUnavailableError,
} from '@/lib/subscription/server'

export const maxDuration = 60

const MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
  m4a: 'audio/mp4', mp4: 'audio/mp4', aac: 'audio/aac', mp3: 'audio/mpeg',
}

const schema = z.object({
  kind: z.enum(['text', 'image', 'audio']).optional().default('text'),
  content: z.string().max(2000).optional().default(''),
  media_path: z.string().max(300).optional(),
  duration_ms: z.number().int().min(0).max(10 * 60 * 1000).optional(),
  /** Réponse à un message du même groupe. */
  reply_to_id: z.string().uuid().optional(),
  /** Question prioritaire : mise en avant pour les enseignants et tuteurs du groupe (Pro). */
  priority: z.boolean().optional().default(false),
})

/**
 * POST /api/groups/:id/messages — envoie un message (texte, photo ou audio).
 *
 * Publication IMMÉDIATE, modération APRÈS (28/11) : le message s'affiche tout de
 * suite chez tous les membres ; l'IA l'analyse ensuite (after()) et, s'il est
 * refusé, il est retiré pour tous (« message retiré ») et les cas graves sont
 * signalés aux admins. Le créateur du groupe peut publier des liens.
 *
 * La photo / l'audio est d'abord déposé par l'appli dans le bucket group-media
 * sous `<group_id>/<user_id>/…` (policies migr 083) ; on vérifie ce chemin ici.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { user } = await authenticate(req)
  if (!user) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 })
  if (!(await rateLimit(`group-msg:${user.id}`, 30, 60))) return tooMany()

  let body: z.infer<typeof schema>
  try { body = schema.parse(await req.json()) }
  catch { return NextResponse.json({ error: { code: 'BAD_REQUEST' } }, { status: 400 }) }

  const content = body.content.trim()
  let mime: string | null = null
  if (body.kind === 'text') {
    if (!content) return NextResponse.json({ error: { code: 'BAD_REQUEST', message: 'Message vide.' } }, { status: 400 })
    body.media_path = undefined
  } else {
    const path = body.media_path ?? ''
    const ext = path.split('.').pop()?.toLowerCase() ?? ''
    mime = MIME_BY_EXT[ext] ?? null
    const okKind = !!mime && (body.kind === 'image' ? mime.startsWith('image/') : mime.startsWith('audio/'))
    if (!path.startsWith(`${id}/${user.id}/`) || path.includes('..') || !okKind) {
      return NextResponse.json({ error: { code: 'BAD_REQUEST', message: 'Fichier invalide.' } }, { status: 400 })
    }
  }

  const ent = await getEntitlements(user.id)
  if (!ent.can('study_groups')) return planRequired('study_groups')
  if (body.priority && !ent.can('priority_study_groups')) return planRequired('priority_study_groups')

  const [{ data: member }, { data: group }] = await Promise.all([
    supabaseAdmin.from('group_members').select('user_id').eq('group_id', id).eq('user_id', user.id).maybeSingle(),
    supabaseAdmin.from('study_groups').select('created_by').eq('id', id).maybeSingle(),
  ])
  if (!member || !group) return NextResponse.json({ error: { code: 'NOT_MEMBER', message: 'Rejoins le groupe pour écrire.' } }, { status: 403 })

  if (body.reply_to_id) {
    const { data: parent } = await supabaseAdmin.from('group_messages').select('group_id').eq('id', body.reply_to_id).maybeSingle()
    if (!parent || parent.group_id !== id) body.reply_to_id = undefined
  }

  const requestKey = requestKeyOf(req)
  if (body.priority) {
    try {
      const usage = await consumeUsage(ent, 'priority_group_questions', requestKey)
      if (!usage.allowed) return quotaExceeded('priority_group_questions', usage)
    } catch (err) {
      if (!(err instanceof UsageUnavailableError)) throw err
      body.priority = false   // service de quota indisponible : publié comme message normal
    }
  }

  const { data: msg, error } = await supabaseAdmin.from('group_messages')
    .insert({
      group_id: id, sender_id: user.id, content, ai_blocked: false, is_priority: body.priority,
      kind: body.kind, media_path: body.media_path ?? null, duration_ms: body.duration_ms ?? null,
      reply_to_id: body.reply_to_id ?? null,
    })
    .select('id, group_id, sender_id, content, is_priority, kind, media_path, duration_ms, removed_reason, reply_to_id, created_at').single()
  if (error || !msg) {
    if (body.priority) await refundUsage(user.id, 'priority_group_questions', requestKey)
    console.error('[/api/groups/[id]/messages]', error)
    return NextResponse.json({ error: { code: 'DB_ERROR', message: 'Une erreur est survenue, réessaie plus tard.' } }, { status: 500 })
  }

  after(async () => {
    await moderateAfterPublish({
      messageId: msg.id, senderId: user.id, content, mediaPath: msg.media_path, mime,
      allowLinks: group.created_by === user.id,
    }).catch((err) => console.error('[group moderation]', err))
    // Notification aux autres membres, seulement si la modération a laissé passer le message.
    const { data: after } = await supabaseAdmin.from('group_messages').select('removed_reason').eq('id', msg.id).maybeSingle()
    if (after?.removed_reason) return
    const [{ data: members }, { data: g }, { data: me }] = await Promise.all([
      supabaseAdmin.from('group_members').select('user_id').eq('group_id', id),
      supabaseAdmin.from('study_groups').select('name').eq('id', id).maybeSingle(),
      supabaseAdmin.from('public_profiles').select('full_name').eq('id', user.id).maybeSingle(),
    ])
    const to = (members ?? []).map((m: { user_id: string }) => m.user_id).filter((u: string) => u !== user.id)
    await sendPush(to, {
      title: g?.name ?? 'Groupe',
      body: groupPushBody(me?.full_name, body.kind, content),
      data: { url: `/groupes/${id}`, kind: 'groups', group_id: id },
    }, { throttleKey: `group:${id}`, throttleSec: 20 }).catch((err) => console.error('[group push]', err))
  })

  return NextResponse.json({ data: msg }, { status: 201 })
}
