import { NARRATION_OUTPUT_FORMAT, type CharacterAlignment } from '@alpha-kelassi/types'
import { MediaError } from './errors'

/**
 * Synthèse vocale ElevenLabs, côté serveur uniquement (la clé ne quitte
 * jamais le serveur).
 *
 * POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/with-timestamps
 * renvoie le MP3 (base64) et l'horodatage de chaque caractère : c'est lui qui
 * cale les sous-titres et l'apparition des éléments sur la voix.
 */

const API = 'https://api.elevenlabs.io/v1'
const TIMEOUT_MS = 90_000

export interface SpeechRequest {
  /** Identifiant de la voix chez ElevenLabs (media_voices.provider_voice_id). */
  providerVoiceId: string
  text: string
  language: string
  /** Texte des scènes voisines : ElevenLabs garde une intonation continue. */
  previousText?: string
  nextText?: string
}

export interface SpeechResult {
  audio: Uint8Array
  alignment: CharacterAlignment | null
  characters: number
}

export function speechModelId(): string {
  return process.env['ELEVENLABS_MODEL_ID'] || 'eleven_multilingual_v2'
}

/** Seuls les modèles v2.5 / v3 acceptent `language_code` (sinon erreur 400). */
export function modelAcceptsLanguageCode(modelId: string): boolean {
  return /(v2_5|flash|turbo|v3)/.test(modelId)
}

export function buildSpeechBody(req: SpeechRequest, modelId = speechModelId()): Record<string, unknown> {
  return {
    text: req.text,
    model_id: modelId,
    ...(modelAcceptsLanguageCode(modelId) ? { language_code: req.language } : {}),
    ...(req.previousText ? { previous_text: req.previousText.slice(-1000) } : {}),
    ...(req.nextText ? { next_text: req.nextText.slice(0, 1000) } : {}),
    voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.2, use_speaker_boost: true },
  }
}

/** Traduit une réponse d'erreur ElevenLabs en erreur du Studio. */
export function speechErrorFromResponse(status: number, body: string): MediaError {
  const detail = `elevenlabs ${status}: ${body.slice(0, 300)}`
  // Clé absente/invalide ou voix inconnue : relancer ne servira à rien.
  if (status === 401 && !/quota/i.test(body)) return new MediaError('SPEECH_NOT_CONFIGURED', detail)
  if (status === 404) return new MediaError('VOICE_UNAVAILABLE', detail)
  return new MediaError('SPEECH_FAILED', detail)
}

export function decodeSpeechResponse(json: unknown): Omit<SpeechResult, 'characters'> {
  const r = json as { audio_base64?: unknown; alignment?: CharacterAlignment | null; normalized_alignment?: CharacterAlignment | null }
  if (typeof r?.audio_base64 !== 'string' || !r.audio_base64) throw new MediaError('SPEECH_FAILED', 'réponse sans audio')
  const audio = new Uint8Array(Buffer.from(r.audio_base64, 'base64'))
  if (audio.length < 100) throw new MediaError('SPEECH_FAILED', 'audio vide')
  // `alignment` suit le texte tel qu'écrit (celui des sous-titres).
  return { audio, alignment: r.alignment ?? r.normalized_alignment ?? null }
}

export async function synthesizeSpeech(req: SpeechRequest, fetchImpl: typeof fetch = fetch): Promise<SpeechResult> {
  const key = process.env['ELEVENLABS_API_KEY']
  if (!key) throw new MediaError('SPEECH_NOT_CONFIGURED', 'ELEVENLABS_API_KEY absente')
  let res: Response
  try {
    res = await fetchImpl(`${API}/text-to-speech/${encodeURIComponent(req.providerVoiceId)}/with-timestamps?output_format=${NARRATION_OUTPUT_FORMAT}`, {
      method: 'POST',
      headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(buildSpeechBody(req)),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch (err) {
    throw new MediaError('SPEECH_FAILED', `réseau: ${err instanceof Error ? err.message : String(err)}`)
  }
  if (!res.ok) throw speechErrorFromResponse(res.status, await res.text().catch(() => ''))
  const decoded = decodeSpeechResponse(await res.json().catch(() => null))
  return { ...decoded, characters: req.text.length }
}
