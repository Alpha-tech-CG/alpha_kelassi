/**
 * Publie les cours de 5e (cinquieme) et 4e (quatrieme) :
 *  - crée les matières de chaque classe si elles manquent (Histoire et Géographie séparées) ;
 *  - un chapitre par leçon et par devoir, une leçon de cours par chapitre ;
 *  - exercices et devoirs dans l'espace Exercices (corrigé ouvert à la demande).
 * Relançable : met à jour ce qui a changé, ne crée jamais de doublon, ne supprime rien.
 * Sauvegarde dans backups/ des leçons modifiées.
 *
 * Usage : node scripts/content/college-5e-4e/publish.mjs [--dry-run] [--only=5e|4e]
 */
import { readFileSync, writeFileSync, mkdirSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { syncExercises } from '../../lib/exercises.mjs'
import { buildAll } from './build.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const DRY = process.argv.includes('--dry-run')
const ONLY = process.argv.find((a) => a.startsWith('--only='))?.slice(7)
const ONLY_FILE = process.argv.find((a) => a.startsWith('--file='))?.slice(7)
const env = Object.fromEntries(readFileSync(join(__dirname, '..', '..', '..', 'apps', 'web', '.env.local'), 'utf-8').split(/\r?\n/).filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] }))
const URL = env.NEXT_PUBLIC_SUPABASE_URL, KEY = env.SUPABASE_SERVICE_ROLE_KEY
async function sb(path, init) {
  const r = await fetch(`${URL}/rest/v1${path}`, { ...init, headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: `Bearer ${KEY}`, Prefer: 'return=representation', ...(init?.headers ?? {}) } })
  const t = await r.text(); const j = t ? JSON.parse(t) : null
  if (!r.ok) throw new Error(`${init?.method ?? 'GET'} ${path} -> ${r.status}: ${JSON.stringify(j).slice(0, 300)}`)
  return j
}

const ICONS = { 'Français': '📝', 'Mathématiques': '📐', 'SVT': '🌿', 'Physique-Chimie': '🔬', 'Anglais': '🇬🇧', 'Histoire': '📜', 'Géographie': '🌍' }
const tag = DRY ? '[dry-run] ' : ''
const backup = []
const all = buildAll({ strict: true, onlyFile: ONLY_FILE }).filter((s) => !ONLY || s.classe === ONLY)

async function ensureSubject(level, name) {
  const [found] = await sb(`/subjects?select=id&level=eq.${level}&name=eq.${encodeURIComponent(name)}`)
  if (found) return found.id
  console.log(`${tag}+ matière ${name} (${level})`)
  if (DRY) return null
  const [row] = await sb('/subjects', { method: 'POST', body: JSON.stringify({ name, level, country_code: 'CG', track_type: 'generale', icon: ICONS[name] ?? null, display_order: 0 }) })
  return row.id
}

let created = 0, updated = 0
for (const s of all) {
  const subjectId = await ensureSubject(s.level, s.subject)
  console.log(`${s.classe} ${s.subject} (${s.chapters.length} chapitres)`)
  const existing = subjectId ? await sb(`/chapters?select=id,title,description,order_index&subject_id=eq.${subjectId}`) : []
  for (const [i, ch] of s.chapters.entries()) {
    let chapter = existing.find((c) => c.title === ch.title)
    if (!chapter) {
      console.log(`${tag}  + chapitre « ${ch.title} »`)
      if (!DRY) [chapter] = await sb('/chapters', { method: 'POST', body: JSON.stringify({ subject_id: subjectId, title: ch.title, description: ch.description, order_index: i }) })
    } else if (chapter.order_index !== i || chapter.description !== ch.description) {
      if (!DRY) await sb(`/chapters?id=eq.${chapter.id}`, { method: 'PATCH', body: JSON.stringify({ order_index: i, description: ch.description }) })
    }
    const duration = Math.max(10, Math.round(ch.course.length / 900) * 5)
    if (chapter) {
      const [lesson] = await sb(`/lessons?select=id,title,content&chapter_id=eq.${chapter.id}&type=eq.cours&order=order_index&limit=1`)
      if (!lesson) {
        created++
        if (!DRY) await sb('/lessons', { method: 'POST', body: JSON.stringify({ chapter_id: chapter.id, type: 'cours', title: ch.title, content: ch.course, order_index: 0, duration_min: duration, is_premium: false }) })
      } else if (lesson.content !== ch.course || lesson.title !== ch.title) {
        updated++
        backup.push(lesson)
        if (!DRY) await sb(`/lessons?id=eq.${lesson.id}`, { method: 'PATCH', body: JSON.stringify({ title: ch.title, content: ch.course, duration_min: duration }) })
      }
    } else created++
    await syncExercises(sb, chapter?.id ?? null, ch.exercises, { dryRun: DRY, backup, indent: '    ' })
  }
}
console.log(`${tag}leçons : ${created} créées, ${updated} mises à jour`)
if (!DRY && backup.length) {
  mkdirSync(join(__dirname, 'backups'), { recursive: true })
  const file = join(__dirname, 'backups', `avant-publication-${new Date().toISOString().replace(/[:.]/g, '-')}.json`)
  writeFileSync(file, JSON.stringify(backup, null, 1))
  console.log(`Sauvegarde : ${file}`)
}
