import { cleanSourceText } from './source-text'

/**
 * Parties d'un chapitre que l'élève peut choisir (« la partie que je ne
 * comprends pas ») : les leçons du chapitre et, dans chaque leçon, ses
 * intertitres Markdown (## et ###). Module pur, testé par node --test.
 *
 * Clé d'une partie : « <id de la leçon> » pour une leçon entière,
 * « <id de la leçon>:<n> » pour le n-ième intertitre de cette leçon (compté
 * dans l'ordre du texte). La même découpe sert à lister et à extraire.
 */

export interface ChapterLesson {
  id: string
  title: string
  content: string | null
}

export interface ChapterPart {
  key: string
  title: string
  /** 1 = leçon entière, 2 = intertitre ##, 3 = sous-intertitre ###. */
  level: 1 | 2 | 3
  /** Longueur du texte (nettoyé) de la partie, intertitres inclus. */
  chars: number
}

/**
 * Sections d'exercices : le Studio explique le cours, il ne fait pas faire
 * d'exercices. Elles ne sont ni proposées ni envoyées pour un chapitre entier.
 */
export const EXERCISE_HEADING = /(^|[^\p{L}])(exercices?|solutions?|corrig[ée]s?|corrections?|[ée]valuations?|devoirs?|entra[iî]nement|tests? de connaissances|travaux dirig[ée]s|TD)(?![\p{L}])/iu

export function isExerciseHeading(title: string): boolean {
  return EXERCISE_HEADING.test(title)
}

/** Retire d'un Markdown les sections d'exercices (et leurs sous-sections). */
export function stripExerciseSections(markdown: string): string {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n')
  const drop = new Set<number>()
  for (const s of splitSections(markdown)) {
    if (isExerciseHeading(s.title)) for (let i = s.start; i < s.end; i++) drop.add(i)
  }
  return lines.filter((_, i) => !drop.has(i)).join('\n')
}

/** Une partie trop courte ne donne pas de quoi faire un podcast ou une vidéo. */
export const PART_MIN_CHARS = 300

const HEADING = /^(#{2,3})\s+(.+?)\s*#*\s*$/

interface Section { index: number; level: 2 | 3; title: string; start: number; end: number }

/** Intertitres ## / ### d'un texte Markdown (hors blocs de code), avec leur étendue. */
export function splitSections(markdown: string): Section[] {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n')
  const found: { level: 2 | 3; title: string; line: number }[] = []
  let inCode = false
  lines.forEach((line, i) => {
    if (/^\s*```/.test(line)) inCode = !inCode
    if (inCode) return
    const m = HEADING.exec(line)
    if (m) found.push({ level: m[1]!.length as 2 | 3, title: cleanTitle(m[2]!), line: i })
  })
  return found.map((h, i) => {
    // Une section va jusqu'au prochain intertitre de même niveau ou de niveau supérieur.
    const next = found.slice(i + 1).find((n) => n.level <= h.level)
    return { index: i, level: h.level, title: h.title, start: h.line, end: next ? next.line : lines.length }
  })
}

function cleanTitle(raw: string): string {
  return raw.replace(/\*\*|__|`/g, '').replace(/\s+/g, ' ').trim().slice(0, 160)
}

function sectionText(markdown: string, s: Pick<Section, 'start' | 'end'>): string {
  return cleanSourceText(markdown.replace(/\r\n?/g, '\n').split('\n').slice(s.start, s.end).join('\n'))
}

/** Liste des parties proposées pour un chapitre (les trop courtes sont écartées). */
export function listChapterParts(lessons: ChapterLesson[]): ChapterPart[] {
  const parts: ChapterPart[] = []
  const several = lessons.length > 1
  for (const lesson of lessons) {
    const content = lesson.content ?? ''
    const whole = cleanSourceText(stripExerciseSections(content)).length
    if (several && whole >= PART_MIN_CHARS) parts.push({ key: lesson.id, title: lesson.title.trim(), level: 1, chars: whole })
    const sections = splitSections(content)
    for (const s of sections) {
      // Une section d'exercices est écartée avec tout ce qu'elle contient.
      if (sections.some((p) => p.start <= s.start && s.end <= p.end && isExerciseHeading(p.title))) continue
      const chars = sectionText(content, s).length
      if (chars >= PART_MIN_CHARS) parts.push({ key: `${lesson.id}:${s.index}`, title: s.title, level: s.level, chars })
    }
  }
  return parts
}

export const PART_KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(:\d{1,3})?$/i

export function parsePartKey(key: string): { lessonId: string; section: number | null } | null {
  if (!PART_KEY.test(key)) return null
  const [lessonId, n] = key.split(':')
  return { lessonId: lessonId!, section: n === undefined ? null : Number(n) }
}

/** Titre et texte d'une partie, ou null si la clé ne correspond à rien. */
export function extractChapterPart(lessons: ChapterLesson[], key: string): { title: string; text: string } | null {
  const parsed = parsePartKey(key)
  if (!parsed) return null
  const lesson = lessons.find((l) => l.id === parsed.lessonId)
  if (!lesson) return null
  const content = lesson.content ?? ''
  if (parsed.section === null) return { title: lesson.title.trim(), text: cleanSourceText(stripExerciseSections(content)) }
  const s = splitSections(content).find((x) => x.index === parsed.section)
  if (!s) return null
  return { title: s.title, text: sectionText(content, s) }
}
