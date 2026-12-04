import Link from 'next/link'
import { Clapperboard, Layers, ListChecks, Bot } from 'lucide-react'
import type { StudyLevel } from '@alpha-kelassi/types'
import { createClient } from '@/lib/supabase/server'
import { StudioCreateForm, type ChapterOption } from '@/components/studio/create-form'
import { MyCreations } from '@/components/studio/my-creations'

/** Outils du Studio (comme les tuiles de l'onglet Studio du mobile). */
const TOOLS = [
  { href: '/flashcards', label: 'Flashcards', hint: 'Mémorise l’essentiel', Icon: Layers, tint: 'amber' },
  { href: '/quiz', label: 'QCM', hint: 'Teste-toi par chapitre', Icon: ListChecks, tint: 'blue' },
  { href: '/tuteur', label: 'Cognix IA', hint: 'Pose toutes tes questions', Icon: Bot, tint: 'emerald' },
] as const

const TINT: Record<string, string> = {
  amber: 'bg-amber-50 text-amber-600',
  blue: 'bg-blue-50 text-blue-600',
  emerald: 'bg-emerald-50 text-emerald-600',
}

export const metadata = { title: 'Studio — Créer une vidéo ou un podcast' }

/**
 * Studio : l'élève transforme un chapitre (ou son propre cours) en vidéo
 * animée et/ou en podcast. Les chapitres proposés sont ceux de sa classe que
 * la RLS le laisse lire.
 */
export default async function StudioPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase
    .from('users').select('study_level_pref').eq('id', user?.id ?? '').maybeSingle()
  const level = (profile as { study_level_pref?: StudyLevel | null } | null)?.study_level_pref ?? null

  let chapters: ChapterOption[] = []
  if (level) {
    const { data: subjects } = await supabase.from('subjects').select('id, name').eq('level', level).order('name')
    const subjectList = (subjects ?? []) as { id: string; name: string }[]
    if (subjectList.length) {
      const { data: rows } = await supabase.from('chapters')
        .select('id, title, subject_id, order_index')
        .in('subject_id', subjectList.map((s) => s.id))
        .order('order_index')
      const names = new Map(subjectList.map((s) => [s.id, s.name]))
      chapters = ((rows ?? []) as { id: string; title: string; subject_id: string }[])
        .map((c) => ({ id: c.id, title: c.title, subjectId: c.subject_id, subjectName: names.get(c.subject_id) ?? 'Matière' }))
    }
  }

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-8">
      <header className="flex items-center gap-3">
        <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
          <Clapperboard className="w-5 h-5 text-white" strokeWidth={2} />
        </div>
        <div>
          <h1 className="text-2xl font-black text-gray-900">Studio</h1>
          <p className="text-sm text-gray-500">Tout ce que Cognix IA crée à partir de tes cours.</p>
        </div>
      </header>

      {/* Outils du Studio */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {TOOLS.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl ${TINT[t.tint]}`}>
              <t.Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-gray-900">{t.label}</p>
              <p className="text-xs text-gray-400">{t.hint}</p>
            </div>
          </Link>
        ))}
      </div>

      <div>
        <h2 className="mb-3 text-lg font-black text-gray-900">Créer une vidéo ou un podcast</h2>
        <StudioCreateForm chapters={chapters} />
      </div>
      <MyCreations />
    </div>
  )
}
