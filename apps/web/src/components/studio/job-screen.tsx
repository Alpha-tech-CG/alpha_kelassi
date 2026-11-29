'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, XCircle } from 'lucide-react'
import { MEDIA_STYLE_META, isMediaJobActive, type MediaStyle } from '@alpha-kelassi/types'
import type { MediaJobView } from '@/lib/media/job-view'
import { GenerationProgress } from './generation-progress'
import { ScriptEditor, type EditorNotice } from './script-editor'
import { MediaPlayer } from './media-player'

const POLL_MS = 3000

/** Écran d'une génération : progression, relecture du script, résultat. */
export function JobScreen({ jobId }: { jobId: string }) {
  const [job, setJob] = useState<MediaJobView | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [regenerating, setRegenerating] = useState(false)
  const [notice, setNotice] = useState<EditorNotice | null>(null)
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
  const kind = job.options.contentType === 'both' ? 'Vidéo + podcast' : job.options.contentType === 'video' ? 'Vidéo' : 'Podcast'

  return (
    <div className="space-y-6">
      <Link href="/studio" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800"><ArrowLeft className="h-4 w-4" />Studio</Link>
      <header>
        <h1 className="text-2xl font-black text-gray-900">{job.script?.title ?? job.source.title}</h1>
        <p className="text-sm text-gray-500">{kind} · {styleLabel} · {job.options.duration} min{job.options.formats.length ? ` · ${job.options.formats.join(', ')}` : ''}</p>
      </header>

      {job.status !== 'canceled' && (
        <GenerationProgress status={job.status} progress={job.progress} estimatedTimeRemaining={job.estimatedTimeRemaining} />
      )}

      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {(job.status === 'queued' || job.status === 'extracting' || job.status === 'scripting') && (
        <p className="text-sm text-gray-600">Cognix IA lit ton cours et écrit le script, scène par scène. Ça prend en général moins d’une minute.</p>
      )}

      {job.status === 'awaiting_script_approval' && job.script && (
        <>
          <div className="rounded-2xl bg-blue-50 p-4 text-sm text-blue-900">
            Relis le script : corrige ce que tu veux, puis lance la génération. Les crédits ne sont débités qu’à ce moment-là.
          </div>
          <ScriptEditor key={job.scriptVersion} jobId={job.id} script={job.script} scriptVersion={job.scriptVersion}
            creditsCost={job.credits.cost} approveLabel="Valider et générer" onUpdated={load}
            notice={notice} onNotice={setNotice} />
        </>
      )}

      {(job.status === 'generating_audio' || job.status === 'rendering_video') && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border bg-white p-4">
          <p className="text-sm text-gray-600">Ta {job.options.contentType === 'podcast' ? 'narration' : 'vidéo'} est en préparation. Tu peux quitter cette page.</p>
          <button type="button" onClick={() => post('cancel')} className="shrink-0 rounded-xl border px-3 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50">Annuler</button>
        </div>
      )}

      {job.status === 'failed' && (
        <div className="space-y-3 rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="flex items-start gap-2 text-sm text-red-800"><XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{job.error?.message ?? 'La génération a échoué.'}</p>
          <div className="flex flex-wrap gap-2">
            {job.script && (
              <button type="button" onClick={regenerate} disabled={regenerating} className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-gray-800 shadow-sm disabled:opacity-50">Revoir le script et relancer</button>
            )}
            <button type="button" onClick={() => post('retry', { from: 'script' })} className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-gray-800 shadow-sm">Réécrire le script</button>
          </div>
        </div>
      )}

      {job.status === 'completed' && <MediaPlayer job={job} onRegenerate={regenerate} />}

      {job.status === 'canceled' && <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-600">Cette génération a été annulée. Tes crédits t’ont été rendus.</p>}

      {job.script?.summary && job.status === 'completed' && (
        <section className="rounded-2xl border bg-white p-4">
          <h2 className="mb-1 text-sm font-bold text-gray-900">Résumé</h2>
          <p className="text-sm text-gray-700">{job.script.summary}</p>
        </section>
      )}
    </div>
  )
}
