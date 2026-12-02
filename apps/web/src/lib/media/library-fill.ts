import { MEDIA_LIBRARY_VERSION, MEDIA_PROGRESS_FLOOR, autoDurationMinutes } from '@alpha-kelassi/types'
import { supabaseAdmin } from '@/lib/admin-guard'
import { rawRedis } from '@/lib/redis'
import { COURSE_LESSON_TYPES, chapterSource } from './extract'
import { listChapterParts, type ChapterLesson } from './chapter-parts'
import { libraryCacheKey, sourceHash } from './library-key'
import { findActiveProducer, findLibraryEntry } from './library'
import { logMedia } from './errors'

/**
 * Préproduction de la bibliothèque : parcourt les chapitres du programme et
 * lance, pour chaque chapitre et chacune de ses parties, le podcast qui n'est
 * pas encore rangé. Une fois tout produit, le Studio ne fait plus que livrer.
 *
 * Réglages (variables d'environnement) :
 *   MEDIA_LIBRARY_DAILY_LIMIT  productions lancées par jour (0 ou vide = arrêt)
 *   MEDIA_LIBRARY_OWNER_ID     compte (admin) propriétaire de ces productions
 *   MEDIA_LIBRARY_VOICE        duo des podcasts (défaut : le premier duo actif)
 * Les vidéos s'ajouteront quand leur rendu sera ouvert (MEDIA_VIDEO_ENABLED).
 */

const CURSOR_KEY = 'media:library:cursor'
const CHAPTERS_PER_BATCH = 25

export interface FillSettings { dailyLimit: number; ownerId: string | null; voiceId: string | null }

export function fillSettings(): FillSettings {
  const n = Number(process.env['MEDIA_LIBRARY_DAILY_LIMIT'] ?? 0)
  return {
    dailyLimit: Number.isFinite(n) && n > 0 ? Math.floor(n) : 0,
    ownerId: process.env['MEDIA_LIBRARY_OWNER_ID'] || null,
    voiceId: process.env['MEDIA_LIBRARY_VOICE'] || null,
  }
}

async function defaultDuo(): Promise<string | null> {
  const { data } = await supabaseAdmin.from('media_voices').select('id').eq('kind', 'duo').eq('is_active', true).order('order_index').limit(1)
  return (data?.[0] as { id: string } | undefined)?.id ?? null
}

async function startedToday(): Promise<number> {
  const since = new Date()
  since.setUTCHours(0, 0, 0, 0)
  const { count } = await supabaseAdmin.from('media_generation_jobs')
    .select('id', { count: 'exact', head: true })
    .eq('origin', 'library').gte('created_at', since.toISOString())
  return count ?? 0
}

/** Où reprendre le parcours des chapitres (Redis si disponible, sinon depuis le début). */
async function readCursor(): Promise<string | null> {
  try { return (await rawRedis()?.get<string>(CURSOR_KEY)) ?? null } catch { return null }
}
async function writeCursor(id: string | null): Promise<void> {
  try {
    const r = rawRedis()
    if (!r) return
    if (id) await r.set(CURSOR_KEY, id)
    else await r.del(CURSOR_KEY)
  } catch { /* sans effet */ }
}

/**
 * Lance jusqu'à `max` productions manquantes et renvoie leurs identifiants.
 * S'arrête aussi au bout de `budgetMs` (le cron a d'autres choses à faire).
 */
export async function startMissingLibraryProductions(max: number, budgetMs = 60_000): Promise<{ created: string[]; scannedChapters: number; done: boolean }> {
  const settings = fillSettings()
  const created: string[] = []
  if (!settings.ownerId || max <= 0) return { created, scannedChapters: 0, done: false }
  const voiceId = settings.voiceId ?? await defaultDuo()
  if (!voiceId) return { created, scannedChapters: 0, done: false }

  const started = Date.now()
  let cursor = await readCursor()
  let scanned = 0
  while (created.length < max && Date.now() - started < budgetMs) {
    const batchStart = cursor
    let q = supabaseAdmin.from('chapters').select('id, title').order('id').limit(CHAPTERS_PER_BATCH)
    if (cursor) q = q.gt('id', cursor)
    const { data: chapters } = await q
    const batch = (chapters ?? []) as { id: string; title: string }[]
    if (!batch.length) {
      // Tout le programme a été parcouru : on repartira du début (cours modifiés).
      await writeCursor(null)
      return { created, scannedChapters: scanned, done: created.length === 0 }
    }
    const { data: lessons } = await supabaseAdmin.from('lessons')
      .select('id, title, content, chapter_id, order_index')
      .in('chapter_id', batch.map((c) => c.id)).in('type', COURSE_LESSON_TYPES).order('order_index')
    const byChapter = new Map<string, ChapterLesson[]>()
    for (const l of (lessons ?? []) as (ChapterLesson & { chapter_id: string })[]) {
      byChapter.set(l.chapter_id, [...(byChapter.get(l.chapter_id) ?? []), l])
    }

    for (const chapter of batch) {
      scanned++
      cursor = chapter.id
      const rows = byChapter.get(chapter.id) ?? []
      const items: (string | null)[] = [null, ...listChapterParts(rows).map((p) => p.key)]
      for (const part of items) {
        if (created.length >= max) break
        let source
        try { source = chapterSource(chapter.title, rows, part) } catch { continue }   // trop court, vide
        const cacheKey = libraryCacheKey({
          contentType: 'podcast', chapterId: chapter.id, partKey: part, voiceId, style: 'tableau_blanc',
          formats: [], includeQuiz: false, includeSubtitles: false, language: 'fr', sourceText: source.text,
        })
        if (await findLibraryEntry(cacheKey) || await findActiveProducer(cacheKey)) continue
        const duration = autoDurationMinutes('podcast', source.text.length, source.isPart)
        const { data: job, error } = await supabaseAdmin.from('media_generation_jobs').insert({
          user_id: settings.ownerId, origin: 'library', cache_key: cacheKey,
          library_meta: { partKey: part, sourceHash: sourceHash(source.text), libraryVersion: MEDIA_LIBRARY_VERSION.podcast },
          source_type: 'chapter', source_id: chapter.id, source_title: source.title, source_text: source.text,
          language: 'fr', style: 'tableau_blanc', voice_id: voiceId, duration_minutes: duration, formats: [],
          want_video: false, want_podcast: true, include_quiz: false, include_subtitles: false,
          status: 'scripting', current_step: 'script', progress: MEDIA_PROGRESS_FLOOR.scripting, credits_cost: 0,
        }).select('id').single()
        if (error || !job) { logMedia('library_fill_failed', { chapterId: chapter.id, part, error: error?.message }); continue }
        created.push((job as { id: string }).id)
      }
      if (created.length >= max) break
    }
    // Le chapitre en cours n'est retenu comme fait que s'il a été entièrement parcouru.
    await writeCursor(created.length >= max ? (previousOf(batch, cursor) ?? batchStart) : cursor)
  }
  logMedia('library_fill', { created: created.length, scannedChapters: scanned })
  return { created, scannedChapters: scanned, done: false }
}

/** Chapitre précédant `id` dans le lot (pour reprendre au chapitre interrompu). */
function previousOf(batch: { id: string }[], id: string | null): string | null {
  const i = batch.findIndex((c) => c.id === id)
  return i > 0 ? batch[i - 1]!.id : null
}

export async function libraryFillStatus(): Promise<{ startedToday: number; settings: FillSettings }> {
  return { startedToday: await startedToday(), settings: fillSettings() }
}
