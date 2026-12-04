import { NextResponse, after } from 'next/server'
import { validateWebhookSignature } from '@remotion/lambda-client'
import { advanceJob } from '@/lib/media/jobs'
import { logMedia } from '@/lib/media/errors'

export const maxDuration = 300

/**
 * POST /api/webhooks/remotion — Remotion Lambda signale la fin d'un rendu
 * (succès, erreur ou délai dépassé). La signature HMAC-SHA512
 * (X-Remotion-Signature, secret REMOTION_WEBHOOK_SECRET) est vérifiée sur le
 * corps brut. On se contente de relancer le job : c'est lui qui interroge
 * Remotion et décide (un webhook rejoué ne peut donc rien casser).
 */
export async function POST(req: Request) {
  const secret = process.env['REMOTION_WEBHOOK_SECRET']
  if (!secret) return NextResponse.json({ error: 'Webhook non configuré' }, { status: 503 })

  const raw = await req.text()
  try {
    validateWebhookSignature({ secret, body: raw, signatureHeader: req.headers.get('X-Remotion-Signature') ?? '' })
  } catch {
    return NextResponse.json({ error: 'Signature invalide' }, { status: 401 })
  }

  let payload: { type?: string; renderId?: string; customData?: { jobId?: unknown } | null }
  try { payload = JSON.parse(raw) } catch { return NextResponse.json({ error: 'Corps invalide' }, { status: 400 }) }

  const jobId = payload.customData?.jobId
  if (typeof jobId !== 'string' || !/^[0-9a-f-]{36}$/i.test(jobId)) {
    return NextResponse.json({ error: 'jobId manquant' }, { status: 400 })
  }
  logMedia('render_webhook', { jobId, type: payload.type, renderId: payload.renderId })
  after(() => advanceJob(jobId))
  return NextResponse.json({ ok: true })
}
