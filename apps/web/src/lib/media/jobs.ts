import { MEDIA_PROGRESS_FLOOR, isMediaJobActive, type MediaScript, type MediaStyle } from '@alpha-kelassi/types'
import { supabaseAdmin } from '@/lib/admin-guard'
import { getEntitlements } from '@/lib/subscription/server'
import type { MediaAssetRow, MediaJobRow } from './job-view'
import { generateCourseScript, generatePodcastScript } from './llm'
import { isPodcastJob, missingCapability, runAudioStep, runRenderStep } from './pipeline'
import { refundCredits, reserveCredits } from './credits'
import { completeFromLibrary, findLibraryEntry, publishToLibrary } from './library'
import { MediaError, logMedia, toMediaError } from './errors'

/**
 * Machine à états des générations. Pas de worker permanent (Vercel Hobby) :
 *
 *   - l'API lance `advanceJob` en arrière-plan (`after()`) à chaque création,
 *     validation ou relance ;
 *   - `advanceJob` prend un VERROU sur la ligne (locked_until), exécute
 *     l'étape du statut courant, enregistre le statut suivant et enchaîne tant
 *     qu'il lui reste du temps ;
 *   - si une exécution meurt en route, le verrou expire : la prochaine lecture
 *     du statut par l'élève (ou le cron quotidien) relance le job là où il
 *     s'était arrêté. L'élève peut donc fermer la page.
 */

const JOBS = 'media_generation_jobs'
const ASSETS = 'media_generation_assets'

/** Durée du verrou : plus longue que l'étape la plus longue (script ≈ 30-60 s). */
const LEASE_SECONDS = 180
/** Temps de travail maximal d'une invocation avant de rendre la main. */
const RUN_BUDGET_MS = 200_000
/** Nouvelles tentatives automatiques d'une étape en erreur « réessayable ». */
const MAX_STEP_ATTEMPTS = 2

export async function loadJob(jobId: string): Promise<MediaJobRow | null> {
  const { data } = await supabaseAdmin.from(JOBS).select('*').eq('id', jobId).maybeSingle()
  return (data as MediaJobRow | null) ?? null
}

/** Le job de cet élève, ou JOB_NOT_FOUND (aussi pour le job d'un autre élève). */
export async function loadUserJob(jobId: string, userId: string): Promise<MediaJobRow> {
  if (!/^[0-9a-f-]{36}$/i.test(jobId)) throw new MediaError('JOB_NOT_FOUND')
  const { data } = await supabaseAdmin.from(JOBS).select('*').eq('id', jobId).eq('user_id', userId).maybeSingle()
  if (!data) throw new MediaError('JOB_NOT_FOUND')
  return data as MediaJobRow
}

export async function loadAssets(jobId: string): Promise<MediaAssetRow[]> {
  const { data } = await supabaseAdmin.from(ASSETS)
    .select('id, kind, format, scene_id, attempt, storage_provider, storage_key, mime_type, bytes, duration_seconds')
    .eq('job_id', jobId).order('created_at')
  return (data ?? []) as MediaAssetRow[]
}

/** Mise à jour d'un job ; `expectStatus` évite d'écraser un changement concurrent (annulation…). */
export async function updateJob(jobId: string, patch: Partial<MediaJobRow>, expectStatus?: string[]): Promise<MediaJobRow | null> {
  let q = supabaseAdmin.from(JOBS).update({ ...patch, updated_at: new Date().toISOString() }).eq('id', jobId)
  if (expectStatus) q = q.in('status', expectStatus)
  const { data, error } = await q.select('*').maybeSingle()
  if (error) throw new MediaError('INTERNAL', error.message)
  return (data as MediaJobRow | null) ?? null
}

/** Prend le verrou d'un job actif. null si un autre traitement le tient déjà. */
async function claimJob(jobId: string): Promise<MediaJobRow | null> {
  const now = new Date()
  const until = new Date(now.getTime() + LEASE_SECONDS * 1000).toISOString()
  const { data, error } = await supabaseAdmin.from(JOBS)
    .update({ locked_until: until, updated_at: now.toISOString() })
    .eq('id', jobId)
    .in('status', ['queued', 'extracting', 'scripting', 'generating_audio', 'rendering_video'])
    .or(`locked_until.is.null,locked_until.lt."${now.toISOString()}"`)
    .select('*')
    .maybeSingle()
  if (error) {
    logMedia('claim_failed', { jobId, error: error.message })
    return null
  }
  return (data as MediaJobRow | null) ?? null
}

