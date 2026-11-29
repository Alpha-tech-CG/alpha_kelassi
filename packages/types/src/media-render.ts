/**
 * Studio Cognix — contrat entre le serveur (voix, podcast, sous-titres) et la
 * composition Remotion « CourseExplainer » (apps/video).
 *
 * Fichier autonome (aucun import), testable tel quel par `node --test` :
 * minutage des scènes, mots horodatés d'ElevenLabs, sous-titres VTT/SRT,
 * durée et assemblage des MP3.
 */

/* ── Composition ──────────────────────────────────────────────────────────── */

export const MEDIA_RENDER_FPS = 30
export const MEDIA_COMPOSITION_ID = 'CourseExplainer'
/** Respiration après chaque scène (s), pour que l'image ne coupe pas la voix. */
export const SCENE_TAIL_SECONDS = 0.5
/** Carton de titre au début de la vidéo (s), sans voix. */
export const INTRO_SECONDS = 2.5
/** Carton de fin (s). */
export const OUTRO_SECONDS = 3

/** Mot prononcé, en secondes depuis le début de SA scène. */
export interface WordTiming {
  text: string
  start: number
  end: number
}

export interface RenderScene {
  id: string
  title: string
  visualType: string
  visualData: Record<string, unknown>
  animation: string
  /** Lien (signé, temporaire) vers la narration MP3 de la scène. */
  audioUrl: string | null
  /** Durée réelle de la narration, en secondes. */
  audioSeconds: number
  /** Mots horodatés (pour faire apparaître les éléments au rythme de la voix). */
  words: WordTiming[]
}

/** Sous-titre, en secondes depuis le début de la vidéo. */
export interface SubtitleCue {
  start: number
  end: number
  text: string
}

export interface CourseExplainerProps {
  title: string
  subtitle: string
  style: string
  format: string
  language: string
  disclaimer: string | null
  scenes: RenderScene[]
  cues: SubtitleCue[]
  showSubtitles: boolean
  [key: string]: unknown
}

export const RENDER_DIMENSIONS: Record<string, { width: number; height: number }> = {
  '16:9': { width: 1920, height: 1080 },
  '9:16': { width: 1080, height: 1920 },
  '1:1': { width: 1080, height: 1080 },
}

export function sceneSeconds(audioSeconds: number): number {
  return Math.max(2, audioSeconds) + SCENE_TAIL_SECONDS
}

export interface TimelineEntry {
  id: string
  /** Début, en secondes depuis le début de la vidéo. */
  startSeconds: number
  durationSeconds: number
  from: number
  durationInFrames: number
}

/**
 * Place les scènes à la suite, après le carton de titre. Les débuts sont
 * calculés en images entières pour que voix, image et sous-titres tombent
 * exactement au même instant.
 */
export function sceneTimeline(scenes: Pick<RenderScene, 'id' | 'audioSeconds'>[], fps = MEDIA_RENDER_FPS): { entries: TimelineEntry[]; totalFrames: number } {
  let frame = Math.round(INTRO_SECONDS * fps)
  const entries = scenes.map((s) => {
    const durationInFrames = Math.ceil(sceneSeconds(s.audioSeconds) * fps)
    const entry = { id: s.id, from: frame, durationInFrames, startSeconds: frame / fps, durationSeconds: durationInFrames / fps }
    frame += durationInFrames
    return entry
  })
  return { entries, totalFrames: frame + Math.round(OUTRO_SECONDS * fps) }
}

/* ── Horodatage ElevenLabs ────────────────────────────────────────────────── */

export interface CharacterAlignment {
  characters: string[]
  character_start_times_seconds: number[]
  character_end_times_seconds: number[]
}

/** Regroupe les caractères horodatés en mots. */
export function wordsFromAlignment(alignment: CharacterAlignment | null | undefined): WordTiming[] {
  if (!alignment) return []
  const { characters: chars, character_start_times_seconds: starts, character_end_times_seconds: ends } = alignment
  const words: WordTiming[] = []
  let text = ''
  let start = 0
  let end = 0
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i] ?? ''
    if (/\s/.test(c)) {
      if (text) words.push({ text, start, end })
      text = ''
      continue
    }
    if (!text) start = starts[i] ?? end
    text += c
    end = ends[i] ?? start
  }
  if (text) words.push({ text, start, end })
  return words
}

/* ── Sous-titres ──────────────────────────────────────────────────────────── */

export interface CueOptions {
  /** Longueur maximale d'un sous-titre (2 lignes de ~21 caractères). */
  maxChars?: number
  /** Durée maximale d'un sous-titre, en secondes. */
  maxSeconds?: number
}

