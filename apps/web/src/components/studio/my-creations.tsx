'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Film, Headphones } from 'lucide-react'
import type { MediaJobStatus } from '@alpha-kelassi/types'
import type { MediaJobView } from '@/lib/media/job-view'

const STATUS_LABEL: Record<MediaJobStatus, { text: string; cls: string }> = {
  queued: { text: 'En file', cls: 'bg-gray-100 text-gray-600' },
  extracting: { text: 'Analyse', cls: 'bg-blue-50 text-blue-700' },
  scripting: { text: 'Script en cours', cls: 'bg-blue-50 text-blue-700' },
  awaiting_script_approval: { text: 'Script à relire', cls: 'bg-amber-50 text-amber-800' },
  generating_audio: { text: 'Voix en cours', cls: 'bg-blue-50 text-blue-700' },
  rendering_video: { text: 'Rendu en cours', cls: 'bg-blue-50 text-blue-700' },
  completed: { text: 'Prête', cls: 'bg-emerald-50 text-emerald-700' },
  failed: { text: 'Échec', cls: 'bg-red-50 text-red-700' },
  canceled: { text: 'Annulée', cls: 'bg-gray-100 text-gray-500' },
}

interface Credits { used: number; limit: number | null; remaining: number | null; message: { summary: string; detail: string } }

/** Liste des générations de l'élève et ses crédits du mois. */
export function MyCreations() {
  const [jobs, setJobs] = useState<MediaJobView[] | null>(null)
  const [credits, setCredits] = useState<Credits | null>(null)

  useEffect(() => {
    fetch('/api/generation', { credentials: 'include', cache: 'no-store' })
      .then((r) => r.json())
      .then((j: { data?: { jobs: MediaJobView[]; credits: Credits | null } }) => {
        setJobs(j.data?.jobs ?? [])
        setCredits(j.data?.credits ?? null)
      })
      .catch(() => setJobs([]))
  }, [])

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-black text-gray-900">Mes créations</h2>
        {credits && <p className="text-xs text-gray-500">{credits.message.summary} {credits.message.detail}</p>}
      </div>
      {jobs === null ? (
        <p className="text-sm text-gray-400">Chargement…</p>
      ) : jobs.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-gray-400">Tes vidéos et podcasts apparaîtront ici.</p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {jobs.map((j) => {
            const s = STATUS_LABEL[j.status]
            const Icon = j.options.contentType === 'podcast' ? Headphones : Film
            return (
              <li key={j.id}>
                <Link href={`/studio/${j.id}`} className="flex items-center gap-3 rounded-2xl border bg-white p-3 hover:border-blue-300">
                  <Icon className="h-5 w-5 shrink-0 text-gray-400" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-gray-900">{j.source.title}</span>
                    <span className="block text-xs text-gray-500">{j.options.duration} min · {new Date(j.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span>
                  </span>
                  <span className={`shrink-0 rounded-lg px-2 py-0.5 text-xs font-semibold ${s.cls}`}>{s.text}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
