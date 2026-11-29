/**
 * Studio Cognix — vidéos animées et podcasts générés à partir d'un cours.
 * Source de vérité partagée (web, mobile) : options proposées, statuts,
 * étapes affichées, coût en crédits et contrat du script par scènes.
 *
 * Fichier autonome (aucun import), testable tel quel par `node --test`.
 * Le schéma Zod qui valide le script côté serveur vit dans
 * apps/web/src/lib/media/script-schema.ts et doit rester aligné.
 */

/* ── Options proposées à l'élève ──────────────────────────────────────────── */

export const MEDIA_STYLES = ['tableau_blanc', 'minimal_moderne', 'cartoon_educatif', 'anime_educatif', 'corporate'] as const
export type MediaStyle = (typeof MEDIA_STYLES)[number]

export interface MediaStyleMeta {
  label: string
  description: string
  /** false = affiché « bientôt », pas encore sélectionnable. */
  available: boolean
}

export const MEDIA_STYLE_META: Record<MediaStyle, MediaStyleMeta> = {
  tableau_blanc:    { label: 'Tableau blanc',     description: 'Le cours se dessine au feutre, comme en classe.',  available: true },
  minimal_moderne:  { label: 'Minimal moderne',   description: 'Typographie nette, couleurs sobres, focus sur l’essentiel.', available: true },
  cartoon_educatif: { label: 'Cartoon éducatif',  description: 'Couleurs vives et formes rondes, ton détendu.',     available: true },
  anime_educatif:   { label: 'Anime éducatif',    description: 'Ambiance manga, transitions dynamiques.',           available: false },
  corporate:        { label: 'Corporate',         description: 'Présentation professionnelle, style diapositives.', available: false },
}

export const MEDIA_DURATIONS = [1, 3, 5, 10] as const
export type MediaDuration = (typeof MEDIA_DURATIONS)[number]

export const MEDIA_FORMATS = ['16:9', '9:16', '1:1'] as const
export type MediaFormat = (typeof MEDIA_FORMATS)[number]

export const MEDIA_FORMAT_META: Record<MediaFormat, { label: string; usage: string; width: number; height: number }> = {
  '16:9': { label: 'Paysage 16:9', usage: 'YouTube, ordinateur', width: 1920, height: 1080 },
  '9:16': { label: 'Vertical 9:16', usage: 'TikTok, Reels, statut WhatsApp', width: 1080, height: 1920 },
  '1:1':  { label: 'Carré 1:1', usage: 'Instagram, Facebook', width: 1080, height: 1080 },
}

export const MEDIA_SOURCE_TYPES = ['chapter', 'lesson', 'text', 'pdf'] as const
export type MediaSourceType = (typeof MEDIA_SOURCE_TYPES)[number]

export const MEDIA_VOICE_TONES = ['pedagogique', 'energique', 'calme', 'narratif'] as const
export type MediaVoiceTone = (typeof MEDIA_VOICE_TONES)[number]

export const MEDIA_VOICE_TONE_LABELS: Record<MediaVoiceTone, string> = {
  pedagogique: 'Pédagogique',
  energique: 'Énergique',
  calme: 'Calme',
  narratif: 'Narratif',
}

export interface MediaVoice {
  id: string
  label: string
  gender: 'female' | 'male'
  tone: MediaVoiceTone
  description: string
  languages: string[]
  sample_url: string | null
}

/** Limites des imports. Vercel refuse les corps de requête au-delà de 4,5 Mo. */
export const MEDIA_LIMITS = {
  pdfMaxBytes: 4 * 1024 * 1024,
  sourceMinChars: 200,
  sourceMaxChars: 60_000,
  titleMaxChars: 200,
  /** Langues gérées par la narration ; le français est la langue principale. */
  languages: ['fr', 'en'] as readonly string[],
} as const

/* ── Statuts et étapes ────────────────────────────────────────────────────── */

export const MEDIA_JOB_STATUSES = [
  'queued', 'extracting', 'scripting', 'awaiting_script_approval',
  'generating_audio', 'rendering_video', 'completed', 'failed', 'canceled',
] as const
export type MediaJobStatus = (typeof MEDIA_JOB_STATUSES)[number]

export const MEDIA_JOB_STEPS = ['extraction', 'script', 'audio', 'animation', 'render', 'upload'] as const
export type MediaJobStep = (typeof MEDIA_JOB_STEPS)[number]

/** Statuts où un traitement serveur est en cours ou attendu. */
export const MEDIA_ACTIVE_STATUSES: readonly MediaJobStatus[] = ['queued', 'extracting', 'scripting', 'generating_audio', 'rendering_video']
/** Statuts définitifs. */
export const MEDIA_TERMINAL_STATUSES: readonly MediaJobStatus[] = ['completed', 'failed', 'canceled']

export function isMediaJobActive(status: string): boolean {
  return (MEDIA_ACTIVE_STATUSES as readonly string[]).includes(status)
}
export function isMediaJobTerminal(status: string): boolean {
  return (MEDIA_TERMINAL_STATUSES as readonly string[]).includes(status)
}

