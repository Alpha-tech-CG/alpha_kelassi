/**
 * Mise au propre du texte d'un cours avant de l'envoyer au LLM. Module pur
 * (aucune dépendance) : testé par node --test.
 *
 * Les leçons sont en Markdown avec des encadrés (`> **📘 Titre**`), des
 * images, parfois du HTML et des tableaux. On garde le texte et les formules
 * LaTeX (Gemini les comprend), on retire ce qui ne se lit pas.
 */

export function cleanSourceText(raw: string): string {
  return raw
    .replace(/\r\n?/g, '\n')
    // Images Markdown et balises HTML : rien à lire.
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/<\/?[a-z][^>]*>/gi, ' ')
    // Liens : on garde le texte du lien.
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    // Encadrés « > » : on garde le contenu.
    .replace(/^\s*>\s?/gm, '')
    // Séparateurs de tableaux et lignes horizontales.
    .replace(/^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/gm, '')
    .replace(/^\s*(-{3,}|\*{3,}|_{3,})\s*$/gm, '')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** Coupe proprement un texte trop long (fin de paragraphe la plus proche). */
export function clipSourceText(text: string, maxChars: number): { text: string; clipped: boolean } {
  if (text.length <= maxChars) return { text, clipped: false }
  const cut = text.lastIndexOf('\n\n', maxChars)
  return { text: text.slice(0, cut > maxChars * 0.8 ? cut : maxChars).trim(), clipped: true }
}

export interface LessonPart { title: string; type?: string; content: string | null }

/** Assemble les leçons d'un chapitre en un seul texte, dans l'ordre du programme. */
export function assembleChapterText(chapterTitle: string, lessons: LessonPart[]): string {
  const parts = lessons
    .map((l) => ({ title: l.title.trim(), body: cleanSourceText(l.content ?? '') }))
    .filter((l) => l.body.length > 0)
    .map((l) => `## ${l.title}\n\n${l.body}`)
  return parts.length ? `# ${chapterTitle.trim()}\n\n${parts.join('\n\n')}` : ''
}
