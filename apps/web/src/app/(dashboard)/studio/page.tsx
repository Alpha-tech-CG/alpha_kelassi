import { Clapperboard } from 'lucide-react'
import type { StudyLevel } from '@alpha-kelassi/types'
import { createClient } from '@/lib/supabase/server'
import { StudioCreateForm, type ChapterOption } from '@/components/studio/create-form'
import { MyCreations } from '@/components/studio/my-creations'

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
          <h1 className="text-2xl font-black text-gray-900">Créer une vidéo ou un podcast</h1>
          <p className="text-sm text-gray-500">Choisis un cours, un style et une voix : Cognix IA s’occupe du reste.</p>
        </div>
      </header>

      <StudioCreateForm chapters={chapters} />
      <MyCreations />
    </div>
  )
}
