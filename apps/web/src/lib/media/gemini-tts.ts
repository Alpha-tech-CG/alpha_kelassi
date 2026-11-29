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

export async function synthesizeDialogue(
  lines: DialogueLine[],
  voices: { A: string; B: string },
  fetchImpl: typeof fetch = fetch,
): Promise<Pcm & { audioTokens: number | null }> {
  const key = process.env['GEMINI_API_KEY']
  if (!key) throw new MediaError('SPEECH_NOT_CONFIGURED', 'GEMINI_API_KEY absente')
  let res: Response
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
