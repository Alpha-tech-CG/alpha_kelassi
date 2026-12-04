import { MEDIA_PROGRESS_FLOOR, type MediaScript } from '@alpha-kelassi/types'
import { supabaseAdmin } from '@/lib/admin-guard'
import type { MediaJobRow } from './job-view'
import { libraryFolder } from './library-key'
import { MEDIA_BUCKET } from './storage'
import { logMedia } from './errors'

/**
 * Bibliothèque partagée du Studio : produire une fois, livrer à tous.
 *   - findLibraryEntry : un fichier existe-t-il déjà pour cette clé ?
 *   - deliverFromLibrary : crée la demande de l'élève directement « terminée »,
 *     avec les fichiers de la bibliothèque (0 crédit, aucun appel à l'IA) ;
 *   - publishToLibrary : à la fin d'une production, range les fichiers dans la
 *     bibliothèque (copie dans library/…, indépendante du compte de l'élève).
 */

const LIBRARY = 'media_library'
const LIBRARY_ASSETS = 'media_library_assets'
const JOBS = 'media_generation_jobs'
const JOB_ASSETS = 'media_generation_assets'

export interface LibraryAsset {
  kind: string
  format: string | null
  storage_provider: 'supabase' | 's3'
  storage_key: string
  mime_type: string
  bytes: number | null
  duration_seconds: number | null
}

export interface LibraryEntry {
  id: string
  cache_key: string
  title: string
  duration_minutes: number
  script: MediaScript | null
  assets: LibraryAsset[]
}

export async function findLibraryEntry(cacheKey: string): Promise<LibraryEntry | null> {
  const { data } = await supabaseAdmin.from(LIBRARY)
    .select('id, cache_key, title, duration_minutes, script')
    .eq('cache_key', cacheKey).eq('status', 'ready').maybeSingle()
  if (!data) return null
  const { data: assets } = await supabaseAdmin.from(LIBRARY_ASSETS)
    .select('kind, format, storage_provider, storage_key, mime_type, bytes, duration_seconds')
    .eq('library_id', data.id)
  // Une entrée sans fichier principal ne sert à rien (production interrompue).
  const list = (assets ?? []) as LibraryAsset[]
  if (!list.some((a) => a.kind === 'podcast' || a.kind === 'video')) return null
  return { ...(data as Omit<LibraryEntry, 'assets'>), assets: list }
}

/** Production en cours pour la même clé (un autre élève vient de demander la même chose). */
export async function findActiveProducer(cacheKey: string, exceptJobId?: string): Promise<string | null> {
  let q = supabaseAdmin.from(JOBS).select('id')
    .eq('cache_key', cacheKey)
    .in('status', ['queued', 'extracting', 'scripting', 'generating_audio', 'rendering_video'])
    .is('library_meta->>followJobId', null)
    .order('created_at').limit(1)
  if (exceptJobId) q = q.neq('id', exceptJobId)
  const { data } = await q
  return (data?.[0] as { id: string } | undefined)?.id ?? null
}

async function markUsed(entry: Pick<LibraryEntry, 'id'>): Promise<void> {
  const { data } = await supabaseAdmin.from(LIBRARY).select('uses').eq('id', entry.id).maybeSingle()
  await supabaseAdmin.from(LIBRARY).update({ uses: ((data?.uses as number | undefined) ?? 0) + 1, last_used_at: new Date().toISOString() }).eq('id', entry.id)
}

/** Copie les fichiers d'une entrée sur une demande (passe `attempt`). */
async function attachAssets(job: Pick<MediaJobRow, 'id' | 'user_id'>, attempt: number, entry: LibraryEntry): Promise<void> {
  await supabaseAdmin.from(JOB_ASSETS).delete().eq('job_id', job.id).eq('attempt', attempt)
  const rows = entry.assets.map((a) => ({ ...a, job_id: job.id, user_id: job.user_id, attempt, scene_id: null }))
  if (rows.length) {
    const { error } = await supabaseAdmin.from(JOB_ASSETS).insert(rows)
    if (error) throw new Error(`fichiers de bibliothèque : ${error.message}`)
  }
}

