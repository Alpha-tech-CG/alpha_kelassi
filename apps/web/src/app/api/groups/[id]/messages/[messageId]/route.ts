import { NextRequest, NextResponse } from 'next/server'
import { authenticate } from '@/lib/supabase/api'
import { supabaseAdmin } from '@/lib/admin-guard'
import { removeGroupMessage } from '@/lib/groups/messages'

/**
 * DELETE /api/groups/:id/messages/:messageId — « Supprimer pour tous ».
 * Autorisé à l'auteur du message et au créateur du groupe.
 */
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string; messageId: string }> }) {
  const { id, messageId } = await params
  const { user } = await authenticate(req)
  if (!user) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 })

  const [{ data: msg }, { data: group }] = await Promise.all([
    supabaseAdmin.from('group_messages').select('sender_id, group_id').eq('id', messageId).maybeSingle(),
    supabaseAdmin.from('study_groups').select('created_by').eq('id', id).maybeSingle(),
  ])
  if (!msg || !group || msg.group_id !== id) return NextResponse.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })

  const isAuthor = msg.sender_id === user.id
  const isOwner = group.created_by === user.id
  if (!isAuthor && !isOwner) return NextResponse.json({ error: { code: 'FORBIDDEN' } }, { status: 403 })

  await removeGroupMessage(messageId, isAuthor ? 'author' : 'owner')
  return NextResponse.json({ data: { ok: true } })
}
