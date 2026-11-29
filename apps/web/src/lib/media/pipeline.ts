import {
  MEDIA_PROGRESS_FLOOR, concatMp3, isPodcastScript, mp3DurationSeconds, scriptTranscript, toSrt, toVtt, wordsFromAlignment,
  type CourseVideoScript,
} from '@alpha-kelassi/types'
import { supabaseAdmin } from '@/lib/admin-guard'
import type { MediaJobRow } from './job-view'
import { MediaError, logMedia } from './errors'
import { synthesizeSpeech } from './speech'
import {
  RENDER_URL_SECONDS, assetPath, downloadFile, downloadName, isS3Configured, s3StorageKey, signSupabasePath, uploadFile,
} from './storage'
import {
  audioProgress, buildRenderProps, providerStateFor, renderProgress, summaryText, videoCues, type ProviderState,
} from './render-props'
import { launchRender, pollRender } from './video'
import { runPodcastAudioStep } from './podcast-pipeline'

/**
 * Étapes payantes du pipeline, après validation du script :
 *
 *   generating_audio : narration de chaque scène (ElevenLabs), enregistrée au
 *     fur et à mesure (une reprise ne repaie jamais une scène déjà lue), puis
 *     podcast MP3, sous-titres, transcription et résumé ;
 *   rendering_video  : un rendu Remotion Lambda par format, suivi jusqu'au MP4.
 *
 * Chaque appel fait une partie du travail et rend la main : `advanceJob`
 * enchaîne tant qu'il a du temps, la lecture du statut ou le webhook Remotion
 * reprennent ensuite.
 */

const ASSETS = 'media_generation_assets'
/** Temps de narration traité par appel, avant de rendre la main. */
const AUDIO_SLICE_MS = 100_000
/** Pause entre deux interrogations de Remotion Lambda. */
const RENDER_POLL_MS = 5_000
/** Au-delà, un rendu est considéré comme perdu. */
const RENDER_TIMEOUT_MS = 30 * 60 * 1000

export function isSpeechConfigured(): boolean {
  return Boolean(process.env['ELEVENLABS_API_KEY']) && process.env['MEDIA_SPEECH_ENABLED'] === 'true'
}

export function isVideoConfigured(): boolean {
  return Boolean(process.env['REMOTION_FUNCTION_NAME'] && process.env['REMOTION_SERVE_URL'])
    && isS3Configured()
    && process.env['MEDIA_VIDEO_ENABLED'] === 'true'
}

/** Podcast à deux voix seul (le Studio ne propose plus « vidéo + podcast »). */
export function isPodcastJob(job: Pick<MediaJobRow, 'want_video' | 'want_podcast'>): boolean {
  return job.want_podcast && !job.want_video
}

/**
 * Ouverture des podcasts (Gemini) : MEDIA_PODCAST_ENABLED = « true » pour
 * tous les élèves, « admins » pour les comptes administrateurs seulement
 * (essais en production), sinon fermé.
 */
export function podcastAccess(): 'all' | 'admins' | 'none' {
  if (!process.env['GEMINI_API_KEY']) return 'none'
  const flag = process.env['MEDIA_PODCAST_ENABLED']
  return flag === 'true' ? 'all' : flag === 'admins' ? 'admins' : 'none'
}

/** Ce que la demande exige pour pouvoir être lancée. */
export function missingCapability(
  job: Pick<MediaJobRow, 'want_video' | 'want_podcast'>,
  opts: { isAdmin?: boolean } = {},
): 'SPEECH_NOT_CONFIGURED' | 'VIDEO_NOT_CONFIGURED' | 'PODCAST_NOT_CONFIGURED' | null {
  if (isPodcastJob(job)) {
    const access = podcastAccess()
    return access === 'all' || (access === 'admins' && opts.isAdmin) ? null : 'PODCAST_NOT_CONFIGURED'
  }
  if (!isSpeechConfigured()) return 'SPEECH_NOT_CONFIGURED'
  if (job.want_video && !isVideoConfigured()) return 'VIDEO_NOT_CONFIGURED'
  return null
}

