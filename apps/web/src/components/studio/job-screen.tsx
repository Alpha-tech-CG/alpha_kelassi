'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, XCircle } from 'lucide-react'
import { MEDIA_STYLE_META, isMediaJobActive, type MediaStyle } from '@alpha-kelassi/types'
import type { MediaJobView } from '@/lib/media/job-view'
import { GenerationProgress } from './generation-progress'
import { MediaPlayer } from './media-player'

const POLL_MS = 3000

/** Écran d'une génération : progression, puis lecteur. Le script n'est plus montré à l'élève. */
export function JobScreen({ jobId }: { jobId: string }) {
  const [job, setJob] = useState<MediaJobView | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [regenerating, setRegenerating] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const load = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current)
    try {
      const res = await fetch(`/api/generation/${jobId}`, { credentials: 'include', cache: 'no-store' })
      const json = await res.json().catch(() => null) as { data?: MediaJobView; error?: { message?: string } } | null
      if (!res.ok || !json?.data) { setError(json?.error?.message ?? 'Impossible de charger cette génération.'); return }
      setError(null)
      setJob(json.data)
      if (isMediaJobActive(json.data.status)) timer.current = setTimeout(load, POLL_MS)
    } catch {
      // Réseau coupé : on réessaie un peu plus tard sans effacer l'écran.
      timer.current = setTimeout(load, POLL_MS * 3)
    }
  }, [jobId])

  useEffect(() => {
    void load()
    return () => { if (timer.current) clearTimeout(timer.current) }
  }, [load])

  async function post(path: string, body?: unknown) {
    const res = await fetch(`/api/generation/${jobId}/${path}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
      body: JSON.stringify(body ?? {}),
    }).catch(() => null)
    const json = await res?.json().catch(() => null) as { error?: { message?: string } } | null
    if (!res?.ok) setError(json?.error?.message ?? 'L’action a échoué. Réessaie.')
    await load()
  }

  async function regenerate() {
    setRegenerating(true)
    await post('retry', { from: 'media' })
    setRegenerating(false)
  }

  if (!job) {
    return error
      ? <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>
      : <p className="flex items-center gap-2 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" />Chargement…</p>
  }

  const styleLabel = MEDIA_STYLE_META[job.options.style as MediaStyle]?.label ?? job.options.style
  const isPodcast = job.options.contentType === 'podcast'
  const kind = job.options.contentType === 'both' ? 'Vidéo + podcast' : isPodcast ? 'Podcast à deux voix' : 'Vidéo'

  return (
    <div className="space-y-6">
      <Link href="/studio" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800"><ArrowLeft className="h-4 w-4" />Studio</Link>
      <header>
        <h1 className="text-2xl font-black text-gray-900">{job.script?.title ?? job.source.title}</h1>
        <p className="text-sm text-gray-500">{kind}{isPodcast ? '' : ` · ${styleLabel}`} · {job.options.duration} min{job.options.formats.length ? ` · ${job.options.formats.join(', ')}` : ''}</p>
      </header>

      {job.status !== 'canceled' && (
        <GenerationProgress status={job.status} progress={job.progress} estimatedTimeRemaining={job.estimatedTimeRemaining} contentType={isPodcast ? 'podcast' : 'video'} />
      )}

      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {(job.status === 'queued' || job.status === 'extracting' || job.status === 'scripting') && (
        <p className="text-sm text-gray-600">
          {isPodcast
            ? 'Cognix IA lit ton cours et écrit la discussion entre les deux animateurs. Ensuite, tout s’enchaîne : enregistrement des voix et montage.'
            : 'Cognix IA lit ton cours et écrit le script, scène par scène. Ensuite, tout s’enchaîne : voix, animation et rendu.'}
        </p>
      )}

      {job.status === 'awaiting_script_approval' && (
        // Ancien parcours (relecture du script) : on propose simplement de lancer.
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-blue-50 p-4 text-sm text-blue-900">
          <span>Ton script est prêt.</span>
          <button type="button" onClick={regenerate} disabled={regenerating} className="rounded-xl bg-blue-600 px-3 py-2 font-semibold text-white disabled:opacity-50">Lancer la génération</button>
        </div>
      )}

      {isMediaJobActive(job.status) && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border bg-white p-4">
          <p className="text-sm text-gray-600">Ton {isPodcast ? 'podcast' : 'cours en vidéo'} est en préparation. Tu peux quitter cette page : tu le retrouveras dans « Mes créations ».</p>
          <button type="button" onClick={() => post('cancel')} className="shrink-0 rounded-xl border px-3 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50">Annuler</button>
        </div>
      )}

      {job.status === 'failed' && (
        <div className="space-y-3 rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="flex items-start gap-2 text-sm text-red-800"><XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{job.error?.message ?? 'La génération a échoué.'}</p>
          {job.credits.status === 'refunded' && <p className="text-xs text-red-700">Tes crédits t’ont été rendus.</p>}
          <div className="flex flex-wrap gap-2">
            {job.script && (
              <button type="button" onClick={regenerate} disabled={regenerating} className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-gray-800 shadow-sm disabled:opacity-50">Relancer</button>
            )}
            <button type="button" onClick={() => post('retry', { from: 'script' })} className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-gray-800 shadow-sm">Tout recommencer</button>
          </div>
        </div>
      )}

      {job.status === 'completed' && <MediaPlayer job={job} onRegenerate={() => post('retry', { from: 'script' })} />}

      {job.status === 'canceled' && <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-600">Cette génération a été annulée. Tes crédits t’ont été rendus.</p>}

      {job.script && 'summary' in job.script && job.status === 'completed' && (
        <section className="rounded-2xl border bg-white p-4">
          <h2 className="mb-1 text-sm font-bold text-gray-900">Résumé</h2>
          <p className="text-sm text-gray-700">{job.script.summary}</p>
        </section>
      )}
    </div>
  )
}
