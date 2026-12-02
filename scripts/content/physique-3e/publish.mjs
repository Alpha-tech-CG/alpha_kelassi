/**
 * Refonte des cours de Physique 3e (BEPC) : les formules en image et les captures
 * d'écran de l'ancien cours sont remplacées par du LaTeX et des schémas SVG. Même format
 * que la refonte des Maths 3e — formules en LaTeX ($...$ / $$...$$), encadrés (📘 définition,
 * 🏛️ théorème, 📐 propriété, ✏ exemple, 💡 à retenir), figures dessinées en SVG,
 * exercices corrigés dans l'espace « Exercices » (corrigé ouvert à la demande).
 *
 *  - Les leçons de cours (`type=cours`) sont remplacées par le markdown de
 *    lecons/<NN-slug>.md. Le chapitre cible est trouvé par son titre exact,
 *    déclaré en tête du fichier : `<!-- chapter: Titre exact -->`.
 *  - Les figures `{{fig:nom}}` ou `{{fig:nom|légende}}` sont lues dans
 *    figures/nom.svg, téléversées dans le bucket public course-images
 *    (dossier physique3e/) et remplacées par une image Markdown.
 *  - Les exercices (`#### Exercice …` + `#### Solution`/`**Solution**`) sont
 *    séparés du cours par splitExercises() et installés via syncExercises()
 *    (idempotent, additif, ne supprime rien).
 *
 * Relançable : met à jour ce qui a changé, ne crée pas de doublon de figure,
 * sauvegarde dans backups/ les leçons modifiées.
 *
 * Usage : node scripts/content/physique-3e/publish.mjs [--dry-run] [--only=NN]
 */
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { splitExercises, syncExercises } from '../../lib/exercises.mjs'
import { FIGURES } from './figures.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const DRY = process.argv.includes('--dry-run')
const ONLY = process.argv.find((a) => a.startsWith('--only='))?.slice(7)
const tag = DRY ? '[dry-run] ' : ''

const env = Object.fromEntries(
  readFileSync(join(__dirname, '..', '..', '..', 'apps', 'web', '.env.local'), 'utf-8')
    .split(/\r?\n/).filter((l) => l.includes('=') && !l.startsWith('#'))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] })
)
const URL = env.NEXT_PUBLIC_SUPABASE_URL, KEY = env.SUPABASE_SERVICE_ROLE_KEY

async function sb(path, init) {
  const r = await fetch(`${URL}/rest/v1${path}`, { ...init, headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: `Bearer ${KEY}`, Prefer: 'return=representation', ...(init?.headers ?? {}) } })
  const t = await r.text(); const j = t ? JSON.parse(t) : null
  if (!r.ok) throw new Error(`${init?.method ?? 'GET'} ${path} -> ${r.status}: ${JSON.stringify(j).slice(0, 300)}`)
  return j
}

const uploadCache = new Map()
async function uploadFigure(name) {
  if (uploadCache.has(name)) return uploadCache.get(name)
  const svg = FIGURES[name]
  if (!svg) throw new Error(`Figure inconnue : ${name} (voir figures.mjs)`)
  const bytes = Buffer.from(svg, 'utf-8')
  const storagePath = `physique3e/${name}.svg`
  if (DRY) { const u = `DRY:${storagePath}`; uploadCache.set(name, u); return u }
  const res = await fetch(`${URL}/storage/v1/object/course-images/${encodeURIComponent(storagePath)}`, {
    method: 'POST',
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'image/svg+xml', 'x-upsert': 'true' },
    body: bytes,
  })
  if (!res.ok) throw new Error(`Upload ${name}.svg -> ${res.status}: ${await res.text()}`)
  const url = `${URL}/storage/v1/object/public/course-images/${storagePath}`
  uploadCache.set(name, url)
  return url
}

async function renderFigures(md) {
  const re = /\{\{fig:([a-z0-9-]+)(?:\|([^}]*))?\}\}/g
  let out = md, n = 0
  for (const m of [...md.matchAll(re)]) {
    const [full, name, cap] = m
    const url = await uploadFigure(name)
    const caption = (cap ?? '').trim()
    const img = `![${caption.replace(/[[\]]/g, '')}](${url})` + (caption ? `\n\n*${caption}*` : '')
    out = out.replace(full, img)
    n++
  }
  return { md: out, count: n }
}

const backup = []

