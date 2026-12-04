import type { MediaJobStatus, MediaJobStep, MediaScript, MediaVoice } from '@alpha-kelassi/types'
import { api } from './billing'

/**
 * Studio dans l'application : mêmes routes que le site (/api/generation…),
 * authentifiées par le jeton Bearer de l'élève. Aucune clé de fournisseur
 * (Gemini, ElevenLabs, AWS) n'arrive jamais sur le téléphone.
 */

export interface StudioAsset {
  id: string
  kind: 'video' | 'podcast' | 'subtitles_vtt' | 'subtitles_srt' | 'transcript' | 'summary' | string
  format: string | null
  url: string | null
  bytes: number | null
  durationSeconds: number | null
}

/** Vue d'une génération renvoyée par l'API (apps/web/src/lib/media/job-view.ts). */
export interface StudioJob {
  id: string
  status: MediaJobStatus
  progress: number
  currentStep: MediaJobStep | null
  estimatedTimeRemaining: number | null
  source: { type: string; id: string | null; title: string }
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
  credits: { cost: number | null; status: 'none' | 'reserved' | 'refunded' }
  error: { code: string; message: string } | null
  assets: StudioAsset[]
  createdAt: string
  updatedAt: string
  completedAt: string | null
}

export interface StudioCredits {
  used: number
  limit: number | null
  remaining: number | null
  period: string
  message: { summary: string; detail: string; reached: boolean }
}

export interface ApiFailure {
  message: string
  code?: string
  issues?: string[]
  status: number
}

type Result<T> = { ok: true; data: T } | { ok: false; error: ApiFailure }

function failure(status: number, json: { error?: { message?: string; code?: string; issues?: string[] } }): ApiFailure {
  return {
    status,
    message: json.error?.message ?? (status === 0 ? 'Connexion impossible. Vérifie ta connexion et réessaie.' : 'Une erreur est survenue. Réessaie.'),
    code: json.error?.code,
    issues: json.error?.issues,
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<Result<T>> {
  const res = await api<T>(path, init)
  if (!res.ok || res.json.data === undefined) return { ok: false, error: failure(res.status, res.json) }
  return { ok: true, data: res.json.data as T }
}

export function listGenerations() {
  return call<{ jobs: StudioJob[]; credits: StudioCredits | null; studioEnabled: boolean; available?: { podcast: boolean; video: boolean } }>('/api/generation')
}

export function listVoices() {
  return call<MediaVoice[]>('/api/voices')
}

export interface CreateInput {
  sourceType: 'chapter' | 'text'
  courseSourceId?: string
  /** Partie précise du chapitre (clé renvoyée par listChapterParts). */
  part?: string
  title?: string
  text?: string
  rightsConfirmed?: boolean
  style: string
  voiceId: string
  /** Facultative : sans durée, le serveur la choisit d'après le texte. */
  duration?: number
  /** Une vidéo expliquée OU un podcast à deux voix. */
  contentType: 'video' | 'podcast'
  formats: string[]
  includeQuiz: boolean
  includeSubtitles: boolean
}

export interface ChapterPartOption {
  key: string
  title: string
  /** 1 = leçon, 2 = intertitre, 3 = sous-intertitre. */
  level: 1 | 2 | 3
  chars: number
}

/** Parties d'un chapitre qu'on peut cibler (les exercices sont écartés). */
export function listChapterParts(chapterId: string) {
  return call<{ title: string; parts: ChapterPartOption[] }>(`/api/generation/parts?chapterId=${encodeURIComponent(chapterId)}`)
}

export function createGeneration(input: CreateInput) {
  return call<{ jobId: string; status: MediaJobStatus; creditsCost: number; duration: number; clipped: boolean }>('/api/generation', {
    method: 'POST',
    body: JSON.stringify({ ...input, language: 'fr' }),
  })
}

export function getGeneration(jobId: string) {
  return call<StudioJob>(`/api/generation/${jobId}`)
}

export function retryGeneration(jobId: string, from: 'script' | 'media') {
  return call<StudioJob>(`/api/generation/${jobId}/retry`, { method: 'POST', body: JSON.stringify({ from }) })
}

export function cancelGeneration(jobId: string) {
  return call<StudioJob>(`/api/generation/${jobId}/cancel`, { method: 'POST', body: JSON.stringify({}) })
}

export const STATUS_LABEL: Record<MediaJobStatus, string> = {
  queued: 'En file d’attente',
  extracting: 'Analyse du cours',
  scripting: 'Écriture du script',
  awaiting_script_approval: 'Script prêt',
  generating_audio: 'Génération de la voix',
  rendering_video: 'Rendu de la vidéo',
  completed: 'Terminé',
  failed: 'Échec',
  canceled: 'Annulé',
}

export function contentLabel(type: StudioJob['options']['contentType']): string {
  return type === 'both' ? 'Vidéo + podcast' : type === 'video' ? 'Vidéo' : 'Podcast à deux voix'
}

export function formatRemaining(seconds: number | null): string | null {
  if (seconds === null) return null
  if (seconds < 60) return `environ ${Math.max(5, Math.round(seconds / 5) * 5)} s`
  return `environ ${Math.round(seconds / 60)} min`
}
