import { supabaseAdmin } from '@/lib/admin-guard'
import { MediaError, logMedia } from './errors'

/**
 * Stockage des fichiers générés.
 *
 *  - Supabase Storage (compartiment PRIVÉ `media-generations`) : narration des
 *    scènes, podcast, sous-titres, transcription, résumé. Rien à créer à la
 *    main : le compartiment est créé au premier envoi.
 *  - S3 (compartiment de Remotion Lambda) : les MP4, qui y sont écrits
 *    directement par le rendu (trop lourds pour la limite de 50 Mo de Supabase).
 *
 * L'élève ne voit jamais d'URL permanente : uniquement des liens signés de
 * quelques heures. Le serveur reste le seul à écrire (clé service).
 */

export const MEDIA_BUCKET = 'media-generations'
/** Durée des liens montrés à l'élève. */
export const PLAYBACK_URL_SECONDS = 3 * 3600
/** Durée des liens transmis à Remotion Lambda (le rendu peut attendre son tour). */
export const RENDER_URL_SECONDS = 6 * 3600

export type StorageProvider = 'supabase' | 's3'

let bucketReady: Promise<void> | null = null

function ensureBucket(): Promise<void> {
  bucketReady ??= (async () => {
    const { data } = await supabaseAdmin.storage.getBucket(MEDIA_BUCKET)
    if (data) return
    const { error } = await supabaseAdmin.storage.createBucket(MEDIA_BUCKET, { public: false, fileSizeLimit: '50MB' })
    if (error && !/already exists/i.test(error.message)) throw new MediaError('STORAGE_FAILED', `bucket: ${error.message}`)
    logMedia('bucket_created', { bucket: MEDIA_BUCKET })
  })().catch((err) => {
    bucketReady = null
    throw err
  })
  return bucketReady
}

/** Chemin d'un fichier : <élève>/<job>/<passe>/<nom>. */
export function assetPath(userId: string, jobId: string, attempt: number, name: string): string {
  return `${userId}/${jobId}/${attempt}/${name}`
}

export async function uploadFile(path: string, body: Uint8Array | string, contentType: string): Promise<number> {
  await ensureBucket()
  const bytes = typeof body === 'string' ? new TextEncoder().encode(body) : body
  const { error } = await supabaseAdmin.storage.from(MEDIA_BUCKET).upload(path, bytes, { contentType, upsert: true })
  if (error) throw new MediaError('STORAGE_FAILED', `upload ${path}: ${error.message}`)
  return bytes.length
}

export async function downloadFile(path: string): Promise<Uint8Array> {
  const { data, error } = await supabaseAdmin.storage.from(MEDIA_BUCKET).download(path)
  if (error || !data) throw new MediaError('STORAGE_FAILED', `download ${path}: ${error?.message ?? 'vide'}`)
  return new Uint8Array(await data.arrayBuffer())
}

export async function signSupabasePath(path: string, seconds: number, download?: string): Promise<string> {
  const { data, error } = await supabaseAdmin.storage.from(MEDIA_BUCKET)
    .createSignedUrl(path, seconds, download ? { download } : undefined)
  if (error || !data) throw new MediaError('STORAGE_FAILED', `sign ${path}: ${error?.message ?? 'vide'}`)
  return data.signedUrl
}

export { downloadName, parseS3StorageKey, s3StorageKey } from './asset-names'
import { downloadName, parseS3StorageKey } from './asset-names'

export function isS3Configured(): boolean {
  return Boolean(process.env['MEDIA_AWS_REGION'] && process.env['REMOTION_AWS_ACCESS_KEY_ID'] && process.env['REMOTION_AWS_SECRET_ACCESS_KEY'])
}

/** Conservé pour la compatibilité du lot 1. */
export const isStorageConfigured = isS3Configured

/**
 * Lien de lecture/téléchargement temporaire d'un fichier, ou null s'il ne
 * peut pas être signé (le reste de la réponse reste utilisable).
 */
export async function signAssetUrl(
  asset: { storage_key: string; storage_provider?: string | null; kind?: string; format?: string | null },
  opts: { title?: string; seconds?: number } = {},
): Promise<string | null> {
  try {
    const seconds = opts.seconds ?? PLAYBACK_URL_SECONDS
    if ((asset.storage_provider ?? 's3') === 'supabase') {
      const download = opts.title && asset.kind ? downloadName(asset.kind, asset.format ?? null, opts.title) : undefined
      return await signSupabasePath(asset.storage_key, seconds, download)
    }
    const s3 = parseS3StorageKey(asset.storage_key)
    if (!s3 || !isS3Configured()) return null
    const { presignUrl } = await import('@remotion/lambda-client')
    return await presignUrl({
      region: process.env['MEDIA_AWS_REGION'] as Parameters<typeof presignUrl>[0]['region'],
      bucketName: s3.bucket,
      objectKey: s3.key,
      expiresInSeconds: Math.min(seconds, 7 * 24 * 3600),
    })
  } catch (err) {
    logMedia('sign_failed', { key: asset.storage_key, error: err instanceof Error ? err.message : String(err) })
    return null
  }
}
