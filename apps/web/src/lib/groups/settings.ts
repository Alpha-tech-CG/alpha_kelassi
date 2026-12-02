/**
 * Réglages d'un groupe (migr 088) — logique pure, testée.
 * Photo du groupe : bucket group-media, `<group_id>/<créateur>/group-<suffixe>.<ext>`
 * (même dossier que ses médias : la politique de dépôt de la migr 083 s'applique).
 */
const MIME_BY_EXT: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }

export function validateGroupPhotoPath(path: string, groupId: string, userId: string): string | null {
  const m = /^([0-9a-f-]{36})\/([0-9a-f-]{36})\/group-([A-Za-z0-9_-]{6,64})\.(jpg|jpeg|png|webp)$/.exec(path)
  if (!m) return null
  if (m[1] !== groupId.toLowerCase() || m[2] !== userId.toLowerCase()) return null
  return MIME_BY_EXT[m[4]!] ?? null
}

/** Aperçu d'un message de groupe dans une notification. */
export function groupPushBody(senderName: string | null | undefined, kind: string, content: string): string {
  const who = (senderName ?? '').trim().split(/\s+/)[0] || 'Quelqu’un'
  const what = kind === 'image' ? (content.trim() ? `📷 ${content.trim()}` : '📷 Photo')
    : kind === 'audio' ? '🎤 Message vocal'
    : content.trim()
  const text = `${who} : ${what}`.replace(/\s+/g, ' ')
  return text.length > 140 ? `${text.slice(0, 139)}…` : text
}
