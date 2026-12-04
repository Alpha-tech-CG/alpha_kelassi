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

/** Durées proposées : vidéo jusqu'à 10 min, podcast jusqu'à 20 min. */
export const MEDIA_VIDEO_DURATIONS = [1, 3, 5, 10] as const
export const MEDIA_PODCAST_DURATIONS = [5, 10, 15, 20] as const
export const MEDIA_DURATIONS = [1, 3, 5, 10, 15, 20] as const
export type MediaDuration = (typeof MEDIA_DURATIONS)[number]

/** L'élève crée SOIT une vidéo expliquée, SOIT un podcast à deux voix. */
export const MEDIA_CONTENT_TYPES = ['video', 'podcast'] as const
export type MediaContentType = (typeof MEDIA_CONTENT_TYPES)[number]

export function mediaDurationsFor(type: MediaContentType): readonly number[] {
  return type === 'podcast' ? MEDIA_PODCAST_DURATIONS : MEDIA_VIDEO_DURATIONS
}

export function isValidDuration(type: MediaContentType, minutes: number): boolean {
  return mediaDurationsFor(type).includes(minutes)
}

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
  /** narrator = voix off d'une vidéo ; duo = les deux animateurs d'un podcast. */
  kind: 'narrator' | 'duo'
  label: string
  gender: 'female' | 'male' | 'mixed'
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

/** Les 5 étapes affichées dans la barre de progression (vidéo). */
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

/** Étapes d'un podcast : pas d'animation ni de rendu vidéo, un montage audio. */
export const MEDIA_PODCAST_STAGES = [
  { key: 'analyse', label: 'Analyse du cours',           statuses: ['queued', 'extracting'] },
  { key: 'script',  label: 'Écriture de la discussion',  statuses: ['scripting', 'awaiting_script_approval'] },
  { key: 'voix',    label: 'Enregistrement des voix',    statuses: ['generating_audio'] },
  { key: 'montage', label: 'Montage du podcast',         statuses: [] },
] as const satisfies readonly { key: string; label: string; statuses: readonly MediaJobStatus[] }[]

export function mediaStagesFor(type: MediaContentType): readonly { key: string; label: string; statuses: readonly MediaJobStatus[] }[] {
  return type === 'podcast' ? MEDIA_PODCAST_STAGES : MEDIA_PROGRESS_STAGES
}