/**
 * Découpe les mots de chaque scène en sous-titres courts, coupés de
 * préférence après une ponctuation, décalés au début de la scène.
 */
export function buildCues(scenes: { offsetSeconds: number; words: WordTiming[] }[], opts: CueOptions = {}): SubtitleCue[] {
  const maxChars = opts.maxChars ?? 42
  const maxSeconds = opts.maxSeconds ?? 4.5
  const cues: SubtitleCue[] = []
  for (const scene of scenes) {
    let current: WordTiming[] = []
    const flush = () => {
      if (!current.length) return
      const first = current[0]!
      const last = current[current.length - 1]!
      cues.push({
        start: round3(scene.offsetSeconds + first.start),
        end: round3(scene.offsetSeconds + Math.max(last.end, first.start + 0.3)),
        text: current.map((w) => w.text).join(' '),
      })
      current = []
    }
    for (const w of scene.words) {
      const candidate = [...current, w]
      const length = candidate.map((x) => x.text).join(' ').length
      const span = w.end - (current[0]?.start ?? w.start)
      if (current.length && (length > maxChars || span > maxSeconds)) flush()
      current.push(w)
      if (/[.!?;:]$/.test(w.text) || (/,$/.test(w.text) && current.map((x) => x.text).join(' ').length > maxChars * 0.6)) flush()
    }
    flush()
  }
  // Pas de chevauchement : un sous-titre s'arrête quand le suivant commence.
  for (let i = 0; i < cues.length - 1; i++) {
    const next = cues[i + 1]!
    if (cues[i]!.end > next.start) cues[i]!.end = next.start
  }
  return cues
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000
}

function timestamp(seconds: number, sep: '.' | ','): string {
  const ms = Math.max(0, Math.round(seconds * 1000))
  const h = Math.floor(ms / 3_600_000)
  const m = Math.floor((ms % 3_600_000) / 60_000)
  const s = Math.floor((ms % 60_000) / 1000)
  const pad = (n: number, w = 2) => String(n).padStart(w, '0')
  return `${pad(h)}:${pad(m)}:${pad(s)}${sep}${pad(ms % 1000, 3)}`
}

export function toVtt(cues: SubtitleCue[]): string {
  const body = cues.map((c, i) => `${i + 1}\n${timestamp(c.start, '.')} --> ${timestamp(c.end, '.')}\n${c.text}`).join('\n\n')
  return `WEBVTT\n\n${body}\n`
}

export function toSrt(cues: SubtitleCue[]): string {
  return cues.map((c, i) => `${i + 1}\n${timestamp(c.start, ',')} --> ${timestamp(c.end, ',')}\n${c.text}`).join('\n\n') + '\n'
}

/** Sous-titre affiché à l'instant `seconds` (ou null). */
export function cueAt(cues: SubtitleCue[], seconds: number): SubtitleCue | null {
  for (const c of cues) if (seconds >= c.start && seconds < c.end) return c
  return null
}

/* ── MP3 ──────────────────────────────────────────────────────────────────── */

/** Débit du format demandé à ElevenLabs (mp3_44100_128, débit constant). */
export const NARRATION_MP3_KBPS = 128
export const NARRATION_OUTPUT_FORMAT = 'mp3_44100_128'

/** Taille de l'en-tête ID3v2 en tête d'un MP3 (0 s'il n'y en a pas). */
export function id3v2Size(bytes: Uint8Array): number {
  if (bytes.length < 10 || bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33) return 0
  const size = ((bytes[6]! & 0x7f) << 21) | ((bytes[7]! & 0x7f) << 14) | ((bytes[8]! & 0x7f) << 7) | (bytes[9]! & 0x7f)
  const footer = (bytes[5]! & 0x10) ? 10 : 0
  return Math.min(bytes.length, 10 + size + footer)
}

/** Durée d'un MP3 à débit constant, en secondes (l'en-tête ID3 exclu). */
export function mp3DurationSeconds(bytes: Uint8Array, kbps = NARRATION_MP3_KBPS): number {
  const audio = bytes.length - id3v2Size(bytes)
  return Math.max(0, (audio * 8) / (kbps * 1000))
}

/**
 * Met bout à bout des MP3 de même format (le podcast = la narration des
 * scènes à la suite). Les en-têtes ID3 des morceaux suivants sont retirés ;
 * les lecteurs lisent les trames MPEG en continu.
 */
export function concatMp3(chunks: Uint8Array[]): Uint8Array {
  const parts = chunks.map((c, i) => (i === 0 ? c : c.subarray(id3v2Size(c))))
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let offset = 0
  for (const p of parts) {
    out.set(p, offset)
    offset += p.length
  }
  return out
}
