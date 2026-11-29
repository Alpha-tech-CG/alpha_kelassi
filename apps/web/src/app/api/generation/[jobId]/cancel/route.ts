import { NextResponse } from 'next/server'
import { isMediaJobTerminal } from '@alpha-kelassi/types'
import { authenticate } from '@/lib/supabase/api'
import { cancelJob, loadUserJob } from '@/lib/media/jobs'
import { toJobView } from '@/lib/media/job-view'
import { MediaError, logMedia, mediaErrorBody, toMediaError } from '@/lib/media/errors'

/**
 * POST /api/generation/:jobId/cancel — annule une génération en cours.
 * Les crédits réservés sont rendus. Une vidéo déjà terminée ne s'annule pas.
 */
export async function POST(req: Request, { params }: { params: Promise<{ jobId: string }> }) {
  const { user } = await authenticate(req)
  if (!user) return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Connecte-toi pour continuer.' } }, { status: 401 })
  const { jobId } = await params

  try {
    const job = await loadUserJob(jobId, user.id)
    if (isMediaJobTerminal(job.status)) throw new MediaError('INVALID_STATE')
    const canceled = await cancelJob(job)
    if (!canceled) throw new MediaError('JOB_BUSY')
    logMedia('job_canceled', { jobId: job.id, from: job.status })
    return NextResponse.json({ data: toJobView(canceled) })
  } catch (raw) {
    const err = toMediaError(raw)
    return NextResponse.json(mediaErrorBody(err), { status: err.status })
  }
}
