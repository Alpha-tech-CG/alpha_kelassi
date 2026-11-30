// Notifications push : construction des messages Expo (pur, testé sous node).

export type PushKind = 'groups' | 'corrections'

export interface PushMessage {
  title: string
  body: string
  /** `url` : écran ouvert quand l'élève touche la notification. */
  data: { url: string; kind: PushKind; [k: string]: unknown }
}

const CHANNEL: Record<PushKind, string> = { groups: 'messages', corrections: 'corrections' }
export const PREF: Record<PushKind, 'push_groups' | 'push_corrections'> = { groups: 'push_groups', corrections: 'push_corrections' }

/** Coupe un texte pour l'aperçu d'une notification. */
export function previewText(text: string, max = 120): string {
  const t = text.replace(/\s+/g, ' ').trim()
  return t.length > max ? `${t.slice(0, max - 1)}…` : t
}

/** Messages Expo pour une liste de jetons (par paquets de 100, limite du service). */
export function buildExpoMessages(tokens: string[], msg: PushMessage) {
  const all = tokens.map((to) => ({
    to, title: msg.title, body: msg.body, data: msg.data, sound: 'default',
    channelId: CHANNEL[msg.data.kind], priority: 'high' as const,
  }))
  const chunks: (typeof all)[] = []
  for (let i = 0; i < all.length; i += 100) chunks.push(all.slice(i, i + 100))
  return chunks
}
