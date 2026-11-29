import { NextResponse } from 'next/server'
import { authenticate } from '@/lib/supabase/api'
import { loadAssets, loadUserJob } from '@/lib/media/jobs'
import { downloadFile } from '@/lib/media/storage'
import { mediaErrorBody, toMediaError } from '@/lib/media/errors'

/**
 * GET /api/generation/:jobId/subtitles — sous-titres WebVTT de la vidéo.
 *
 * Servis depuis le site lui-même : le navigateur refuse une piste <track>
 * venue d'un autre domaine sans en-têtes CORS (le MP4, lui, reste sur S3).
 */
export async function GET(req: Request, { params }: { params: Promise<{ jobId: string }> }) {
  const { user } = await authenticate(req)
  if (!user) return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Connecte-toi pour continuer.' } }, { status: 401 })
  const { jobId } = await params
  try {
    const job = await loadUserJob(jobId, user.id)
    const vtt = (await loadAssets(job.id)).find((a) => a.kind === 'subtitles_vtt' && a.attempt === job.attempt && a.storage_provider === 'supabase')
    if (!vtt) return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Pas de sous-titres pour cette génération.' } }, { status: 404 })
    const body = await downloadFile(vtt.storage_key)
    return new Response(Buffer.from(body), {
      headers: { 'Content-Type': 'text/vtt; charset=utf-8', 'Cache-Control': 'private, max-age=3600' },
    })
  } catch (raw) {
    const err = toMediaError(raw)
    return NextResponse.json(mediaErrorBody(err), { status: err.status })
  }
}