export interface StepOutcome {
  /** Champs à écrire sur le job à la fin de l'étape (statut suivant compris). */
  patch: Partial<MediaJobRow>
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

function requireScript(job: MediaJobRow): CourseVideoScript {
  const script = job.script
  if (!script || isPodcastScript(script) || !script.scenes?.length) throw new MediaError('INVALID_STATE', 'job sans script vidéo')
  return script
}

/** Remplace les fichiers d'un type pour cette passe (une reprise ne crée pas de doublon). */
export async function recordAsset(job: MediaJobRow, row: {
  kind: string; storage_key: string; mime_type: string; bytes: number | null
  duration_seconds?: number | null; format?: string | null; scene_id?: string | null; storage_provider: 'supabase' | 's3'
}): Promise<void> {
  let del = supabaseAdmin.from(ASSETS).delete().eq('job_id', job.id).eq('attempt', job.attempt).eq('kind', row.kind)
  if (row.scene_id) del = del.eq('scene_id', row.scene_id)
  if (row.format) del = del.eq('format', row.format)
  await del
  const { error } = await supabaseAdmin.from(ASSETS).insert({
    job_id: job.id, user_id: job.user_id, attempt: job.attempt,
    format: null, scene_id: null, duration_seconds: null, ...row,
  })
  if (error) throw new MediaError('STORAGE_FAILED', `asset ${row.kind}: ${error.message}`)
}

async function providerVoiceId(voiceId: string): Promise<string> {
  const { data } = await supabaseAdmin.from('media_voices').select('provider_voice_id, is_active').eq('id', voiceId).maybeSingle()
  if (!data || !data.is_active) throw new MediaError('VOICE_UNAVAILABLE', voiceId)
  return data.provider_voice_id as string
}

/** Enregistre l'avancement sans changer de statut ; null si le job a changé (annulé…). */
export async function saveProgress(job: MediaJobRow, state: ProviderState, progress: number): Promise<boolean> {
  const { data } = await supabaseAdmin.from('media_generation_jobs')
    .update({ provider_state: state, progress, updated_at: new Date().toISOString() })
    .eq('id', job.id).eq('status', job.status).select('id').maybeSingle()
  return Boolean(data)
}

/* ── Voix, podcast, sous-titres ───────────────────────────────────────────── */

export async function runAudioStep(job: MediaJobRow): Promise<StepOutcome> {
  if (isPodcastScript(job.script)) return runPodcastAudioStep(job)
  const script = requireScript(job)
  const state = providerStateFor(job)
  const total = script.scenes.length
  const started = Date.now()

  const pending = script.scenes.filter((s) => !state.audio[s.id])
  if (pending.length) {
    const voice = await providerVoiceId(job.voice_id)
    for (const scene of pending) {
      if (Date.now() - started > AUDIO_SLICE_MS) break
      const i = script.scenes.indexOf(scene)
      const res = await synthesizeSpeech({
        providerVoiceId: voice,
        text: scene.narration,
        language: job.language,
        previousText: script.scenes[i - 1]?.narration,
        nextText: script.scenes[i + 1]?.narration,
      })
      const path = assetPath(job.user_id, job.id, job.attempt, `scenes/${scene.id}.mp3`)
      const bytes = await uploadFile(path, res.audio, 'audio/mpeg')
      const words = wordsFromAlignment(res.alignment)
      const seconds = Math.max(mp3DurationSeconds(res.audio), words[words.length - 1]?.end ?? 0)
      state.audio[scene.id] = { path, seconds: Math.round(seconds * 1000) / 1000, bytes, words }
      state.speechCharacters += res.characters
      await recordAsset(job, {
        kind: 'scene_audio', scene_id: scene.id, storage_provider: 'supabase', storage_key: path,
        mime_type: 'audio/mpeg', bytes, duration_seconds: seconds,
      })
      const done = Object.keys(state.audio).length
      // Chaque scène lue est enregistrée tout de suite : une reprise ne la repaie pas.
      if (!(await saveProgress(job, state, audioProgress(done, total)))) return { patch: {} }
    }
    if (script.scenes.some((s) => !state.audio[s.id])) {
      return { patch: { provider_state: state as unknown as Record<string, unknown>, progress: audioProgress(Object.keys(state.audio).length, total) } }
    }
  }

  await finalizeAudio(job, script, state)
  state.audioFinalized = true
  logMedia('audio_ready', { jobId: job.id, scenes: total, characters: state.speechCharacters })

  if (job.want_video) {
    return {
      patch: {
        provider_state: state as unknown as Record<string, unknown>,
        status: 'rendering_video', current_step: 'animation', progress: MEDIA_PROGRESS_FLOOR.rendering_video,
      },
    }
  }
  return { patch: completedPatch(state) }
}

export function completedPatch(state: ProviderState): Partial<MediaJobRow> {
  return {
    provider_state: state as unknown as Record<string, unknown>,
    status: 'completed', current_step: 'upload', progress: 100,
    completed_at: new Date().toISOString(), locked_until: null,
  }
}

/** Podcast, sous-titres, transcription et résumé, une fois toutes les scènes lues. */
async function finalizeAudio(job: MediaJobRow, script: CourseVideoScript, state: ProviderState): Promise<void> {
  const file = (name: string) => assetPath(job.user_id, job.id, job.attempt, name)

  if (job.want_podcast) {
    const chunks: Uint8Array[] = []
    for (const s of script.scenes) chunks.push(await downloadFile(state.audio[s.id]!.path))
    const podcast = concatMp3(chunks)
    const bytes = await uploadFile(file('podcast.mp3'), podcast, 'audio/mpeg')
    await recordAsset(job, {
      kind: 'podcast', storage_provider: 'supabase', storage_key: file('podcast.mp3'), mime_type: 'audio/mpeg',
      bytes, duration_seconds: script.scenes.reduce((n, s) => n + state.audio[s.id]!.seconds, 0),
    })
  }

  if (job.include_subtitles && job.want_video) {
    const cues = videoCues(script, state.audio)
    for (const [kind, name, body, mime] of [
      ['subtitles_vtt', 'sous-titres.vtt', toVtt(cues), 'text/vtt'],
      ['subtitles_srt', 'sous-titres.srt', toSrt(cues), 'application/x-subrip'],
    ] as const) {
      const bytes = await uploadFile(file(name), body, `${mime}; charset=utf-8`)
      await recordAsset(job, { kind, storage_provider: 'supabase', storage_key: file(name), mime_type: mime, bytes })
    }
  }

  const transcript = scriptTranscript(script)
  await recordAsset(job, {
    kind: 'transcript', storage_provider: 'supabase', storage_key: file('transcription.txt'),
    mime_type: 'text/plain', bytes: await uploadFile(file('transcription.txt'), transcript, 'text/plain; charset=utf-8'),
  })
  const summary = summaryText(script)
  await recordAsset(job, {
    kind: 'summary', storage_provider: 'supabase', storage_key: file('resume.txt'),
    mime_type: 'text/plain', bytes: await uploadFile(file('resume.txt'), summary, 'text/plain; charset=utf-8'),
  })
}

/* ── Rendu vidéo ──────────────────────────────────────────────────────────── */

export async function runRenderStep(job: MediaJobRow): Promise<StepOutcome> {
  const script = requireScript(job)
  const state = providerStateFor(job)
  const formats = job.formats.length ? job.formats : ['16:9']

  // 1. Lancement des rendus qui ne l'ont pas encore été.
  const toLaunch = formats.filter((f) => !state.renders[f])
  if (toLaunch.length) {
    const audioUrls: Record<string, string | null> = {}
    for (const s of script.scenes) {
      const a = state.audio[s.id]
      if (!a) throw new MediaError('SPEECH_FAILED', `narration manquante : ${s.id}`)
      audioUrls[s.id] = await signSupabasePath(a.path, RENDER_URL_SECONDS)
    }
    for (const format of toLaunch) {
      const props = buildRenderProps({
        script, format, audio: state.audio, audioUrls, sourceTitle: job.source_title, showSubtitles: job.include_subtitles,
      })
      const { renderId, bucketName } = await launchRender({
        jobId: job.id, format, props, downloadName: downloadName('video', format, script.title),
      })
      state.renders[format] = { renderId, bucketName, launchedAt: new Date().toISOString(), progress: 0 }
      logMedia('render_launched', { jobId: job.id, format, renderId })
      if (!(await saveProgress(job, state, renderProgress(Object.values(state.renders))))) return { patch: {} }
    }
    return { patch: { provider_state: state as unknown as Record<string, unknown>, current_step: 'render', progress: renderProgress(Object.values(state.renders)) } }
  }

  // 2. Suivi.
  for (const format of formats) {
    const r = state.renders[format]!
    if (r.done) continue
    const p = await pollRender(r.renderId, r.bucketName)
    if (p.fatal) throw new MediaError('RENDER_FAILED', `${format}: ${p.fatal}`)
    r.progress = p.progress
    if (p.done && p.outKey) {
      r.done = true
      r.outBucket = p.outBucket ?? r.bucketName
      r.outKey = p.outKey
      r.bytes = p.bytes
    } else if (Date.now() - new Date(r.launchedAt).getTime() > RENDER_TIMEOUT_MS) {
      throw new MediaError('RENDER_FAILED', `${format}: délai dépassé`)
    }
  }

  const renders = formats.map((f) => state.renders[f]!)
  if (renders.every((r) => r.done)) {
    const seconds = script.scenes.reduce((n, s) => n + (state.audio[s.id]?.seconds ?? 0), 0)
    for (const format of formats) {
      const r = state.renders[format]!
      await recordAsset(job, {
        kind: 'video', format, storage_provider: 's3', storage_key: s3StorageKey(r.outBucket!, r.outKey!),
        mime_type: 'video/mp4', bytes: r.bytes ?? null, duration_seconds: seconds,
      })
    }
    logMedia('render_done', { jobId: job.id, formats })
    return { patch: completedPatch(state) }
  }

  // Rendu en cours : petite pause avant la prochaine interrogation.
  await sleep(RENDER_POLL_MS)
  return { patch: { provider_state: state as unknown as Record<string, unknown>, current_step: 'render', progress: renderProgress(renders) } }
}
