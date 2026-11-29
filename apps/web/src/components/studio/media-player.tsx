'use client'

import { useState } from 'react'
import { Download, RefreshCw, Share2 } from 'lucide-react'
import { MEDIA_FORMAT_META, type MediaFormat } from '@alpha-kelassi/types'
import type { MediaJobView } from '@/lib/media/job-view'

const ASPECT: Record<string, string> = { '16:9': 'aspect-video', '9:16': 'aspect-[9/16] max-h-[70vh]', '1:1': 'aspect-square max-h-[70vh]' }

/** Lecteur vidéo / audio et téléchargements d'une génération terminée. */
export function MediaPlayer({ job, onRegenerate }: { job: MediaJobView; onRegenerate: () => void }) {
  const videos = job.assets.filter((a) => a.kind === 'video' && a.url)
  const podcast = job.assets.find((a) => a.kind === 'podcast' && a.url)
  const subtitles = job.assets.find((a) => a.kind === 'subtitles_vtt')
  const downloads = job.assets.filter((a) => a.url && a.kind !== 'scene_audio')
  const [format, setFormat] = useState(videos[0]?.format ?? '16:9')
  const [shareState, setShareState] = useState<string | null>(null)
  const video = videos.find((v) => v.format === format) ?? videos[0]

  async function share() {
    const url = video?.url ?? podcast?.url
    if (!url) return
    const title = job.script?.title ?? job.source.title
    try {
      if (navigator.share) await navigator.share({ title, text: `${title} — créé avec Cognix`, url })
      else { await navigator.clipboard.writeText(url); setShareState('Lien copié (valable quelques heures).') }
    } catch { /* partage annulé */ }
  }

  const label = (kind: string, fmt: string | null) => ({
    video: `Vidéo ${fmt ? MEDIA_FORMAT_META[fmt as MediaFormat]?.label ?? fmt : ''}`,
    podcast: 'Podcast (MP3)',
    subtitles_vtt: 'Sous-titres (VTT)',
    subtitles_srt: 'Sous-titres (SRT)',
    transcript: 'Transcription',
    summary: 'Résumé',
  } as Record<string, string>)[kind] ?? kind

  return (
    <div className="space-y-4">
      {video && (
        <div className="space-y-2">
          {videos.length > 1 && (
            <div className="flex gap-2">
              {videos.map((v) => (
                <button key={v.id} type="button" onClick={() => setFormat(v.format ?? '16:9')} aria-pressed={format === v.format}
                  className={`rounded-lg border px-3 py-1 text-xs font-semibold ${format === v.format ? 'border-blue-600 bg-blue-50 text-blue-700' : 'text-gray-600'}`}>
                  {v.format}
                </button>
              ))}
            </div>
          )}
          <video key={video.url} controls playsInline preload="metadata" className={`mx-auto w-full rounded-2xl bg-black ${ASPECT[video.format ?? '16:9'] ?? 'aspect-video'}`}>
            <source src={video.url!} type="video/mp4" />
            {subtitles && <track kind="subtitles" src={`/api/generation/${job.id}/subtitles`} srcLang={job.options.language} label={job.options.language === 'fr' ? 'Français' : job.options.language} default />}
          </video>
        </div>
      )}

      {podcast && (
        <div className="rounded-2xl border bg-white p-4">
          <p className="mb-2 text-sm font-bold text-gray-900">Podcast</p>
          <audio controls preload="metadata" src={podcast.url!} className="w-full" />
        </div>
      )}

      {!video && !podcast && (
        <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">Les fichiers ne sont pas disponibles pour le moment.</p>
      )}

      <div className="flex flex-wrap gap-2">
        {downloads.map((a) => (
          <a key={a.id} href={a.url!} download className="inline-flex items-center gap-1.5 rounded-xl border bg-white px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">
            <Download className="h-4 w-4" aria-hidden />{label(a.kind, a.format)}
          </a>
        ))}
        <button type="button" onClick={share} disabled={!video && !podcast} className="inline-flex items-center gap-1.5 rounded-xl border bg-white px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40">
          <Share2 className="h-4 w-4" aria-hidden />Partager
        </button>
        <button type="button" onClick={onRegenerate} className="inline-flex items-center gap-1.5 rounded-xl border bg-white px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">
          <RefreshCw className="h-4 w-4" aria-hidden />Régénérer
        </button>
      </div>
      {shareState && <p role="status" className="text-xs text-gray-500">{shareState}</p>}
    </div>
  )
}
