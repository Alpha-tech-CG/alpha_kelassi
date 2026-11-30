// Accueil : quelles matières montrer (pur, testé sous node).

export interface RecentOpen { id: string; at: number }

/** Ajoute une ouverture en tête de liste (sans doublon), 10 au plus. */
export function pushRecent(list: RecentOpen[], id: string, at: number, max = 10): RecentOpen[] {
  return [{ id, at }, ...list.filter((r) => r.id !== id)].slice(0, max)
}

/**
 * Les `n` matières à afficher sur l'accueil : les dernières ouvertes d'abord
 * (parmi les matières du parcours de l'élève), complétées si besoin par celles
 * où il a le plus avancé, puis dans l'ordre de la liste.
 */
export function pickHomeSubjects<T extends { id: string; progress: number }>(subjects: T[], recent: RecentOpen[], n = 2): T[] {
  const byId = new Map(subjects.map((s) => [s.id, s]))
  const out: T[] = []
  for (const r of [...recent].sort((a, b) => b.at - a.at)) {
    const s = byId.get(r.id)
    if (s && !out.includes(s)) out.push(s)
    if (out.length === n) return out
  }
  const rest = subjects
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => !out.includes(s))
    .sort((a, b) => b.s.progress - a.s.progress || a.i - b.i)
  for (const { s } of rest) {
    if (out.length === n) break
    out.push(s)
  }
  return out
}
