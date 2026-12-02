/**
 * Inventaire des QCM de fin de chapitre (classes ouvertes, hors CEPE) et export
 * du texte des leçons pour rédiger les QCM.
 *
 *   node scripts/content/qcm-chapitres/export.mjs <dossier-de-sortie>
 *
 * Écrit <sortie>/inventaire.json (tous les chapitres, nb de questions actuelles,
 * groupes de contenus identiques) et <sortie>/textes/<groupe>.md (texte des leçons).
 * Lecture seule.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { createHash } from 'crypto'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT = process.argv[2]
if (!OUT) throw new Error('Dossier de sortie manquant')
const env = Object.fromEntries(
  readFileSync(join(__dirname, '..', '..', '..', 'apps', 'web', '.env.local'), 'utf-8')
    .split(/\r?\n/).filter((l) => l.includes('=') && !l.trimStart().startsWith('#'))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] }),
)
async function sb(path) {
  const res = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1${path}`, {
    headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` },
  })
  if (!res.ok) throw new Error(`${path} -> ${res.status} ${await res.text()}`)
  return res.json()
}
async function all(path) {
  const out = []
  for (let from = 0; ; from += 1000) {
    const sep = path.includes('?') ? '&' : '?'
    const page = await sb(`${path}${sep}limit=1000&offset=${from}`)
    out.push(...page)
    if (page.length < 1000) return out
  }
}

const levels = (await sb('/study_level_settings?select=level&published=eq.true')).map((r) => r.level).filter((l) => l !== 'cepe')
const subjects = await all(`/subjects?select=id,name,level&level=in.(${levels.join(',')})`)
const subj = new Map(subjects.map((s) => [s.id, s]))
const chapters = await all(`/chapters?select=id,title,order_index,subject_id,source_chapter_id&subject_id=in.(${subjects.map((s) => s.id).join(',')})`)
const lessons = []
for (let i = 0; i < chapters.length; i += 80) {
  const ids = chapters.slice(i, i + 80).map((c) => c.id).join(',')
  lessons.push(...await all(`/lessons?select=id,chapter_id,type,title,content,order_index&chapter_id=in.(${ids})&order=order_index,id`))
}
const quizzes = await all('/quizzes?select=id,chapter_id,title,deleted_at&chapter_id=not.is.null&deleted_at=is.null')
const qq = []
for (let i = 0; i < quizzes.length; i += 80) {
  const ids = quizzes.slice(i, i + 80).map((q) => q.id).join(',')
  if (ids) qq.push(...await all(`/quiz_questions?select=quiz_id&quiz_id=in.(${ids})`))
}
const nqByQuiz = new Map()
for (const r of qq) nqByQuiz.set(r.quiz_id, (nqByQuiz.get(r.quiz_id) ?? 0) + 1)
const quizByCh = new Map(quizzes.map((q) => [q.chapter_id, q]))

mkdirSync(join(OUT, 'textes'), { recursive: true })
const rows = []
const groups = new Map()
for (const c of chapters) {
  const s = subj.get(c.subject_id)
  const ls = lessons.filter((l) => l.chapter_id === c.id)
  const cours = ls.filter((l) => l.type !== 'quiz')
  const text = cours.map((l) => `## ${l.title}\n\n${l.content ?? ''}`).join('\n\n---\n\n')
  const hash = cours.length ? createHash('md5').update(cours.map((l) => l.content ?? '').join('|')).digest('hex').slice(0, 10) : null
  const quiz = quizByCh.get(c.id)
  const row = {
    level: s.level, subject: s.name, subject_id: s.id, chapter_id: c.id, title: c.title, order: c.order_index,
    source_chapter_id: c.source_chapter_id, lessons: ls.length, cours: cours.length, chars: text.length,
    quiz_id: quiz?.id ?? null, questions: quiz ? (nqByQuiz.get(quiz.id) ?? 0) : 0, group: hash,
  }
  rows.push(row)
  if (hash && !c.source_chapter_id && row.questions < 10) {
    if (!groups.has(hash)) { groups.set(hash, []); writeFileSync(join(OUT, 'textes', `${hash}.md`), `# ${s.level} — ${s.name} — ${c.title}\n\n${text}`) }
    groups.get(hash).push(c.id)
  }
}
rows.sort((a, b) => a.level.localeCompare(b.level) || a.subject.localeCompare(b.subject) || a.order - b.order)
writeFileSync(join(OUT, 'inventaire.json'), JSON.stringify({ date: new Date().toISOString(), rows, groups: Object.fromEntries(groups) }, null, 1))
console.log(`chapitres ${rows.length}, à faire (originaux) ${[...groups.values()].flat().length}, contenus distincts ${groups.size}`)
