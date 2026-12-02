import { supabaseAdmin } from '@/lib/admin-guard'
import { moderateMessage, moderateMedia, type ModResult } from '@/lib/moderation'

export type RemovedReason = 'moderation' | 'author' | 'owner' | 'admin'

/**
 * Retire un message pour tous : le contenu d'origine part dans les colonnes
 * removed_* (illisibles par les clients, migr 083) et les membres voient
 * « message retiré » via le temps réel (UPDATE).
 */
export async function removeGroupMessage(messageId: string, reason: RemovedReason) {
  const { data: msg } = await supabaseAdmin.from('group_messages')
    .select('content, media_path, removed_reason').eq('id', messageId).maybeSingle()
  if (!msg || msg.removed_reason) return
  await supabaseAdmin.from('group_messages').update({
    removed_reason: reason,
    removed_content: msg.content,
    removed_media_path: msg.media_path,
    content: '',
    media_path: null,
    ai_blocked: reason === 'moderation' || reason === 'admin',
  }).eq('id', messageId)
}

/**
 * Modération APRÈS publication (le message est déjà visible). En cas de refus :
 * retrait pour tous + signalement automatique pour les cas graves.
 */
export async function moderateAfterPublish(opts: {
  messageId: string; senderId: string; content: string; mediaPath: string | null; mime: string | null; allowLinks: boolean
}) {
  let verdict: ModResult = { ok: true }
  if (opts.content.trim()) verdict = await moderateMessage(opts.content, { allowLinks: opts.allowLinks })
  if (verdict.ok && opts.mediaPath && opts.mime) {
    const { data: file } = await supabaseAdmin.storage.from('group-media').download(opts.mediaPath)
    if (file) verdict = await moderateMedia(new Uint8Array(await file.arrayBuffer()), opts.mime)
  }
  if (verdict.ok) return

  await removeGroupMessage(opts.messageId, 'moderation')
  if (verdict.category === 'sexuel' || verdict.category === 'harcelement' || verdict.category === 'violence') {
    await supabaseAdmin.from('moderation_flags').insert({
      message_id: opts.messageId, flagged_user_id: opts.senderId, reporter_id: opts.senderId,
      reason: `auto (${verdict.category}) : ${verdict.reason ?? ''}`.slice(0, 300),
    })
  }
}