/** Exécute l'étape du statut courant et renvoie le job mis à jour. */
async function runStep(job: MediaJobRow): Promise<MediaJobRow | null> {
  switch (job.status) {
    case 'queued':
    case 'extracting': {
      // Un autre élève produit déjà exactement la même chose : on attend son
      // résultat (gratuit) au lieu de le payer une seconde fois.
      const follow = job.library_meta?.followJobId
      if (follow && job.cache_key) {
        const entry = await findLibraryEntry(job.cache_key)
        if (entry) return completeFromLibrary(job, entry)
        const leader = await loadJob(follow)
        if (leader && isMediaJobActive(leader.status)) {
          // Toujours en cours : on rend la main, la prochaine lecture du statut revient voir.
          await updateJob(job.id, { locked_until: null, progress: Math.max(job.progress, Math.min(90, leader.progress)) }, [job.status])
          return null
        }
        // Production abandonnée ou échouée : cette demande produit elle-même.
        logMedia('library_follow_fallback', { jobId: job.id, leader: follow, leaderStatus: leader?.status ?? null })
      }
      // Le texte est extrait à la création (droits de l'élève) : on passe au script.
      return updateJob(job.id, {
        status: 'scripting', current_step: 'script', progress: MEDIA_PROGRESS_FLOOR.scripting,
        ...(follow ? { library_meta: { ...job.library_meta, followJobId: undefined } } : {}),
      }, [job.status])
    }

    case 'scripting': {
      const script: MediaScript = isPodcastJob(job)
        ? await generatePodcastScript({
          sourceTitle: job.source_title,
          sourceText: job.source_text,
          durationMinutes: job.duration_minutes,
          language: job.language,
          hosts: await duoHosts(job.voice_id),
        })
        : await generateCourseScript({
          sourceTitle: job.source_title,
          sourceText: job.source_text,
          durationMinutes: job.duration_minutes,
          style: job.style as MediaStyle,
          language: job.language,
          includeQuiz: job.include_quiz,
        })
      logMedia('script_ready', { jobId: job.id, kind: isPodcastJob(job) ? 'podcast' : 'video' })
      // Le script est enregistré d'abord : s'il manque des crédits, il n'est pas perdu.
      const saved = await updateJob(job.id, {
        script,
        script_version: job.script_version + 1,
        script_edited: false,
        progress: MEDIA_PROGRESS_FLOOR.awaiting_script_approval,
        error_code: null,
        error_message: null,
      }, ['scripting'])
      if (!saved) return null
      // Plus de relecture par l'élève : on enchaîne sur la voix (et le rendu).
      // Une génération déjà lancée une fois (« Régénérer ») ouvre une nouvelle passe, payée à part.
      return startPaidSteps(saved, { newAttempt: Boolean(job.script_approved_at) })
    }

    case 'generating_audio': {
      const { patch } = await runAudioStep(job)
      return updateJob(job.id, { ...patch, step_attempts: 0 }, ['generating_audio'])
    }

    case 'rendering_video': {
      const { patch } = await runRenderStep(job)
      return updateJob(job.id, { ...patch, step_attempts: 0 }, ['rendering_video'])
    }

    default:
      return null
  }
}

/** Prénoms des animateurs d'un duo (media_voices.host_names) : [A, B]. */
async function duoHosts(voiceId: string): Promise<{ A: string; B: string }> {
  const { data } = await supabaseAdmin.from('media_voices').select('host_names').eq('id', voiceId).maybeSingle()
  const names = (data?.host_names as string[] | null) ?? []
  return { A: names[0] || 'Sam', B: names[1] || 'Léa' }
}

/**
 * Lance les étapes payantes d'un job dont le script est prêt : vérifie que
 * la voix (et le rendu) sont ouverts, réserve les crédits de la passe, puis
 * passe à la génération de la voix. Erreur QUOTA_EXCEEDED / *_NOT_CONFIGURED
 * sinon (le job échoue, rien n'est débité).
 */
export async function startPaidSteps(job: MediaJobRow, opts: { newAttempt?: boolean } = {}): Promise<MediaJobRow | null> {
  const attempt = opts.newAttempt ? job.attempt + 1 : job.attempt
  if (job.origin === 'library') {
    // Production pour la bibliothèque : aucun élève n'est débité.
    const missingForLibrary = missingCapability(job, { isAdmin: true })
    if (missingForLibrary) throw new MediaError(missingForLibrary)
    return updateJob(job.id, {
      status: 'generating_audio', current_step: 'audio', progress: MEDIA_PROGRESS_FLOOR.generating_audio,
      script_approved_at: new Date().toISOString(), attempt, credits_status: 'none',
      step_attempts: 0, error_code: null, error_message: null, completed_at: null,
    }, [job.status])
  }
  const ent = await getEntitlements(job.user_id)
  const missing = missingCapability(job, { isAdmin: ent.isAdmin })
  if (missing) throw new MediaError(missing)
  const cost = job.credits_cost ?? 1
  const reservation = await reserveCredits(ent, job.id, attempt, cost)
  if (!reservation.allowed) throw new MediaError('QUOTA_EXCEEDED', `${reservation.used}/${reservation.limit}`)
  const started = await updateJob(job.id, {
    status: 'generating_audio',
    current_step: 'audio',
    progress: MEDIA_PROGRESS_FLOOR.generating_audio,
    script_approved_at: new Date().toISOString(),
    attempt,
    credits_status: 'reserved',
    credit_request_key: reservation.requestKey,
    step_attempts: 0,
    error_code: null,
    error_message: null,
    completed_at: null,
  }, [job.status])
  if (!started) {
    if (!reservation.duplicate) await refundCredits(job.user_id, reservation.requestKey, cost)
    throw new MediaError('JOB_BUSY')
  }
  logMedia('generation_started', { jobId: job.id, attempt, cost })
  return started
}