/** Index de l'étape affichée pour un type de contenu (longueur = tout est terminé). */
export function mediaStageIndexFor(type: MediaContentType, status: MediaJobStatus, progress = 0): number {
  if (type !== 'podcast') return mediaStageIndex(status)
  if (status === 'completed') return MEDIA_PODCAST_STAGES.length
  // Le montage (assemblage + MP3) est la fin de l'étape audio : au-delà de 90 %.
  if (status === 'generating_audio' && progress >= 90) return 3
  const i = MEDIA_PODCAST_STAGES.findIndex((s) => (s.statuses as readonly string[]).includes(status))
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

/** Crédits de la narration d'une vidéo selon la durée (voix ElevenLabs). */
export const MEDIA_NARRATION_CREDITS: Partial<Record<MediaDuration, number>> = { 1: 1, 3: 2, 5: 3, 10: 5 }
/** Crédits d'un podcast à deux voix (Gemini) selon la durée. */
export const MEDIA_PODCAST_CREDITS: Partial<Record<MediaDuration, number>> = { 5: 1, 10: 2, 15: 3, 20: 4 }

export interface MediaCostInput {
  durationMinutes: number
  wantVideo: boolean
  wantPodcast: boolean
  formats: readonly string[]
}

/**
 * Coût d'une génération, en crédits. Podcast : selon la durée (5 → 1 … 20 → 4).
 * Vidéo : la narration (selon la durée) plus un crédit par format rendu.
 * (Les anciennes demandes « vidéo + podcast » gardent l'ancienne règle.)
 * Renvoie 0 pour une demande vide ou invalide.
 */
export function mediaCreditCost(input: MediaCostInput): number {
  if (!input.wantVideo && !input.wantPodcast) return 0
  if (input.wantPodcast && !input.wantVideo) return MEDIA_PODCAST_CREDITS[input.durationMinutes as MediaDuration] ?? 0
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

/* ── Contrat du script de podcast (discussion à deux voix) ───────────────── */

/**
 * Podcast façon « discussion entre deux animateurs » : A, curieux, pose les
 * questions de l'élève et reformule ; B explique et nomme les notions. Le
 * texte est lu tel quel par la synthèse vocale (Gemini, deux voix).
 */
export type PodcastSpeaker = 'A' | 'B'

export type PodcastTurn = {
  speaker: PodcastSpeaker
  /** Réplique parlée : en toutes lettres, sans LaTeX ni Markdown. */
  text: string
}

export type PodcastSegment = {
  title: string
  turns: PodcastTurn[]
}

export type PodcastScript = {
  kind: 'podcast'
  title: string
  language: string
  targetDurationSeconds: number
  summary: string
  disclaimer?: string
  /** Prénoms des animateurs, prononcés dans la discussion. */
  hosts: { A: string; B: string }
  segments: PodcastSegment[]
}

export type MediaScript = CourseVideoScript | PodcastScript

export function isPodcastScript(script: unknown): script is PodcastScript {
  return Boolean(script && typeof script === 'object' && (script as { kind?: unknown }).kind === 'podcast')
}

/** Débit mesuré des voix Gemini en discussion (29/11/2026 : 758 mots en 4,2 min ≈ 180 mots par minute). */
export const DIALOGUE_WORDS_PER_SECOND = 3.0

export function podcastWords(script: Pick<PodcastScript, 'segments'>): number {
  return script.segments.reduce((n, seg) => n + seg.turns.reduce((m, t) => m + countWords(t.text), 0), 0)
}

export function estimatePodcastSeconds(script: Pick<PodcastScript, 'segments'>): number {
  return Math.round(podcastWords(script) / DIALOGUE_WORDS_PER_SECOND)
}

/** Transcription du podcast : « Prénom : réplique », par partie. */
export function podcastTranscript(script: Pick<PodcastScript, 'title' | 'hosts' | 'segments'>): string {
  const parts = [script.title, '']
  for (const seg of script.segments) {
    parts.push(`— ${seg.title} —`, '')
    for (const t of seg.turns) parts.push(`${script.hosts[t.speaker]} : ${t.text}`, '')
  }
  return parts.join('\n').trim()
}

/* ── Durée automatique (l'élève ne la choisit plus) ───────────────────────── */

/**
 * Durée décidée par le serveur d'après la longueur du texte choisi (en
 * caractères, après nettoyage) et selon qu'il s'agit d'une partie de chapitre
 * ou du chapitre entier. Une partie donne un contenu court et ciblé.
 */
export function autoDurationMinutes(type: MediaContentType, chars: number, isPart: boolean): MediaDuration {
  if (type === 'podcast') {
    if (isPart) return chars < 2500 ? 5 : 10
    return chars < 6000 ? 10 : chars < 15000 ? 15 : 20
  }
  if (isPart) return chars < 2500 ? 3 : 5
  return chars < 6000 ? 5 : 10
}

/** Fourchette de crédits affichée avant la création (la durée exacte dépend du texte). */
export function mediaCreditRange(type: MediaContentType, isPart: boolean, formats = 1): [number, number] {
  const durations = type === 'podcast'
    ? (isPart ? [5, 10] : [10, 20])
    : (isPart ? [3, 5] : [5, 10])
  const cost = (d: number) => mediaCreditCost({ durationMinutes: d, wantVideo: type === 'video', wantPodcast: type === 'podcast', formats: type === 'video' ? Array.from({ length: Math.max(1, formats) }, (_, i) => MEDIA_FORMATS[i] ?? '16:9') : [] })
  return [cost(durations[0]!), cost(durations[1]!)]
}

/* ── Bibliothèque partagée ────────────────────────────────────────────────── */

/**
 * Version de la bibliothèque par type de contenu. L'augmenter (nouveau style
 * de vidéo, nouvelle façon d'écrire les podcasts…) fait produire de nouveaux
 * fichiers ; tant qu'elle ne change pas, ce qui existe est simplement livré.
 */
export const MEDIA_LIBRARY_VERSION: Record<MediaContentType, number> = { podcast: 1, video: 1 }
