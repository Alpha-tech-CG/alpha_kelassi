import {
  buildCues, sceneTimeline, type CourseExplainerProps, type CourseVideoScript, type SubtitleCue, type WordTiming,
} from '@alpha-kelassi/types'

/**
 * Données de la composition Remotion « CourseExplainer » et état des
 * fournisseurs conservé sur le job (`provider_state`). Module pur : testé
 * par node --test.
 */

export interface SceneAudioState {
  path: string
  seconds: number
  bytes: number
  words: WordTiming[]
}

export interface RenderState {
  renderId: string
  bucketName: string
  launchedAt: string
  progress: number
  done?: boolean
  outBucket?: string
  outKey?: string
  bytes?: number | null
}

export interface ProviderState {
  /** Passe à laquelle appartient cet état (une nouvelle passe repart de zéro). */
  attempt: number
  audio: Record<string, SceneAudioState>
  speechCharacters: number
  audioFinalized?: boolean
  renders: Record<string, RenderState>
  /** Podcast : morceaux de discussion déjà synthétisés (WAV en stockage). */
  podcast?: { chunks: Record<string, { path: string; seconds: number }>; total: number; audioTokens: number }
}

export function providerStateFor(job: { attempt: number; provider_state: Record<string, unknown> | null }): ProviderState {
  const raw = (job.provider_state ?? {}) as Partial<ProviderState>
  if (raw.attempt !== job.attempt) return { attempt: job.attempt, audio: {}, speechCharacters: 0, renders: {} }
  return {
    attempt: job.attempt,
    audio: raw.audio ?? {},
    speechCharacters: raw.speechCharacters ?? 0,
    audioFinalized: raw.audioFinalized ?? false,
    renders: raw.renders ?? {},
    ...(raw.podcast ? { podcast: raw.podcast } : {}),
  }
}

/** Progression (35 → 58) pendant la génération de la voix. */
export function audioProgress(done: number, total: number): number {
  if (total <= 0) return 35
  return Math.min(58, 35 + Math.round((23 * done) / total))
}

/** Progression (62 → 99) pendant le rendu, moyenne des formats. */
export function renderProgress(renders: RenderState[]): number {
  if (!renders.length) return 60
  const avg = renders.reduce((s, r) => s + (r.done ? 1 : Math.max(0, Math.min(1, r.progress))), 0) / renders.length
  return Math.min(99, 62 + Math.round(37 * avg))
}

/** Sous-titres calés sur la vidéo (titre, puis scènes à la suite). */
export function videoCues(script: Pick<CourseVideoScript, 'scenes'>, audio: Record<string, SceneAudioState>): SubtitleCue[] {
  const scenes = script.scenes.map((s) => ({ id: s.id, audioSeconds: audio[s.id]?.seconds ?? 0 }))
  const { entries } = sceneTimeline(scenes)
  return buildCues(script.scenes.map((s, i) => ({ offsetSeconds: entries[i]!.startSeconds, words: audio[s.id]?.words ?? [] })))
}

/** Résumé livré avec la vidéo : synthèse, avertissement, quiz de révision. */
export function summaryText(script: CourseVideoScript): string {
  const parts = [script.title, '', script.summary]
  if (script.disclaimer) parts.push('', `⚠ ${script.disclaimer}`)
  if (script.quiz?.length) {
    parts.push('', 'Quiz de révision')
    script.quiz.forEach((q, i) => {
      parts.push('', `${i + 1}. ${q.question}`)
      q.choices.forEach((c, j) => parts.push(`   ${String.fromCharCode(65 + j)}. ${c}`))
      parts.push(`   Réponse : ${String.fromCharCode(65 + q.correctIndex)} — ${q.explanation}`)
    })
  }
  parts.push('', 'Créé avec Cognix. Contenu généré par IA à partir du cours : vérifie-le avec ton professeur.')
  return parts.join('\n')
}

export function buildRenderProps(input: {
  script: CourseVideoScript
  format: string
  audio: Record<string, SceneAudioState>
  audioUrls: Record<string, string | null>
  sourceTitle: string
  showSubtitles: boolean
}): CourseExplainerProps {
  const { script, audio } = input
  return {
    title: script.title,
    subtitle: input.sourceTitle === script.title ? 'Cognix' : input.sourceTitle,
    style: script.style,
    format: input.format,
    language: script.language,
    disclaimer: script.disclaimer ?? null,
    scenes: script.scenes.map((s) => ({
      id: s.id,
      title: s.title,
      visualType: s.visualType,
      visualData: s.visualData,
      animation: s.animation,
      audioUrl: input.audioUrls[s.id] ?? null,
      audioSeconds: audio[s.id]?.seconds ?? s.durationSeconds,
      words: audio[s.id]?.words ?? [],
    })),
    cues: input.showSubtitles ? videoCues(script, audio) : [],
    showSubtitles: input.showSubtitles,
  }
}
