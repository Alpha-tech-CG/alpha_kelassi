import { isPodcastScript, podcastTranscript, type PodcastScript } from '@alpha-kelassi/types'
import { supabaseAdmin } from '@/lib/admin-guard'
import type { MediaJobRow } from './job-view'
import { MediaError, logMedia } from './errors'
import { chunkDialogue, decodeTtsAudio, encodeMp3, encodeWav, joinPcm, parseDuoVoices, pcmSeconds, type Pcm } from './dialogue-audio'
import { synthesizeDialogue } from './gemini-tts'
import { MEDIA_BUCKET, assetPath, downloadFile, uploadFile } from './storage'
import { providerStateFor, type ProviderState } from './render-props'
import { completedPatch, recordAsset, saveProgress, type StepOutcome } from './pipeline'

/**
 * Audio d'un podcast à deux voix (Gemini TTS) :
 *   1. la discussion est découpée en morceaux d'environ 2 minutes ;
 *   2. chaque morceau est synthétisé puis gardé en WAV dans le stockage, et
 *      noté dans provider_state : une reprise ne refait jamais un morceau ;
 *   3. quand tout est là : assemblage, encodage MP3, transcription, résumé.
 * Progression : 35 → 88 pendant les voix, 90 → 100 pendant le montage.
 */

/** Temps de synthèse par appel avant de rendre la main (le verrou dure 180 s). */
const AUDIO_SLICE_MS = 110_000

export function podcastAudioProgress(done: number, total: number): number {
  if (total <= 0) return 35
  return Math.min(88, 35 + Math.round((53 * done) / total))
}

async function duoVoices(voiceId: string): Promise<{ A: string; B: string }> {
  const { data } = await supabaseAdmin.from('media_voices').select('provider_voice_id, is_active').eq('id', voiceId).maybeSingle()
  const voices = data?.is_active ? parseDuoVoices(data.provider_voice_id as string) : null
  if (!voices) throw new MediaError('VOICE_UNAVAILABLE', voiceId)
  return voices
}

export function podcastSummaryText(script: PodcastScript): string {
  const parts = [script.title, '', script.summary]
  if (script.disclaimer) parts.push('', `⚠ ${script.disclaimer}`)
  parts.push('', `Podcast animé par ${script.hosts.A} et ${script.hosts.B}.`)
  parts.push('', 'Créé avec Cognix. Contenu généré par IA à partir du cours : vérifie-le avec ton professeur.')
  return parts.join('\n')
}

export async function runPodcastAudioStep(job: MediaJobRow): Promise<StepOutcome> {
  if (!isPodcastScript(job.script)) throw new MediaError('INVALID_STATE', 'job sans script de podcast')
  const script = job.script
  const state: ProviderState = providerStateFor(job)
  const chunks = chunkDialogue(script)
  if (!chunks.length) throw new MediaError('LLM_INVALID_SCRIPT', 'discussion vide')
  const podcast = state.podcast && state.podcast.total === chunks.length ? state.podcast : { chunks: {}, total: chunks.length, audioTokens: 0 }
  state.podcast = podcast
  const file = (name: string) => assetPath(job.user_id, job.id, job.attempt, name)

  // 1-2. Synthèse des morceaux manquants.
  const started = Date.now()
  const pending = chunks.map((_, i) => i).filter((i) => !podcast.chunks[i])
  if (pending.length) {
    const voices = await duoVoices(job.voice_id)
    for (const i of pending) {
      if (Date.now() - started > AUDIO_SLICE_MS) break
      const pcm = await synthesizeDialogue(chunks[i]!, voices)
      const path = file(`podcast/part-${String(i).padStart(2, '0')}.wav`)
      await uploadFile(path, encodeWav(pcm), 'audio/wav')
      podcast.chunks[i] = { path, seconds: Math.round(pcmSeconds(pcm) * 10) / 10 }
      podcast.audioTokens += pcm.audioTokens ?? 0
      const done = Object.keys(podcast.chunks).length
      if (!(await saveProgress(job, state, podcastAudioProgress(done, chunks.length)))) return { patch: {} }
    }
    const done = Object.keys(podcast.chunks).length
    if (done < chunks.length) {
      return { patch: { provider_state: state as unknown as Record<string, unknown>, progress: podcastAudioProgress(done, chunks.length) } }
    }
    // Toutes les voix sont prêtes : le montage se fait au prochain passage (temps frais).
    return { patch: { provider_state: state as unknown as Record<string, unknown>, progress: 90, current_step: 'upload' } }
  }

  // 3. Montage : assemblage, MP3, textes.
  const parts: Pcm[] = []
  for (let i = 0; i < chunks.length; i++) parts.push(decodeTtsAudio(await downloadFile(podcast.chunks[i]!.path), 'audio/wav'))
  const all = joinPcm(parts)
  const mp3 = await encodeMp3(all)
  const seconds = Math.round(pcmSeconds(all))
  await recordAsset(job, {
    kind: 'podcast', storage_provider: 'supabase', storage_key: file('podcast.mp3'), mime_type: 'audio/mpeg',
    bytes: await uploadFile(file('podcast.mp3'), mp3, 'audio/mpeg'), duration_seconds: seconds,
  })
  await recordAsset(job, {
    kind: 'transcript', storage_provider: 'supabase', storage_key: file('transcription.txt'), mime_type: 'text/plain',
    bytes: await uploadFile(file('transcription.txt'), podcastTranscript(script), 'text/plain; charset=utf-8'),
  })
  await recordAsset(job, {
    kind: 'summary', storage_provider: 'supabase', storage_key: file('resume.txt'), mime_type: 'text/plain',
    bytes: await uploadFile(file('resume.txt'), podcastSummaryText(script), 'text/plain; charset=utf-8'),
  })
  // Les morceaux WAV ne servent plus (le MP3 et la transcription suffisent).
  await supabaseAdmin.storage.from(MEDIA_BUCKET).remove(Object.values(podcast.chunks).map((c) => c.path)).catch(() => null)
  logMedia('podcast_ready', { jobId: job.id, chunks: chunks.length, seconds, bytes: mp3.length, audioTokens: podcast.audioTokens })
  return { patch: completedPatch(state) }
}
