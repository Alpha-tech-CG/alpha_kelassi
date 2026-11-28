'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { adminFetch } from '@/lib/admin-fetch'
import { useUndoToast, restoreFromTrash } from '@/app/admin/_components/undo-toast'

interface Quiz { id: string; title: string; level: string; is_premium: boolean; subject_name: string | null; question_count: number }
interface Doc { id: string; title: string; level: string }

export default function AdminQuizPage() {
  const supabase = createClient()
  const [quizzes, setQuizzes] = useState<Quiz[]>([])
  const [docs, setDocs] = useState<Doc[]>([])
  const [documentId, setDocumentId] = useState('')
  const [count, setCount] = useState(10)
  const [isPremium, setIsPremium] = useState(false)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const undo = useUndoToast()

  const load = useCallback(async () => {
    const [qz, { data: documents }] = await Promise.all([
      adminFetch<Quiz[]>('/api/admin/quiz'),
      supabase.from('documents').select('id, title, level').eq('type', 'cours').order('created_at', { ascending: false }).limit(200),
    ])
    if (qz.ok) setQuizzes(qz.data ?? [])
    else setMsg(qz.error)
    setDocs((documents ?? []) as Doc[])
    setLoading(false)
  }, [supabase])

  useEffect(() => { load() }, [load])

  async function generate(e: React.FormEvent) {
    e.preventDefault()
    if (!documentId) return
    setGenerating(true); setMsg(null)
    // `finally` : sans lui, une réponse inattendue laissait le bouton bloqué.
    try {
      const res = await adminFetch<{ question_count?: number }>('/api/admin/quiz/generate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ document_id: documentId, count, is_premium: isPremium }),
      })
      if (!res.ok) { setMsg(res.error ?? 'Erreur de génération'); return }
      setMsg(`QCM créé — ${res.data?.question_count ?? 0} questions`)
      await load()
    } finally {
      setGenerating(false)
    }
  }

  async function remove(id: string) {
    const qz = quizzes.find((x) => x.id === id)
    const res = await adminFetch(`/api/admin/quiz/${id}`, { method: 'DELETE' })
    if (!res.ok) { setMsg(res.error); return }
    setQuizzes((q) => q.filter((x) => x.id !== id))
    undo.show(`« ${qz?.title ?? 'QCM'} » placé dans la corbeille.`, async () => {
      const err = await restoreFromTrash('quiz', id)
      if (!err) await load()
      return err
    })
  }

  return (
    <div className="px-8 py-8 max-w-5xl">
      <div className="mb-6">
        <h1 className="text-2xl font-black text-gray-900">QCM</h1>
        <p className="text-gray-500 text-sm mt-1">Génère des QCM par IA à partir d&apos;un cours indexé</p>
      </div>

      {/* Générateur */}
      <form onSubmit={generate} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-6 space-y-4">
        {msg && <div className="p-3 bg-blue-50 text-blue-800 rounded-xl text-sm">{msg}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-gray-600 mb-1.5 uppercase">Cours source</label>
            <select required value={documentId} onChange={(e) => setDocumentId(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm">
              <option value="">Choisir un cours…</option>
              {docs.map((d) => <option key={d.id} value={d.id}>{d.title} ({d.level.replace('_', ' ')})</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1.5 uppercase">Nb questions</label>
            <select value={count} onChange={(e) => setCount(Number(e.target.value))}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm">
              {[5, 10, 15, 20].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
        </div>
        <div className="flex items-center justify-between pt-1">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input type="checkbox" checked={isPremium} onChange={(e) => setIsPremium(e.target.checked)} className="w-4 h-4" />
            <span className="text-sm text-gray-700 font-medium">Réservé aux abonnés (dès Starter)</span>
          </label>
          <button type="submit" disabled={generating || !documentId} className="px-6 py-2.5 bg-blue-700 text-white rounded-full text-sm font-bold hover:bg-blue-800 disabled:opacity-50">
            {generating ? 'Génération IA…' : 'Générer le QCM'}
          </button>
        </div>
      </form>

      {/* Liste */}
      {loading ? (
        <div className="flex items-center justify-center py-16"><div className="w-6 h-6 border-2 border-blue-700 border-t-transparent rounded-full animate-spin" /></div>
      ) : quizzes.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center text-gray-400">Aucun QCM.</div>
      ) : (
        <div className="space-y-3">
          {quizzes.map((q) => (
            <div key={q.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center justify-between">
              <div>
                <p className="font-semibold text-gray-900">{q.title} {q.is_premium ? '· Premium' : ''}</p>
                <p className="text-xs text-gray-400 mt-0.5">{q.subject_name ? `${q.subject_name} · ` : ''}{q.level.replace('_', ' ').toUpperCase()} · {q.question_count} questions</p>
              </div>
              <button onClick={() => remove(q.id)} className="px-3 py-1.5 bg-red-50 text-red-600 rounded-xl text-xs font-bold hover:bg-red-100">Supprimer</button>
            </div>
          ))}
        </div>
      )}
      {undo.node}
    </div>
  )
}
