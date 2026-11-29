// Texte à lire à voix haute (mode vocal du tuteur) — fonctions pures, testées sous node.

/**
 * Découpe un flux de texte en phrases prêtes à être lues dès qu'elles sont
 * complètes, pour que Cognix commence à parler sans attendre la fin de la
 * réponse. Une phrase finit par . ! ? … suivi d'un espace, ou par un retour à
 * la ligne ; « 3.5 » ne coupe pas. `final` : fin du flux, on rend tout.
 */
export function takeSentences(buffer: string, final = false): { ready: string[]; rest: string } {
  const ready: string[] = []
  let rest = buffer
  const end = /[.!?…]+["»)]?\s+|\n+/g
  let m: RegExpExecArray | null
  let from = 0
  while ((m = end.exec(buffer))) {
    const piece = buffer.slice(from, m.index + m[0].length).trim()
    from = m.index + m[0].length
    if (piece) ready.push(piece)
  }
  rest = buffer.slice(from)
  // Très longue phrase sans ponctuation : on coupe à la dernière virgule pour ne pas rester muet.
  if (!final && rest.length > 240) {
    const cut = Math.max(rest.lastIndexOf(', ', 220), rest.lastIndexOf(' ', 220))
    if (cut > 60) { ready.push(rest.slice(0, cut + 1).trim()); rest = rest.slice(cut + 1) }
  }
  if (final && rest.trim()) { ready.push(rest.trim()); rest = '' }
  return { ready, rest }
}

/** Retire le balisage (Markdown, LaTeX résiduel, puces) qui serait lu tel quel par la synthèse vocale. */
export function speakable(text: string): string {
  return text
    .replace(/\$\$?([^$]*)\$\$?/g, '$1')
    .replace(/(\w)\s*\^\s*\{?2\}?(?!\d)/g, '$1 au carré')
    .replace(/(\w)\s*\^\s*\{?3\}?(?!\d)/g, '$1 au cube')
    .replace(/(\w)\s*\^\s*\{?([\w-]+)\}?/g, '$1 puissance $2')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[{}]/g, '')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*?([^*]+)\*\*?/g, '$1')
    .replace(/^\s*[-*•]\s+/gm, '')
    .replace(/[_`*#]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Détection de fin de parole à partir du niveau du micro (dBFS, relevé toutes
 * les ~100 ms). Le seuil s'adapte au bruit ambiant mesuré au début.
 */
export class SilenceDetector {
  private floor: number | null = null
  private samples = 0
  private lastLoud = 0
  heardSpeech = false
  private readonly silenceMs: number
  private readonly noSpeechMs: number

  constructor(silenceMs = 1400, noSpeechMs = 9000) {
    this.silenceMs = silenceMs
    this.noSpeechMs = noSpeechMs
  }

  /** Renvoie 'continue', 'done' (l'élève a fini sa phrase) ou 'nothing' (rien entendu). */
  push(levelDb: number | undefined, elapsedMs: number): 'continue' | 'done' | 'nothing' {
    if (levelDb === undefined || !Number.isFinite(levelDb)) {
      return !this.heardSpeech && elapsedMs > this.noSpeechMs ? 'nothing' : 'continue'
    }
    this.samples++
    // Bruit de fond : moyenne glissante des 5 premiers relevés, puis du minimum observé.
    this.floor = this.floor === null ? levelDb
      : this.samples <= 5 ? (this.floor * (this.samples - 1) + levelDb) / this.samples
      : Math.min(this.floor + 0.05, Math.max(this.floor - 1, Math.min(this.floor, levelDb)))
    const threshold = Math.max(-45, Math.min(-20, this.floor + 12))
    if (levelDb > threshold && this.samples > 2) {
      this.heardSpeech = true
      this.lastLoud = elapsedMs
    }
    if (this.heardSpeech && elapsedMs - this.lastLoud > this.silenceMs) return 'done'
    if (!this.heardSpeech && elapsedMs > this.noSpeechMs) return 'nothing'
    return 'continue'
  }
}
