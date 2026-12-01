/**
 * Compteur de chapitres d'une matière pour la console.
 *
 * Au CEPE, Français, Mathématiques et Éveil n'ont aucun chapitre en propre : leurs
 * cours vivent dans des domaines (Grammaire, Numération, SVT…), des matières filles
 * rattachées par `parent_subject_id`. Compter les seuls chapitres directs affichait
 * « 0 chapitre » sur des matières pleines.
 */

export interface SubjectRef { id: string; parent_subject_id?: string | null }

export interface ChapterTotal { own: number; domains: number; total: number }

/** Chapitres de chaque matière, ceux de ses domaines compris. */
export function chapterTotals(
  subjects: readonly SubjectRef[],
  ownCount: (id: string) => number,
): Map<string, ChapterTotal> {
  const out = new Map<string, ChapterTotal>()
  for (const s of subjects) {
    const own = ownCount(s.id)
    out.set(s.id, { own, domains: 0, total: own })
  }
  for (const s of subjects) {
    const parent = s.parent_subject_id ? out.get(s.parent_subject_id) : undefined
    if (!parent) continue
    parent.domains += 1
    parent.total += ownCount(s.id)
  }
  return out
}

// En français, 0 et 1 prennent le singulier.
const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`

/** « 12 chapitres », ou « 4 domaines · 53 chapitres » pour une matière à domaines. */
export function chapterLabel(t: ChapterTotal | undefined): string {
  if (!t) return plural(0, 'chapitre')
  if (t.domains === 0) return plural(t.own, 'chapitre')
  return `${plural(t.domains, 'domaine')} · ${plural(t.total, 'chapitre')}`
}
