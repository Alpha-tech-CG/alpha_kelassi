/**
 * Outils du tuteur Cognix IA (route /api/ai/chat) : ouverture du flux Gemini
 * avec repli rapide d'un modèle à l'autre, et mode vocal.
 *
 * Les parties pures (délai, transcription) sont testées dans test/ai-chat-stream.test.ts.
 */

/** Rejette si `promise` ne s'est pas résolue après `ms` millisecondes. */
export function withTimeout<T>(promise: Promise<T>, ms: number, onTimeout?: () => void): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => { onTimeout?.(); reject(new Error(`TIMEOUT_${ms}ms`)) }, ms)
    promise.then(
      (v) => { clearTimeout(timer); resolve(v) },
      (e) => { clearTimeout(timer); reject(e) },
    )
  })
}

export interface FirstChunkStream<C> {
  model: string
  /** Premier morceau déjà reçu (null si le flux était vide). */
  first: C | null
  rest: AsyncIterator<C>
}

/**
 * Essaie chaque modèle dans l'ordre et garde le premier qui envoie un morceau
 * de réponse à temps. Un modèle saturé qui « accepte » la requête puis ne dit
 * rien pendant 40 s (constaté le 29/11) fait ainsi basculer sur le suivant au
 * lieu de laisser l'élève attendre. Le dernier modèle n'a pas de délai : mieux
 * vaut une réponse lente que pas de réponse.
 */
export async function openFirstResponsiveStream<C>(
  models: readonly string[],
  open: (model: string, signal: AbortSignal) => Promise<AsyncIterable<C>>,
  firstChunkTimeoutMs: number,
  log: (model: string, err: unknown) => void = () => {},
): Promise<FirstChunkStream<C>> {
  let lastErr: unknown = new Error('NO_MODEL')
  for (let i = 0; i < models.length; i++) {
    const model = models[i]!
    const controller = new AbortController()
    const isLast = i === models.length - 1
    try {
      const stream = await open(model, controller.signal)
      const rest = stream[Symbol.asyncIterator]()
      const next = rest.next()
      const step = isLast ? await next : await withTimeout(next, firstChunkTimeoutMs, () => controller.abort())
      return { model, first: step.done ? null : step.value, rest }
    } catch (err) {
      controller.abort()
      lastErr = err
      log(model, err)
    }
  }
  throw lastErr
}

/**
 * Mode vocal : Gemini commence sa réponse par « Q: <transcription> » sur la
 * première ligne. Ce découpeur reçoit le texte au fil de l'eau et sépare la
 * transcription (pour l'historique et l'affichage) de la réponse à lire à voix haute.
 */
export class VoiceTranscriptSplitter {
  private head = ''
  private done = false
  transcript: string | null = null

  /** Renvoie la partie « réponse » de ce morceau (peut être vide). */
  push(chunk: string): string {
    if (this.done) return chunk
    this.head += chunk
    const nl = this.head.indexOf('\n')
    // On attend la fin de la première ligne (bornée, au cas où le modèle oublie le format).
    if (nl < 0 && this.head.length < 600) return ''
    return this.finish(nl)
  }

  /** Fin du flux : rend ce qui reste en tampon. */
  flush(): string {
    if (this.done) return ''
    return this.finish(this.head.indexOf('\n'))
  }

  private finish(nl: number): string {
    this.done = true
    const firstLine = nl >= 0 ? this.head.slice(0, nl) : this.head
    const m = /^\s*\**\s*Q\s*:\s*\**\s*(.*)$/i.exec(firstLine)
    if (!m) return this.head
    const t = m[1]!.replace(/\*+/g, '').trim()
    this.transcript = t && !/^\(?inaudible\)?$/i.test(t) ? t : null
    return nl >= 0 ? this.head.slice(nl + 1).replace(/^\s+/, '') : ''
  }
}

export const VOICE_PROMPT = `── MODE VOCAL ──
L'élève te parle à voix haute (enregistrement audio joint) et ta réponse sera LUE À VOIX HAUTE par son téléphone.
1. Première ligne, et seulement elle : « Q: » suivi de la transcription fidèle de ce que l'élève a dit, ponctuée. Puis un saut de ligne.
2. Ensuite ta réponse, à l'oral : phrases courtes et naturelles, 80 mots au maximum, comme un professeur qui parle à son élève.
3. Aucun Markdown, aucun LaTeX, aucune liste, aucun symbole mathématique : dis les formules en toutes lettres (« x au carré moins cinq x plus six égale zéro »).
4. Garde la méthode : explique un petit pas, puis termine par UNE question courte à laquelle l'élève peut répondre à voix haute.
5. Si l'audio est vide ou incompréhensible, écris « Q: (inaudible) » puis demande gentiment de répéter.`
