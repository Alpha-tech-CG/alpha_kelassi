import type { SupabaseClient } from '@supabase/supabase-js'
import { MEDIA_LIMITS } from '@alpha-kelassi/types'
import { assembleChapterText, cleanSourceText, clipSourceText } from './source-text'
import { MediaError } from './errors'
import { extractChapterPart, listChapterParts, stripExerciseSections, type ChapterLesson, type ChapterPart } from './chapter-parts'

/**
 * Extraction du texte d'un cours. Elle a lieu à la création de la demande,
 * avec le client Supabase DE L'ÉLÈVE : la RLS s'applique (classe verrouillée,
 * contenu réservé), l'élève ne peut donc transformer que ce qu'il peut lire.
 */

export interface ExtractedSource {
  title: string
  text: string
  clipped: boolean
}

/** Types de leçons dont le texte sert de matière au script. */
const TEXT_LESSON_TYPES = ['cours', 'resume', 'fiche']

function finish(title: string, raw: string): ExtractedSource {
  const { text, clipped } = clipSourceText(raw, MEDIA_LIMITS.sourceMaxChars)
  if (text.length < MEDIA_LIMITS.sourceMinChars) throw new MediaError('SOURCE_EMPTY')
  return { title: title.trim().slice(0, MEDIA_LIMITS.titleMaxChars) || 'Mon cours', text, clipped }
}

// Le client typé ne connaît pas toutes les valeurs de lesson_type (fiche) :
// on lit à travers un client non typé, la RLS reste celle de l'élève.
type AnyClient = SupabaseClient

export async function extractChapter(supabase: AnyClient, chapterId: string, part?: string): Promise<ExtractedSource & { isPart: boolean }> {
  const { data: chapter } = await supabase.from('chapters').select('id, title').eq('id', chapterId).maybeSingle()
  if (!chapter) throw new MediaError('SOURCE_NOT_FOUND')
  const { data: lessons, error } = await supabase
    .from('lessons')
    .select('id, title, type, content, order_index')
    .eq('chapter_id', chapterId)
    .in('type', TEXT_LESSON_TYPES)
    .order('order_index')
  if (error) throw new MediaError('SOURCE_NOT_FOUND', error.message)
  return chapterSource((chapter as { title: string }).title, (lessons ?? []) as ChapterLesson[], part)
}

/**
 * Texte d'un chapitre (ou d'une partie) à partir de ses leçons. Partagé par
 * la création d'une demande et la préproduction de la bibliothèque : le même
 * découpage donne le même texte, donc la même clé de bibliothèque.
 */
export function chapterSource(chapterTitle: string, lessons: ChapterLesson[], part?: string | null): ExtractedSource & { isPart: boolean } {
  if (part) {
    // Partie précise : seulement ce que l'élève n'a pas compris.
    const found = extractChapterPart(lessons, part)
    if (!found) throw new MediaError('SOURCE_NOT_FOUND', `partie ${part}`)
    return { ...finish(`${chapterTitle.trim()} — ${found.title}`, found.text), isPart: true }
  }
  // Chapitre entier : le cours, sans les exercices ni leurs corrigés.
  const course = lessons.map((r) => ({ ...r, content: stripExerciseSections(r.content ?? '') }))
  return { ...finish(chapterTitle, assembleChapterText(chapterTitle, course)), isPart: false }
}

export const COURSE_LESSON_TYPES = TEXT_LESSON_TYPES

/** Parties qu'on peut choisir dans un chapitre (leçons et intertitres), avec les droits de l'élève. */
export async function chapterParts(supabase: AnyClient, chapterId: string): Promise<{ title: string; parts: ChapterPart[] }> {
  const { data: chapter } = await supabase.from('chapters').select('id, title').eq('id', chapterId).maybeSingle()
  if (!chapter) throw new MediaError('SOURCE_NOT_FOUND')
  const { data: lessons } = await supabase
    .from('lessons')
    .select('id, title, content, order_index')
    .eq('chapter_id', chapterId)
    .in('type', TEXT_LESSON_TYPES)
    .order('order_index')
  return { title: (chapter as { title: string }).title, parts: listChapterParts((lessons ?? []) as ChapterLesson[]) }
}

export async function extractLesson(supabase: AnyClient, lessonId: string): Promise<ExtractedSource> {
  const { data: lesson } = await supabase.from('lessons').select('title, type, content').eq('id', lessonId).maybeSingle()
  if (!lesson) throw new MediaError('SOURCE_NOT_FOUND')
  const l = lesson as { title: string; content: string | null }
  return finish(l.title, cleanSourceText(l.content ?? ''))
}

export function extractPastedText(title: string, text: string): ExtractedSource {
  return finish(title, cleanSourceText(text))
}

/** Texte d'un PDF (couche texte ; un PDF scanné sans texte est refusé). */
export async function extractPdf(title: string, buffer: Buffer): Promise<ExtractedSource> {
  if (buffer.byteLength > MEDIA_LIMITS.pdfMaxBytes) throw new MediaError('PDF_TOO_LARGE')
  if (buffer.subarray(0, 5).toString('latin1') !== '%PDF-') throw new MediaError('PDF_INVALID')

  let raw = ''
  try {
    // pdfjs-dist v4 est ESM-only : même chargement que /api/admin/documents.
    const pdfjs = await import('pdfjs-dist')
    const { createRequire } = await import('module')
    const _require = createRequire(process.cwd() + '/package.json')
    pdfjs.GlobalWorkerOptions.workerSrc = _require.resolve('pdfjs-dist/build/pdf.worker.min.mjs')
    const doc = await pdfjs.getDocument({
      data: new Uint8Array(buffer),
      useWorkerFetch: false,
      isEvalSupported: false,
      useSystemFonts: true,
      disableFontFace: true,
    }).promise
    const pages: string[] = []
    const maxPages = Math.min(doc.numPages, 80)
    for (let i = 1; i <= maxPages; i++) {
      const page = await doc.getPage(i)
      const content = await page.getTextContent()
      pages.push(content.items.map((item) => ('str' in item ? (item as { str: string }).str : '')).join(' '))
    }
    await doc.destroy()
    raw = pages.join('\n\n')
  } catch (err) {
    throw new MediaError('PDF_INVALID', err instanceof Error ? err.message : String(err))
  }
  return finish(title, cleanSourceText(raw))
}
