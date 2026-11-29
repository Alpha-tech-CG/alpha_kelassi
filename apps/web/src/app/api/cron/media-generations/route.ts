import { NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { supabaseAdmin } from '@/lib/admin-guard'
import { advanceJob, failJob, retryPendingRefunds } from '@/lib/media/jobs'
import { isJobStalled, type MediaJobRow } from '@/lib/media/job-view'
import { MediaError, logMedia } from '@/lib/media/errors'

export const maxDuration = 300

function authorized(req: Request): boolean {
  const secret = process.env['CRON_SECRET']
  const header = req.headers.get('authorization') ?? ''
  if (!secret) return false
  const expected = Buffer.from(`Bearer ${secret}`)
  const received = Buffer.from(header)
  return expected.length === received.length && timingSafeEqual(expected, received)
}

/** Au-delà, un job actif est considéré comme perdu : il échoue et ses crédits sont rendus. */
const ABANDON_AFTER_MS = 6 * 3600 * 1000

/**
 * GET /api/cron/media-generations — passe quotidienne (vercel.json).
 *   1. Relance les jobs actifs arrêtés en route depuis moins de 6 h.
 *   2. Fait échouer (et rembourse) ceux qui sont bloqués depuis plus longtemps.
 *   3. Retente les remboursements qui n'avaient pas abouti.
 */
export async function GET(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { data } = await supabaseAdmin.from('media_generation_jobs').select('*')
    .in('status', ['queued', 'extracting', 'scripting', 'generating_audio', 'rendering_video'])
    .order('updated_at').limit(50)

  const now = Date.now()
  let resumed = 0
  let abandoned = 0
  for (const job of (data ?? []) as MediaJobRow[]) {
    if (!isJobStalled(job, now)) continue
    if (now - new Date(job.created_at).getTime() > ABANDON_AFTER_MS) {
      await failJob(job, new MediaError('INTERNAL', 'job abandonné (cron)'))
      abandoned++
    } else {
      await advanceJob(job.id)
      resumed++
    }
  }
  const refunds = await retryPendingRefunds()
  logMedia('cron_media', { resumed, abandoned, refunds })
  return NextResponse.json({ ok: true, resumed, abandoned, refunds })
}
