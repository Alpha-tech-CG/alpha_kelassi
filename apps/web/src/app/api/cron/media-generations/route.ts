import { NextResponse, after } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { supabaseAdmin } from '@/lib/admin-guard'
import { advanceJob, failJob, retryPendingRefunds } from '@/lib/media/jobs'
import { isJobStalled, type MediaJobRow } from '@/lib/media/job-view'
import { fillSettings, libraryFillStatus, startMissingLibraryProductions } from '@/lib/media/library-fill'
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
/** Productions avancées en même temps dans une passe (limites de débit de Google). */
const CONCURRENCY = 3

async function runAll(ids: string[], concurrency = CONCURRENCY): Promise<void> {
  const queue = [...ids]
  await Promise.all(Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
    for (let id = queue.shift(); id; id = queue.shift()) {
      await advanceJob(id).catch((err) => logMedia('cron_advance_failed', { jobId: id, error: err instanceof Error ? err.message : String(err) }))
    }
  }))
}

/**
 * GET /api/cron/media-generations — passe du Studio (quotidienne via
 * vercel.json ; peut aussi être appelée plus souvent avec CRON_SECRET,
 * par exemple par scripts/media/library-fill.mjs pendant la préproduction).
 *   1. Relance les jobs actifs arrêtés en route depuis moins de 6 h.
 *   2. Fait échouer (et rembourse) ceux qui sont bloqués depuis plus longtemps.
 *   3. Retente les remboursements qui n'avaient pas abouti.
 *   4. Bibliothèque : lance les podcasts manquants, dans la limite du jour
 *      (MEDIA_LIBRARY_DAILY_LIMIT) et de `?batch=` (5 par défaut).
 * Les relances et les productions tournent après la réponse.
 */
export async function GET(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  const url = new URL(req.url)

  const { data } = await supabaseAdmin.from('media_generation_jobs').select('*')
    .in('status', ['queued', 'extracting', 'scripting', 'generating_audio', 'rendering_video'])
    .order('updated_at').limit(50)

  const now = Date.now()
  const toResume: string[] = []
  let abandoned = 0
  for (const job of (data ?? []) as MediaJobRow[]) {
    if (!isJobStalled(job, now)) continue
    if (now - new Date(job.created_at).getTime() > ABANDON_AFTER_MS) {
      await failJob(job, new MediaError('INTERNAL', 'job abandonné (cron)'))
      abandoned++
    } else {
      toResume.push(job.id)
    }
  }
  const refunds = await retryPendingRefunds()

  // Préproduction de la bibliothèque.
  let created: string[] = []
  let library: Record<string, unknown> = { enabled: false }
  const settings = fillSettings()
  if (settings.dailyLimit > 0 && settings.ownerId) {
    const { startedToday } = await libraryFillStatus()
    const left = Math.max(0, settings.dailyLimit - startedToday)
    const batch = Math.min(left, Math.max(0, Number(url.searchParams.get('batch') ?? 5)))
    const fill = await startMissingLibraryProductions(batch, 60_000)
    created = fill.created
    library = { enabled: true, startedToday: startedToday + created.length, dailyLimit: settings.dailyLimit, created: created.length, scannedChapters: fill.scannedChapters, done: fill.done }
  }

  after(() => runAll([...toResume, ...created]))
  logMedia('cron_media', { resumed: toResume.length, abandoned, refunds, library })
  return NextResponse.json({ ok: true, resumed: toResume.length, abandoned, refunds, library })
}
