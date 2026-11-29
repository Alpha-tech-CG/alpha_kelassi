import { NextResponse, after } from 'next/server'
import { MEDIA_PROGRESS_FLOOR, isMediaJobActive } from '@alpha-kelassi/types'
import { authenticate } from '@/lib/supabase/api'
import { rateLimit, tooMany } from '@/lib/rate-limit'
import { RetrySchema, firstIssue } from '@/lib/media/requests'
import { advanceJob, loadUserJob, startPaidSteps, updateJob } from '@/lib/media/jobs'
import { isStudioEnabled } from '@/lib/media/credits'
import { toJobView } from '@/lib/media/job-view'
import { MediaError, logMedia, mediaErrorBody, toMediaError } from '@/lib/media/errors'

export const maxDuration = 300

/**
 * POST /api/generation/:jobId/retry — relance une génération.
 *
 * Corps : { from: 'script' | 'media' }
 *  - `script` : tout refaire (« Régénérer ») : nouveau script, puis voix et
 *    rendu, sans relecture. Limité à 10 par heure ; la nouvelle passe est
 *    payée à part (crédits réservés quand le script est prêt).
 *  - `media`  : refaire la voix et le rendu avec le même script (« Relancer »
 *    après un échec). Réserve tout de suite les crédits de la nouvelle passe.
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
    const next = await startPaidSteps(job, { newAttempt: Boolean(job.script_approved_at) })
    if (!next) throw new MediaError('JOB_BUSY')
    logMedia('job_retry', { jobId: job.id, from: 'media' })
    after(() => advanceJob(job.id))
    return NextResponse.json({ data: toJobView(next) })
  } catch (raw) {
    const err = toMediaError(raw)
    return NextResponse.json(mediaErrorBody(err), { status: err.status })
  }
}
