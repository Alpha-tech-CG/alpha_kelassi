import {
  MEDIA_PROGRESS_FLOOR, isMediaJobActive, type MediaScript, type MediaJobStatus, type MediaJobStep,
} from '@alpha-kelassi/types'

/**
 * Ligne `media_generation_jobs` et sa présentation à l'élève (web et mobile).
 * Module pur : testé par node --test.
 */

export interface MediaJobRow {
  id: string
  user_id: string
  source_type: 'chapter' | 'lesson' | 'text' | 'pdf'
  source_id: string | null
  source_title: string
  source_text: string
  language: string
  style: string
  voice_id: string
  duration_minutes: number
  formats: string[]
  want_video: boolean
  want_podcast: boolean
  include_quiz: boolean
  include_subtitles: boolean
  status: MediaJobStatus
  current_step: MediaJobStep | null
  progress: number
  script: MediaScript | null
  script_version: number
  script_edited: boolean
  script_approved_at: string | null
  credits_cost: number | null
  credits_status: 'none' | 'reserved' | 'refunded'
  credit_request_key: string | null
  attempt: number
  step_attempts: number
  error_code: string | null
  error_message: string | null
  provider_state: Record<string, unknown>
  locked_until: string | null
  /** student = demande d'un élève ; library = production pour la bibliothèque partagée. */
  origin: 'student' | 'library'
  cache_key: string | null
  library_id: string | null
  library_meta: LibraryMeta
  created_at: string
  updated_at: string
  completed_at: string | null
  canceled_at: string | null
}

export interface LibraryMeta {
  partKey?: string | null
  sourceHash?: string
  libraryVersion?: number
  /** Demande en attente d'une production identique déjà lancée. */
  followJobId?: string
}

export interface MediaAssetRow {
  id: string
  kind: string
  format: string | null
  scene_id: string | null
  attempt: number
  storage_provider: 'supabase' | 's3'
  storage_key: string
  mime_type: string
  bytes: number | null
  duration_seconds: number | null
}

/**
 * Temps restant estimé, en secondes (null si rien n'est en cours ou si
 * l'élève doit agir). Ordres de grandeur mesurés sur les fournisseurs :
 * script ≈ 25 s, voix ≈ 4 s par minute de vidéo, rendu ≈ 40 s + 30 s par
 * minute et par format.
 */
export function estimateRemainingSeconds(job: Pick<MediaJobRow, 'status' | 'duration_minutes' | 'formats' | 'want_video' | 'progress'> & { want_podcast?: boolean }): number | null {
  const minutes = job.duration_minutes
  if (job.want_podcast && !job.want_video) {
    // Podcast (mesuré le 29/11) : script ≈ 45 s à 2 min, voix ≈ 12 s par minute, montage ≈ 30 s.
    const voices = minutes * 12
    switch (job.status) {
      case 'queued':
      case 'extracting':
      case 'scripting':
        return 45 + minutes * 4 + voices + 30
      case 'generating_audio': {
        const done = Math.min(1, Math.max(0, (job.progress - MEDIA_PROGRESS_FLOOR.generating_audio) / 53))
        return Math.max(10, Math.round(voices * (1 - done)) + 30)
      }
      default:
        return null
    }
  }
  const formats = job.want_video ? Math.max(1, job.formats.length) : 0
  const audio = 10 + minutes * 4
  const render = job.want_video ? 40 + minutes * 30 * formats : 20 + minutes * 3
  switch (job.status) {
    case 'queued':
    case 'extracting':
    case 'scripting':
      return 25
    case 'generating_audio':
      return audio + render
    case 'rendering_video': {
      // La progression du rendu (60 → 100) réduit l'estimation.
      const done = Math.min(1, Math.max(0, (job.progress - MEDIA_PROGRESS_FLOOR.rendering_video) / 40))
      return Math.max(5, Math.round(render * (1 - done)))
    }
    default:
      return null
  }
}

/** Un job actif sans verrou valide ni mise à jour récente est à relancer. */
export function isJobStalled(job: Pick<MediaJobRow, 'status' | 'locked_until' | 'updated_at'>, now = Date.now(), staleAfterMs = 20_000): boolean {
  if (!isMediaJobActive(job.status)) return false
  if (job.locked_until && new Date(job.locked_until).getTime() > now) return false
  return now - new Date(job.updated_at).getTime() > staleAfterMs
}

export interface MediaJobView {
  id: string
  status: MediaJobStatus
  progress: number
  currentStep: MediaJobStep | null
  estimatedTimeRemaining: number | null
  source: { type: MediaJobRow['source_type']; id: string | null; title: string }
  options: {
    style: string
    voiceId: string
    duration: number
    formats: string[]
    contentType: 'video' | 'podcast' | 'both'
    includeQuiz: boolean
    includeSubtitles: boolean
    language: string
  }
  script: MediaScript | null
  scriptVersion: number
  scriptEdited: boolean
  credits: { cost: number | null; status: MediaJobRow['credits_status'] }
  error: { code: string; message: string } | null
  assets: { id: string; kind: string; format: string | null; url: string | null; bytes: number | null; durationSeconds: number | null }[]
  createdAt: string
  updatedAt: string
  completedAt: string | null
}

export function contentTypeOf(job: Pick<MediaJobRow, 'want_video' | 'want_podcast'>): 'video' | 'podcast' | 'both' {
  if (job.want_video && job.want_podcast) return 'both'
  return job.want_video ? 'video' : 'podcast'
}

export function toJobView(
  job: MediaJobRow,
  assets: (MediaAssetRow & { url: string | null })[] = [],
  opts: { includeScript?: boolean } = {},
): MediaJobView {
  return {
    id: job.id,
    status: job.status,
    progress: job.progress,
    currentStep: job.current_step,
    estimatedTimeRemaining: estimateRemainingSeconds(job),
    source: { type: job.source_type, id: job.source_id, title: job.source_title },
    options: {
      style: job.style,
      voiceId: job.voice_id,
      duration: job.duration_minutes,
      formats: job.formats,
      contentType: contentTypeOf(job),
      includeQuiz: job.include_quiz,
      includeSubtitles: job.include_subtitles,
      language: job.language,
    },
    script: opts.includeScript === false ? null : job.script,
    scriptVersion: job.script_version,
    scriptEdited: job.script_edited,
    credits: { cost: job.credits_cost, status: job.credits_status },
    error: job.status === 'failed' && job.error_code
      ? { code: job.error_code, message: job.error_message ?? 'La génération a échoué.' }
      : null,
    // Seuls les fichiers de la dernière passe sont proposés ; l'audio par scène reste interne.
    assets: assets
      .filter((a) => a.attempt === job.attempt && a.kind !== 'scene_audio')
      .map((a) => ({ id: a.id, kind: a.kind, format: a.format, url: a.url, bytes: a.bytes, durationSeconds: a.duration_seconds })),
    createdAt: job.created_at,
    updatedAt: job.updated_at,
    completedAt: job.completed_at,
  }
}
