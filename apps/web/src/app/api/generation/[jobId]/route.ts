import { NextResponse, after } from 'next/server'
import { authenticate } from '@/lib/supabase/api'
import { advanceJob, loadAssets, loadUserJob } from '@/lib/media/jobs'
import { isJobStalled, toJobView } from '@/lib/media/job-view'
import { signAssetUrl } from '@/lib/media/storage'
import { mediaErrorBody, toMediaError } from '@/lib/media/errors'

export const maxDuration = 300

/**
 * GET /api/generation/:jobId — état d'une génération.
 *
 * Réponse : { data: MediaJobView } avec status, progress, currentStep,
 * estimatedTimeRemaining, script, credits, error et assets (liens signés
 * temporaires). Si le traitement s'est arrêté en route (verrou expiré), la
 * lecture le relance en arrière-plan : c'est ce qui permet à l'élève de
 * fermer la page puis de revenir.
 */
export async function GET(req: Request, { params }: { params: Promise<{ jobId: string }> }) {
  const { user } = await authenticate(req)
  if (!user) return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Connecte-toi pour continuer.' } }, { status: 401 })
  const { jobId } = await params

  try {
    const job = await loadUserJob(jobId, user.id)
    if (isJobStalled(job)) after(() => advanceJob(job.id))

    const assets = await loadAssets(job.id)
    const signed = await Promise.all(assets.map(async (a) => ({ ...a, url: await signAssetUrl(a.storage_key) })))
    return NextResponse.json({ data: toJobView(job, signed) }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (raw) {
    const err = toMediaError(raw)
    return NextResponse.json(mediaErrorBody(err), { status: err.status })
  }
}