/**
 * Rend les crédits réservés d'un job. Si la base ne répond pas, le statut
 * reste « reserved » : le cron quotidien retentera le remboursement.
 */
async function releaseCredits(job: MediaJobRow): Promise<MediaJobRow['credits_status']> {
  if (job.credits_status !== 'reserved' || !job.credit_request_key) return job.credits_status
  const res = await refundCredits(job.user_id, job.credit_request_key, job.credits_cost ?? 1)
  return res === null ? 'reserved' : 'refunded'
}

/** Rembourse les jobs échoués ou annulés dont le remboursement n'a pas abouti. */
export async function retryPendingRefunds(limit = 50): Promise<number> {
  const { data } = await supabaseAdmin.from(JOBS).select('*')
    .in('status', ['failed', 'canceled']).eq('credits_status', 'reserved').limit(limit)
  let n = 0
  for (const job of (data ?? []) as MediaJobRow[]) {
    const status = await releaseCredits(job)
    if (status === 'refunded') {
      await updateJob(job.id, { credits_status: 'refunded' })
      n++
    }
  }
  return n
}

/** Échec définitif : crédits rendus, message clair pour l'élève. */
export async function failJob(job: MediaJobRow, err: MediaError): Promise<void> {
  const creditsStatus = await releaseCredits(job)
  await updateJob(job.id, {
    status: 'failed',
    error_code: err.code,
    error_message: err.userMessage,
    credits_status: creditsStatus,
    locked_until: null,
  }, [job.status])
  logMedia('job_failed', { jobId: job.id, status: job.status, code: err.code, detail: err.detail })
}

/**
 * Fait avancer un job aussi loin que possible. Sans effet si le job est
 * verrouillé par une autre exécution, terminé, ou en attente de l'élève.
 */
export async function advanceJob(jobId: string): Promise<void> {
  const started = Date.now()
  let job = await claimJob(jobId)
  while (job && isMediaJobActive(job.status)) {
    try {
      const next = await runStep(job)
      if (!next) return
      job = next
      // Production terminée : rangée dans la bibliothèque pour les prochains élèves.
      if (job.status === 'completed' && job.cache_key && !job.library_id) {
        await publishToLibrary(job).catch((err) => logMedia('library_publish_failed', { jobId: job?.id, error: err instanceof Error ? err.message : String(err) }))
      }
    } catch (raw) {
      const err = toMediaError(raw)
      if (err.retryable && job.step_attempts + 1 < MAX_STEP_ATTEMPTS) {
        // Nouvelle tentative au prochain passage (lecture du statut ou cron).
        await updateJob(job.id, { step_attempts: job.step_attempts + 1, locked_until: null }, [job.status])
        logMedia('step_retry_scheduled', { jobId, status: job.status, code: err.code, detail: err.detail })
      } else {
        await failJob(job, err)
      }
      return
    }
    if (!isMediaJobActive(job.status)) break
    if (Date.now() - started > RUN_BUDGET_MS) {
      // Plus de temps : on libère le verrou, le prochain passage reprendra.
      await updateJob(job.id, { locked_until: null }, [job.status])
      return
    }
    // On prolonge le verrou pour l'étape suivante.
    job = await updateJob(job.id, { locked_until: new Date(Date.now() + LEASE_SECONDS * 1000).toISOString() }, [job.status])
  }
  if (job && job.locked_until) await updateJob(job.id, { locked_until: null })
}

/** Annulation demandée par l'élève : crédits rendus s'ils étaient réservés. */
export async function cancelJob(job: MediaJobRow): Promise<MediaJobRow | null> {
  const creditsStatus = await releaseCredits(job)
  return updateJob(job.id, {
    status: 'canceled',
    canceled_at: new Date().toISOString(),
    credits_status: creditsStatus,
    locked_until: null,
  }, [job.status])
}
