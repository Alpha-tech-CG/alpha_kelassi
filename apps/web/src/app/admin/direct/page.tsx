'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Radio } from 'lucide-react'
import { adminFetch } from '@/lib/admin-fetch'

/**
 * Flux « En direct » : les derniers événements d'usage, tous élèves confondus,
 * rafraîchis toutes les 20 s par sondage (le plan Hobby n'a pas de worker
 * permanent, donc pas de vrai temps réel par websocket). Clique un élève pour
 * ouvrir sa fiche.
 */

interface Ev {
  id: number
  name: string
  platform: string | null
  props: Record<string, unknown> | null
  created_at: string
  user_id: string | null
  user: { id: string; full_name: string | null; email: string | null } | null
}

const EVENT_LABEL: Record<string, string> = {
  app_open: 'a ouvert l’app',
  page_view: 'a consulté une page',
  lesson_view: 'a ouvert une leçon',
  lesson_done: 'a terminé une leçon',
  quiz_start: 'a commencé un quiz',
  quiz_done: 'a terminé un quiz',
  flashcards_open: 'a révisé des flashcards',
  exam_start: 'a commencé une épreuve',
  ai_question: 'a posé une question à Cognix IA',
  register_step: 's’inscrit (étape du questionnaire)',
  register_submitted: 'a terminé son inscription',
  web_vital: 'mesure de vitesse',
}
const REFRESH_MS = 20_000

function timeAgo(iso: string): string {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000))
  if (s < 60) return `il y a ${s}s`
  const m = Math.round(s / 60)
  if (m < 60) return `il y a ${m} min`
  const h = Math.round(m / 60)
  if (h < 24) return `il y a ${h} h`
  return `il y a ${Math.round(h / 24)} j`
}

export default function AdminLivePage() {
  const [events, setEvents] = useState<Ev[]>([])
  const [error, setError] = useState<string | null>(null)
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)
  const [paused, setPaused] = useState(false)
  const pausedRef = useRef(paused)
  pausedRef.current = paused

  const load = useCallback(async () => {
    const res = await adminFetch<Ev[]>('/api/admin/activity/recent')
    if (!res.ok) { setError(res.error); return }
    setEvents(res.data ?? [])
    setError(null)
    setUpdatedAt(new Date())
  }, [])

  useEffect(() => {
    load()
    const t = setInterval(() => { if (!pausedRef.current) load() }, REFRESH_MS)
    return () => clearInterval(t)
  }, [load])

  return (
    <div className="px-4 md:px-8 py-6 md:py-8 max-w-4xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black text-gray-900">
            <span className="relative flex h-3 w-3">
              {!paused && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />}
              <span className={`relative inline-flex h-3 w-3 rounded-full ${paused ? 'bg-gray-300' : 'bg-emerald-500'}`} />
            </span>
            En direct
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Ce que font les élèves, en temps quasi réel.
            {updatedAt && ` Mis à jour ${timeAgo(updatedAt.toISOString())}.`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setPaused((p) => !p)} className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">
            {paused ? 'Reprendre' : 'Mettre en pause'}
          </button>
          <button type="button" onClick={load} className="rounded-xl bg-blue-600 px-3 py-2 text-sm font-bold text-white hover:bg-blue-700">
            Rafraîchir
          </button>
        </div>
      </div>

      {error && <div role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        {events.length === 0 ? (
          <p className="px-4 py-12 text-center text-sm text-gray-400">
            <Radio className="mx-auto mb-2 h-6 w-6 text-gray-300" /> Aucune activité récente.
          </p>
        ) : (
          <ul className="divide-y divide-gray-50">
            {events.map((e) => {
              const name = e.user?.full_name ?? e.user?.email ?? (e.user_id ? 'Élève' : 'Visiteur anonyme')
              return (
                <li key={e.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-gray-50">
                  <p className="min-w-0 text-gray-700">
                    {e.user_id ? (
                      <Link href={`/admin/users/${e.user_id}`} className="font-semibold text-blue-700 hover:underline">{name}</Link>
                    ) : (
                      <span className="font-semibold text-gray-500">{name}</span>
                    )}
                    <span className="text-gray-500"> {EVENT_LABEL[e.name] ?? e.name}</span>
                  </p>
                  <span className="flex flex-shrink-0 items-center gap-2 text-xs text-gray-400">
                    {e.platform && <span className="rounded bg-gray-100 px-1.5 py-0.5">{e.platform}</span>}
                    {timeAgo(e.created_at)}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
