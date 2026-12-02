import { MEDIA_COMPOSITION_ID, type CourseExplainerProps } from '@alpha-kelassi/types'
import { MediaError } from './errors'

/**
 * Rendu des MP4 sur Remotion Lambda (client léger @remotion/lambda-client,
 * sans SDK AWS embarqué). Les identifiants AWS sont lus par Remotion dans
 * REMOTION_AWS_ACCESS_KEY_ID / REMOTION_AWS_SECRET_ACCESS_KEY.
 */

type LambdaClient = typeof import('@remotion/lambda-client')
type Region = Parameters<LambdaClient['renderMediaOnLambda']>[0]['region']

function config() {
  const region = process.env['MEDIA_AWS_REGION'] as Region | undefined
  const functionName = process.env['REMOTION_FUNCTION_NAME']
  const serveUrl = process.env['REMOTION_SERVE_URL']
  if (!region || !functionName || !serveUrl) throw new MediaError('VIDEO_NOT_CONFIGURED', 'variables Remotion absentes')
  return { region, functionName, serveUrl }
}

/** Webhook de fin de rendu (facultatif) : fait avancer le job sans attendre l'élève. */
export function renderWebhook(jobId: string): { url: string; secret: string; customData: { jobId: string } } | null {
  const secret = process.env['REMOTION_WEBHOOK_SECRET']
  const site = process.env['NEXT_PUBLIC_SITE_URL']
  if (!secret || !site || !/^https:\/\//.test(site)) return null
  return { url: `${site.replace(/\/$/, '')}/api/webhooks/remotion`, secret, customData: { jobId } }
}

/** Erreur Remotion/AWS → erreur du Studio (détail gardé pour les journaux). */
function renderError(err: unknown, what: string): MediaError {
  if (err instanceof MediaError) return err
  const msg = err instanceof Error ? err.message : String(err)
  // Fonction ou site introuvable, droits IAM : rien ne sert de relancer.
  if (/AccessDenied|not authorized|ResourceNotFound|does not exist|InvalidClientTokenId|SignatureDoesNotMatch/i.test(msg)) {
    return new MediaError('VIDEO_NOT_CONFIGURED', `${what}: ${msg}`)
  }
  return new MediaError('RENDER_FAILED', `${what}: ${msg}`)
}

export async function launchRender(input: {
  jobId: string
  format: string
  props: CourseExplainerProps
  downloadName: string
}): Promise<{ renderId: string; bucketName: string }> {
  const { region, functionName, serveUrl } = config()
  try {
    const { renderMediaOnLambda } = await import('@remotion/lambda-client')
    const res = await renderMediaOnLambda({
      region,
      functionName,
      serveUrl,
      composition: MEDIA_COMPOSITION_ID,
      inputProps: input.props,
      codec: 'h264',
      imageFormat: 'jpeg',
      jpegQuality: 85,
      crf: 23,
      maxRetries: 2,
      privacy: 'private',
      // Le MP4 se lit dans le lecteur ; le lien de téléchargement propose ce nom.
      downloadBehavior: { type: 'download', fileName: input.downloadName },
      webhook: renderWebhook(input.jobId),
      metadata: { jobId: input.jobId, format: input.format },
      licenseKey: process.env['REMOTION_LICENSE_KEY'] || null,
    })
    return { renderId: res.renderId, bucketName: res.bucketName }
  } catch (err) {
    throw renderError(err, 'lancement du rendu')
  }
}

export interface RenderPoll {
  done: boolean
  progress: number
  outBucket: string | null
  outKey: string | null
  bytes: number | null
  fatal: string | null
}

export async function pollRender(renderId: string, bucketName: string): Promise<RenderPoll> {
  const { region, functionName } = config()
  try {
    const { getRenderProgress } = await import('@remotion/lambda-client')
    const p = await getRenderProgress({ renderId, bucketName, functionName, region })
    return {
      done: p.done,
      progress: p.overallProgress,
      outBucket: p.outBucket ?? bucketName,
      outKey: p.outKey,
      bytes: p.outputSizeInBytes ?? null,
      fatal: p.fatalErrorEncountered ? (p.errors[0]?.message ?? 'erreur inconnue') : null,
    }
  } catch (err) {
    throw renderError(err, 'suivi du rendu')
  }
}
