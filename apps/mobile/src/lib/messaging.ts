// Aides pures de la messagerie de groupe (sans React Native : testées sous node).

/** Réactions possibles sous un message (même liste que la RPC react_to_group_message, migr 087). */
export const REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'] as const

/** Regroupe les réactions d'un message : [{ emoji, count, mine }], les plus fréquentes d'abord. */
export function reactionSummary(reactions: Record<string, string> | null | undefined, meId: string | null) {
  const by = new Map<string, { emoji: string; count: number; mine: boolean }>()
  for (const [uid, emoji] of Object.entries(reactions ?? {})) {
    const cur = by.get(emoji) ?? { emoji, count: 0, mine: false }
    cur.count++
    if (uid === meId) cur.mine = true
    by.set(emoji, cur)
  }
  return [...by.values()].sort((a, b) => b.count - a.count || REACTIONS.indexOf(a.emoji as never) - REACTIONS.indexOf(b.emoji as never))
}

/**
 * Colonnes ajoutées par une migration récente (réactions, photos de profil) :
 * si la base n'est pas encore à jour (erreur 42703), on relit sans elles
 * plutôt que de laisser le chat vide.
 */
export function isMissingColumn(error: { code?: string; message?: string } | null | undefined) {
  return !!error && (error.code === '42703' || /column .* does not exist/i.test(error.message ?? ''))
}

/** Hauteurs d'onde stables pour un message (pseudo-aléatoires à partir de son identifiant). */
export function waveform(seed: string, bars = 30): number[] {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619) >>> 0
  const out: number[] = []
  for (let i = 0; i < bars; i++) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0
    const r = (h % 1000) / 1000
    // Enveloppe douce : plus calme au début et à la fin, comme une phrase parlée.
    const env = 0.45 + 0.55 * Math.sin(Math.PI * (i + 0.5) / bars)
    out.push(Math.round(4 + 18 * env * (0.35 + 0.65 * r)))
  }
  return out
}
