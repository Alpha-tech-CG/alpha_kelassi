/**
 * Publie les SUJETS TYPE BEPC BLANC de Mathématiques 3e dans l'espace Prépa
 * (migration 074 : exercises.exam_kind). Chaque sujet est un exercice
 * (`origin = 'genere'`, `exam_kind = 'bac_blanc'` → rayon « BEPC blanc »),
 * rangé dans un chapitre dédié de la matière. Pas de sujet réel « inspiré »
 * requis (il n'en existe pas encore en BEPC maths) : `variant_of` reste nul.
 *
 * Idempotent (par titre) ; ne supprime rien ; sauvegarde dans backups/.
 * Usage : node scripts/content/maths-3e/publish-bepc-blancs.mjs [--dry-run]
 */
import { readFileSync, writeFileSync, mkdirSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { syncExercises } from '../../lib/exercises.mjs'
import { PAPERS } from './bepc-blancs.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const DRY = process.argv.includes('--dry-run')
const tag = DRY ? '[dry-run] ' : ''
const CHAPTER = 'Sujets type BEPC inédits (Cognix)'
const DESCRIPTION = 'Sujets complets créés sur le modèle des épreuves du BEPC : activités numériques, géométriques et problème. Pour les simulations de la Prépa.'

const env = Object.fromEntries(
  readFileSync(join(__dirname, '..', '..', '..', 'apps', 'web', '.env.local'), 'utf-8')
    .split(/\r?\n/).filter((l) => l.includes('=') && !l.startsWith('#'))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^['"]|['"]$/g, '')] })
)
const URL = env.NEXT_PUBLIC_SUPABASE_URL, KEY = env.SUPABASE_SERVICE_ROLE_KEY
async function sb(path, init) {
  const r = await fetch(`${URL}/rest/v1${path}`, { ...init, headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: `Bearer ${KEY}`, Prefer: 'return=representation', ...(init?.headers ?? {}) } })
  const t = await r.text(); const j = t ? JSON.parse(t) : null
  if (!r.ok) throw new Error(`${init?.method ?? 'GET'} ${path} -> ${r.status}: ${JSON.stringify(j).slice(0, 300)}`)
  return j
}

const backup = []
async function main() {
  console.log(DRY ? '=== DRY RUN ===' : '=== Écriture en base ===')
  const [subject] = await sb(`/subjects?select=id&level=eq.bepc&name=eq.${encodeURIComponent('Mathématiques')}`)
  if (!subject) throw new Error('Matière BEPC Mathématiques introuvable')

  let [chapter] = await sb(`/chapters?select=id&subject_id=eq.${subject.id}&title=eq.${encodeURIComponent(CHAPTER)}`)
  if (!chapter) {
    console.log(`${tag}+ chapitre « ${CHAPTER} »`)
    if (!DRY) {
      const [last] = await sb(`/chapters?subject_id=eq.${subject.id}&select=order_index&order=order_index.desc&limit=1`)
      ;[chapter] = await sb('/chapters', { method: 'POST', body: JSON.stringify({ subject_id: subject.id, title: CHAPTER, description: DESCRIPTION, order_index: (last?.order_index ?? -1) + 1 }) })
    }
  }

  const exercises = PAPERS.map((p, i) => ({ title: p.title, statement: p.statement, solution: p.solution, difficulty: 3, order_index: i }))
  await syncExercises(sb, DRY ? null : chapter?.id, exercises, { dryRun: DRY, backup, indent: '  ' })

  if (chapter && !DRY) {
    for (const p of PAPERS) {
      await sb(`/exercises?chapter_id=eq.${chapter.id}&title=eq.${encodeURIComponent(p.title)}`, {
        method: 'PATCH', headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ exam_kind: p.exam_kind, origin: 'genere', variant_of: null, duration_min: p.duration_min, bareme: p.bareme, exam_year: null }),
      })
    }
    console.log(`  champs d'épreuve posés (exam_kind=bac_blanc, origin=genere) sur ${PAPERS.length} sujet(s)`)
  }

  console.log(`\n${tag}Terminé : ${PAPERS.length} sujet(s) BEPC blanc.`)
  if (!DRY && backup.length) {
    mkdirSync(join(__dirname, 'backups'), { recursive: true })
    const f = join(__dirname, 'backups', `bepc-blancs-${new Date().toISOString().replace(/[:.]/g, '-')}.json`)
    writeFileSync(f, JSON.stringify(backup, null, 1)); console.log(`Sauvegarde : ${f}`)
  }
}
main().catch((e) => { console.error('✗', e); process.exit(1) })