/** Champs d'une demande servie par la bibliothèque. */
export function deliveredPatch(entry: LibraryEntry): Partial<MediaJobRow> & Record<string, unknown> {
  return {
    status: 'completed',
    current_step: 'upload',
    progress: MEDIA_PROGRESS_FLOOR.completed,
    script: entry.script,
    duration_minutes: entry.duration_minutes,
    credits_cost: 0,
    credits_status: 'none',
    library_id: entry.id,
    completed_at: new Date().toISOString(),
    locked_until: null,
    error_code: null,
    error_message: null,
  }
}

/** Termine une demande (déjà créée) avec les fichiers de la bibliothèque. */
export async function completeFromLibrary(job: MediaJobRow, entry: LibraryEntry): Promise<MediaJobRow | null> {
  await attachAssets(job, job.attempt, entry)
  const { data } = await supabaseAdmin.from(JOBS)
    .update({ ...deliveredPatch(entry), updated_at: new Date().toISOString() })
    .eq('id', job.id).select('*').maybeSingle()
  await markUsed(entry).catch(() => null)
  logMedia('library_delivered', { jobId: job.id, libraryId: entry.id })
  return (data as MediaJobRow | null) ?? null
}

/** Ajoute à la bibliothèque le résultat d'une production terminée. */
export async function publishToLibrary(job: MediaJobRow): Promise<void> {
  if (job.status !== 'completed' || !job.cache_key || job.library_id || job.source_type !== 'chapter' || !job.source_id) return
  const { data: existing } = await supabaseAdmin.from(LIBRARY).select('id').eq('cache_key', job.cache_key).maybeSingle()
  if (existing) {
    await supabaseAdmin.from(JOBS).update({ library_id: existing.id }).eq('id', job.id)
    return
  }
  const { data: assets } = await supabaseAdmin.from(JOB_ASSETS)
    .select('kind, format, storage_provider, storage_key, mime_type, bytes, duration_seconds')
    .eq('job_id', job.id).eq('attempt', job.attempt).neq('kind', 'scene_audio')
  const list = (assets ?? []) as LibraryAsset[]
  if (!list.some((a) => a.kind === 'podcast' || a.kind === 'video')) return

  // Les fichiers Supabase sont copiés dans library/… (ils survivent à la
  // suppression du compte de l'élève) ; les MP4 restent sur S3.
  const folder = libraryFolder(job.cache_key)
  const copied: LibraryAsset[] = []
  for (const a of list) {
    if (a.storage_provider !== 'supabase') { copied.push(a); continue }
    const name = a.storage_key.split('/').pop() ?? `${a.kind}`
    const target = `${folder}/${name}`
    const { error } = await supabaseAdmin.storage.from(MEDIA_BUCKET).copy(a.storage_key, target)
    if (error && !/exist/i.test(error.message)) {
      logMedia('library_copy_failed', { jobId: job.id, key: a.storage_key, error: error.message })
      return
    }
    copied.push({ ...a, storage_key: target })
  }

  const meta = job.library_meta ?? {}
  const title = job.script && 'title' in job.script ? job.script.title : job.source_title
  const { data: entry, error } = await supabaseAdmin.from(LIBRARY).insert({
    cache_key: job.cache_key,
    content_type: job.want_video ? 'video' : 'podcast',
    chapter_id: job.source_id,
    part_key: meta.partKey ?? null,
    voice_id: job.voice_id,
    style: job.want_video ? job.style : null,
    formats: job.want_video ? job.formats : [],
    include_quiz: job.want_video && job.include_quiz,
    include_subtitles: job.want_video && job.include_subtitles,
    language: job.language,
    library_version: meta.libraryVersion ?? 1,
    source_hash: meta.sourceHash ?? '',
    title,
    source_title: job.source_title,
    duration_minutes: job.duration_minutes,
    script: job.script,
    source_job_id: job.id,
  }).select('id').single()
  if (error || !entry) {
    // Une autre production vient de la ranger : rien à faire.
    if (!/duplicate/i.test(error?.message ?? '')) logMedia('library_publish_failed', { jobId: job.id, error: error?.message })
    return
  }
  await supabaseAdmin.from(LIBRARY_ASSETS).insert(copied.map((a) => ({ ...a, library_id: entry.id })))
  await supabaseAdmin.from(JOBS).update({ library_id: entry.id }).eq('id', job.id)
  logMedia('library_published', { jobId: job.id, libraryId: entry.id, cacheKey: job.cache_key })
}
