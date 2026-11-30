import { MediaError } from './errors'
import { buildDialogueTtsBody, decodeTtsAudio, type DialogueLine, type Pcm } from './dialogue-audio'

/**
 * Synthèse vocale à deux voix par Gemini (podcasts du Studio), côté serveur
 * uniquement. Une requête = un morceau de discussion ; chaque réplique porte
 * son locuteur (speechMetadata.speaker), exigé par les modèles TTS récents.
 */

const API = 'https://generativelanguage.googleapis.com/v1beta/models'
const TIMEOUT_MS = 150_000

export function ttsModel(): string {
  return process.env['GEMINI_TTS_MODEL'] || 'gemini-3.8-flash-tts'
}

/** Erreur HTTP Gemini → erreur du Studio. */
export function ttsErrorFromResponse(status: number, body: string): MediaError {
  const detail = `gemini-tts ${status}: ${body.slice(0, 300)}`
  if (status === 401 || status === 403) return new MediaError('SPEECH_NOT_CONFIGURED', detail)
  return new MediaError('SPEECH_FAILED', detail)
}

/**
 * Lecture d'une réponse 429 de Google : limite par jour (inutile d'attendre)
 * ou par minute, avec le délai conseillé (`retryDelay`, ex. « 37s »).
 */
export function parseRateLimit(body: string): { daily: boolean; retryAfterSeconds: number | null } {
  const daily = /PerDay|per day/i.test(body)
  const m = /"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/.exec(body) ?? /retry in (\d+(?:\.\d+)?)s/i.exec(body)
  return { daily, retryAfterSeconds: m ? Math.ceil(Number(m[1])) : null }
}

/** Attente maximale acceptée avant de réessayer après une limite par minute. */
const MAX_RATE_WAIT_SECONDS = 65
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export async function synthesizeDialogue(
  lines: DialogueLine[],
  voices: { A: string; B: string },
  fetchImpl: typeof fetch = fetch,
  wait: (ms: number) => Promise<unknown> = sleep,
): Promise<Pcm & { audioTokens: number | null }> {
  const key = process.env['GEMINI_API_KEY']
  if (!key) throw new MediaError('SPEECH_NOT_CONFIGURED', 'GEMINI_API_KEY absente')
  let res: Response | null = null
  // Limite par minute (offre gratuite surtout) : on attend le délai indiqué
  // par Google puis on réessaie, deux fois au plus. Limite par jour : échec net.
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      res = await fetchImpl(`${API}/${encodeURIComponent(ttsModel())}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify(buildDialogueTtsBody(lines, voices)),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
    } catch (err) {
      throw new MediaError('SPEECH_FAILED', `réseau: ${err instanceof Error ? err.message : String(err)}`)
    }
    if (res.status !== 429) break
    const body = await res.text().catch(() => '')
    const limit = parseRateLimit(body)
    if (limit.daily) throw new MediaError('SPEECH_QUOTA_DAY', `gemini-tts 429 (jour): ${body.slice(0, 200)}`)
    if (attempt === 2) throw ttsErrorFromResponse(429, body)
    await wait(Math.min(MAX_RATE_WAIT_SECONDS, (limit.retryAfterSeconds ?? 30) + 1) * 1000)
  }
  if (!res) throw new MediaError('SPEECH_FAILED', 'aucune réponse')
  if (!res.ok) throw ttsErrorFromResponse(res.status, await res.text().catch(() => ''))
  const json = await res.json().catch(() => null) as {
    candidates?: { content?: { parts?: { inlineData?: { data?: string; mimeType?: string } }[] } }[]
    usageMetadata?: { candidatesTokenCount?: number }
  } | null
  const part = json?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)
  if (!part?.inlineData?.data) throw new MediaError('SPEECH_FAILED', 'réponse sans audio')
  const pcm = decodeTtsAudio(new Uint8Array(Buffer.from(part.inlineData.data, 'base64')), part.inlineData.mimeType)
  if (pcm.samples.length < pcm.sampleRate / 2) throw new MediaError('SPEECH_FAILED', 'audio trop court')
  return { ...pcm, audioTokens: json?.usageMetadata?.candidatesTokenCount ?? null }
}
