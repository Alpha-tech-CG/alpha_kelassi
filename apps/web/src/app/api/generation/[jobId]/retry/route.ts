import { NextResponse, after } from 'next/server'
import { MEDIA_PROGRESS_FLOOR, isMediaJobActive } from '@alpha-kelassi/types'
import { authenticate } from '@/lib/supabase/api'
import { rateLimit, tooMany } from '@/lib/rate-limit'
import { RetrySchema, firstIssue } from '@/lib/media/requests'
import { advanceJob, loadUserJob, updateJob } from '@/lib/media/jobs'
import { isStudioEnabled } from '@/lib/media/credits'
import { toJobView } from '@/lib/media/job-view'
import { MediaError, logMedia, mediaErrorBody, toMediaError } from '@/lib/media/errors'

export const maxDuration = 300

/**
 * POST /api/generation/:jobId/retry — relance une génération.
 *
 * Corps : { from: 'script' | 'media' }
 *  - `script` : Cognix IA réécrit le script (gratuit, limité à 10 par heure).
 *    Possible quand le script attend validation, après un échec ou une fois
 *    la vidéo terminée (« Régénérer »). L'élève relira le nouveau script.
 *  - `media`  : relance la voix et le rendu avec le script actuel. Ça passe
 *    par une nouvelle validation (POST …/script avec approve: true), qui
 *    réserve les crédits de cette nouvelle passe : ici on remet seulement le
 *    job en attente de validation.
 */
export async function POST(req: Request, { params }: { params: Promise<{ jobId: string }> }) {
  const { user } = await authenticate(req)
  if (!user) return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Connecte-toi pour continuer.' } }, { status: 401 })
  const { jobId } = await params

  try {
    const parsed = RetrySchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json({ error: { code: 'INVALID_BODY', message: firstIssue(parsed.error) } }, { status: 400 })
    }
    if (!isStudioEnabled()) throw new MediaError('STUDIO_DISABLED')

    const job = await loadUserJob(jobId, user.id)
    if (isMediaJobActive(job.status)) throw new MediaError('JOB_BUSY')
    if (job.status === 'canceled') throw new MediaError('INVALID_STATE')

    if (parsed.data.from === 'script') {
      if (!(await rateLimit(`media:rescript:${user.id}`, 10, 3600))) return tooMany()
      const next = await updateJob(job.id, {
        status: 'scripting',
        current_step: 'script',
        progress: MEDIA_PROGRESS_FLOOR.scripting,
        step_attempts: 0,
        error_code: null,
        error_message: null,
        locked_until: null,
      }, [job.status])
      if (!next) throw new MediaError('JOB_BUSY')
      logMedia('job_retry', { jobId: job.id, from: 'script' })
      after(() => advanceJob(job.id))
      return NextResponse.json({ data: toJobView(next) })
    }

    // from === 'media'
    if (!job.script) throw new MediaError('INVALID_STATE', 'aucun script à relancer')
    if (job.status === 'awaiting_script_approval') return NextResponse.json({ data: toJobView(job) })
    const next = await updateJob(job.id, {
      status: 'awaiting_script_approval',
      current_step: 'script',
      progress: MEDIA_PROGRESS_FLOOR.awaiting_script_approval,
      error_code: null,
      error_message: null,
    }, [job.status])
    if (!next) throw new MediaError('JOB_BUSY')
    logMedia('job_retry', { jobId: job.id, from: 'media' })
    return NextResponse.json({ data: toJobView(next) })
  } catch (raw) {
    const err = toMediaError(raw)
    return NextResponse.json(mediaErrorBody(err), { status: err.status })
  }
}