/** Les 5 étapes affichées dans la barre de progression. */
export const MEDIA_PROGRESS_STAGES = [
  { key: 'analyse',   label: 'Analyse du cours',       statuses: ['queued', 'extracting'] },
  { key: 'script',    label: 'Création du script',     statuses: ['scripting', 'awaiting_script_approval'] },
  { key: 'voix',      label: 'Génération de la voix',  statuses: ['generating_audio'] },
  { key: 'animation', label: 'Animation',              statuses: [] },
  { key: 'rendu',     label: 'Rendu final',            statuses: ['rendering_video'] },
] as const satisfies readonly { key: string; label: string; statuses: readonly MediaJobStatus[] }[]

/**
 * Index (0-4) de l'étape affichée pour un statut ; 5 = tout est terminé.
 * Pendant le rendu, l'étape « Animation » est considérée comme franchie.
 */
export function mediaStageIndex(status: MediaJobStatus): number {
  if (status === 'completed') return MEDIA_PROGRESS_STAGES.length
  const i = MEDIA_PROGRESS_STAGES.findIndex((s) => (s.statuses as readonly string[]).includes(status))
  return i === -1 ? 0 : i
}

/** Progression minimale affichée en entrant dans un statut (0-100). */
export const MEDIA_PROGRESS_FLOOR: Record<MediaJobStatus, number> = {
  queued: 0,
  extracting: 5,
  scripting: 10,
  awaiting_script_approval: 30,
  generating_audio: 35,
  rendering_video: 60,
  completed: 100,
  failed: 0,
  canceled: 0,
}

/* ── Crédits ──────────────────────────────────────────────────────────────── */

/** Crédits de la narration selon la durée (c'est elle qui coûte le plus : la voix). */
export const MEDIA_NARRATION_CREDITS: Record<MediaDuration, number> = { 1: 1, 3: 2, 5: 3, 10: 5 }

export interface MediaCostInput {
  durationMinutes: number
  wantVideo: boolean
  wantPodcast: boolean
  formats: readonly string[]
}

/**
 * Coût d'une génération, en crédits : la narration (selon la durée), plus un
 * crédit par format vidéo rendu. Le podcast réutilise la narration : il ne
 * coûte rien de plus. Renvoie 0 pour une demande vide ou invalide.
 */
export function mediaCreditCost(input: MediaCostInput): number {
  if (!input.wantVideo && !input.wantPodcast) return 0
  const narration = MEDIA_NARRATION_CREDITS[input.durationMinutes as MediaDuration]
  if (!narration) return 0
  const formats = input.wantVideo
    ? new Set(input.formats.filter((f) => (MEDIA_FORMATS as readonly string[]).includes(f))).size
    : 0
  if (input.wantVideo && formats === 0) return 0
  return narration + formats
}

/* ── Contrat du script par scènes ─────────────────────────────────────────── */

export const SCENE_VISUAL_TYPES = [
  'teacher', 'bullet_points', 'code', 'diagram', 'quiz', 'definition', 'example', 'recap',
] as const
export type SceneVisualType = (typeof SCENE_VISUAL_TYPES)[number]

export const SCENE_ANIMATIONS = ['fade', 'slide_up', 'zoom', 'write', 'pop'] as const
export type SceneAnimation = (typeof SCENE_ANIMATIONS)[number]

export type Scene = {
  id: string
  title: string
  /** Texte lu par la voix : en toutes lettres, jamais de LaTeX. */
  narration: string
  visualType: SceneVisualType
  /** Contenu affiché ; sa forme dépend de visualType (voir script-schema.ts). */
  visualData: Record<string, unknown>
  animation: string
  durationSeconds: number
}

export type CourseQuizItem = {
  question: string
  choices: string[]
  correctIndex: number
  explanation: string
}

export type CourseVideoScript = {
  title: string
  language: string
  targetDurationSeconds: number
  style: string
  /** Résumé du cours en quelques phrases (livré avec la transcription). */
  summary: string
  /** Avertissement affiché si le cours touche à la santé, au droit ou à l'argent. */
  disclaimer?: string
  scenes: Scene[]
  quiz?: CourseQuizItem[]
}

/** Débit de parole moyen en français, en mots par seconde (≈ 150 mots/min). */
export const SPEECH_WORDS_PER_SECOND = 2.5

export function countWords(text: string): number {
  const t = text.trim()
  return t ? t.split(/\s+/).length : 0
}

/** Durée estimée de la lecture d'un texte, en secondes (au moins 3 s par scène). */
export function estimateNarrationSeconds(text: string): number {
  return Math.max(3, Math.round(countWords(text) / SPEECH_WORDS_PER_SECOND))
}

/** Transcription complète : la narration de chaque scène, dans l'ordre. */
export function scriptTranscript(script: Pick<CourseVideoScript, 'title' | 'scenes'>): string {
  return [script.title, '', ...script.scenes.map((s) => `${s.title}\n${s.narration}`)].join('\n\n').trim()
}

/**
 * La voix lit la narration telle quelle : pas de LaTeX, de Markdown ni de
 * symboles mathématiques (« x au carré », pas « x^2 »). Règle partagée par le
 * serveur (validation Zod), l'éditeur web et l'application mobile.
 */
const SPOKEN_FORBIDDEN = /[$\^{}_|<>]|\*\*|(^|\n)\s*#/
export function isSpokenText(value: string): boolean {
  return !SPOKEN_FORBIDDEN.test(value)
}