async function main() {
  console.log(DRY ? '=== DRY RUN ===' : '=== Écriture en base ===')
  const [subject] = await sb(`/subjects?select=id&level=eq.bepc&name=eq.${encodeURIComponent('Physique-Chimie')}`)
  if (!subject) throw new Error('Matière BEPC Physique-Chimie introuvable')
  const chapters = await sb(`/chapters?select=id,title&subject_id=eq.${subject.id}`)
  const byTitle = new Map(chapters.map((c) => [c.title.trim(), c]))

  const files = readdirSync(join(__dirname, 'lecons')).filter((f) => f.endsWith('.md')).sort()
  let lessonsUpdated = 0, lessonsCreated = 0, figs = 0

  for (const file of files) {
    if (ONLY && !file.startsWith(ONLY)) continue
    const raw = readFileSync(join(__dirname, 'lecons', file), 'utf-8')
    const mTitle = raw.match(/^<!--\s*chapter:\s*(.+?)\s*-->/m)
    if (!mTitle) { console.warn(`⚠ ${file} : pas de balise <!-- chapter: … -->`); continue }
    const title = mTitle[1].trim()
    const chapter = byTitle.get(title)
    if (!chapter) { console.warn(`⚠ ${file} : chapitre introuvable « ${title} »`); continue }

    // Corps = tout après la 1re ligne de titre « # … » (on retire la balise + le H1).
    let body = raw.replace(/^<!--[\s\S]*?-->\s*/, '').replace(/^#\s+.*\n/, '').trim()
    const { md: withFigs, count } = await renderFigures(body)
    figs += count
    const { course, exercises } = splitExercises(withFigs)

    const [lesson] = await sb(`/lessons?select=id,title,content&chapter_id=eq.${chapter.id}&type=eq.cours&order=order_index&limit=1`)
    const duration = Math.max(10, Math.round(course.length / 900) * 5)
    if (!lesson) {
      lessonsCreated++
      console.log(`${tag}+ cours « ${title} » (${course.length}c, ${count} fig, ${exercises.length} exos)`)
      if (!DRY) await sb('/lessons', { method: 'POST', body: JSON.stringify({ chapter_id: chapter.id, type: 'cours', title, content: course, order_index: 0, duration_min: duration, is_premium: false }) })
    } else if (lesson.content !== course || lesson.title !== title) {
      lessonsUpdated++
      backup.push({ table: 'lessons', id: lesson.id, before: lesson })
      console.log(`${tag}~ cours « ${title} » (${course.length}c, ${count} fig, ${exercises.length} exos)`)
      if (!DRY) await sb(`/lessons?id=eq.${lesson.id}`, { method: 'PATCH', body: JSON.stringify({ title, content: course, duration_min: duration }) })
    } else {
      console.log(`${tag}= cours « ${title} » inchangé (${count} fig, ${exercises.length} exos)`)
    }
    // Les anciennes leçons « quiz » (exercices en Markdown cassé) sont remplacées par
    // l'espace Exercices : on les supprime (sauvegardées dans backups/ au préalable).
    const quiz = await sb(`/lessons?select=*&chapter_id=eq.${chapter.id}&type=eq.quiz`)
    for (const q of quiz) {
      backup.push({ table: 'lessons', id: q.id, action: 'delete', before: q })
      console.log(`${tag}    - leçon quiz « ${q.title} » supprimée (remplacée par les exercices)`)
      if (!DRY) await sb(`/lessons?id=eq.${q.id}`, { method: 'DELETE' })
    }
    await syncExercises(sb, DRY ? null : chapter.id, exercises, { dryRun: DRY, backup, indent: '    ' })

    // Retire (soft-delete, réversible via la corbeille) les anciens exercices que
    // la refonte remplace : ceux dont le titre n'est pas dans le nouveau jeu.
    if (exercises.length) {
      const keep = new Set(exercises.map((e) => e.title))
      const existing = await sb(`/exercises?select=id,title&chapter_id=eq.${chapter.id}&deleted_at=is.null`)
      const stale = existing.filter((e) => !keep.has(e.title))
      if (stale.length) {
        console.log(`${tag}    ${stale.length} ancien(s) exercice(s) retiré(s) : ${stale.map((e) => e.title).join(' | ')}`)
        for (const e of stale) {
          backup.push({ table: 'exercises', id: e.id, action: 'soft-delete', before: e })
          if (!DRY) await sb(`/exercises?id=eq.${e.id}`, { method: 'PATCH', body: JSON.stringify({ deleted_at: new Date().toISOString() }) })
        }
      }
    }
  }

  console.log(`\n${tag}Terminé. Leçons : ${lessonsCreated} créées, ${lessonsUpdated} mises à jour. ${figs} figures.`)
  if (!DRY && backup.length) {
    mkdirSync(join(__dirname, 'backups'), { recursive: true })
    const f = join(__dirname, 'backups', `avant-${new Date().toISOString().replace(/[:.]/g, '-')}.json`)
    writeFileSync(f, JSON.stringify(backup, null, 1))
    console.log(`Sauvegarde : ${f}`)
  }
}

main().catch((e) => { console.error('✗', e); process.exit(1) })
