/**
 * ÉCONOMIE — Terminale BG : première partie du programme, « Initiation à la
 * comptabilité nationale », tirée d'un cahier de cours manuscrit.
 *
 * Source : 98 photos WhatsApp (27/11/2026) lues une à une, remises dans
 * l'ordre, relues (calculs refaits) puis figées dans
 * `scripts/content/economie-bg/comptabilite-nationale.md`. Le préambule de ce
 * fichier liste les erreurs du cahier qui ont été corrigées.
 *
 * Ce que fait le script, dans la matière ÉCONOMIE de la série BG :
 *   - crée les chapitres « Comptabilité nationale I » et « II » s'ils manquent,
 *     et les place en tête (c'est le début du programme BG) ;
 *   - décale d'autant les chapitres déjà présents, sans toucher à leur contenu ;
 *   - installe pour chacun une leçon `cours` et une leçon `resume` ;
 *   - sort les exercices corrigés du cours et les installe dans l'espace
 *     Exercices (`exercises` + `exercise_solutions`).
 *
 * Idempotent : ne crée que ce qui manque, met à jour ce qui a changé, ne
 * supprime rien. Tout ce qui est remplacé est d'abord sauvegardé dans
 * `scripts/.backup-economie-bg-cn-<horodatage>.json` (gitignoré).
 *
 * Usage :
 *   node scripts/seed-economie-bg-comptabilite-nationale.mjs --dry-run
 *   node scripts/seed-economie-bg-comptabilite-nationale.mjs
 */
import { readFileSync, writeFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { splitExercises, syncExercises } from './lib/exercises.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const DRY_RUN = process.argv.includes('--dry-run')

const env = Object.fromEntries(
  readFileSync(join(__dirname, '..', 'apps', 'web', '.env.local'), 'utf-8')
    .split('\n')
    .filter((l) => l.includes('=') && !l.startsWith('#'))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] }),
)
const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL
const SERVICE_ROLE_KEY = env.SUPABASE_SERVICE_ROLE_KEY
if (!SUPABASE_URL || !SERVICE_ROLE_KEY) throw new Error('NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY manquants dans apps/web/.env.local')

async function sb(path, init) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      Prefer: 'return=representation',
      ...(init?.headers ?? {}),
    },
  })
  const text = await res.text()
  const json = text ? JSON.parse(text) : null
  if (!res.ok) throw new Error(`${init?.method ?? 'GET'} ${path} -> HTTP ${res.status}: ${JSON.stringify(json)}`)
  return json
}

// ── Cibles vérifiées avant écriture ──────────────────────────────────────────
const SUBJECT_ECO_BG = 'a3daa115-9471-45d0-a337-e2b52a0c18e1' // « ECONOMIE », bac_bg
const SERIES_BG = 'b2a0a771-e218-48e8-a6f3-d79f468e9f3d'      // « Série BG »
const SOURCE = join(__dirname, 'content', 'economie-bg', 'comptabilite-nationale.md')

/** `number` = numéro du « ## Chapitre N » dans la source ; `order` = position dans la matière. */
const CHAPTERS = [
  {
    number: 1, order: 0,
    title: 'Comptabilité nationale I — Le découpage de l’activité économique',
    description: 'Définition, objet et rôle de la comptabilité nationale ; branche et secteur ; secteurs de Colin Clark et de Jean Fourastié ; le cas du Congo ; limites de la classification ; secteurs institutionnels.',
  },
  {
    number: 2, order: 1,
    title: 'Comptabilité nationale II — Le tableau des échanges interindustriels (TEI)',
    description: 'Lecture en colonne et en ligne, PI, PIB et PN, compte de production, coefficients techniques, équations de vente, fusion, transfert, scission et TEI en économie ouverte ; trois exercices corrigés.',
  },
]

/* ── Découpage de la source ─────────────────────────────────────────────── */

const source = readFileSync(SOURCE, 'utf-8')
const parts = source.split(/^## (Chapitre|Résumé) (\d+) — (.+)$/m)
// parts = [préambule, genre, n°, titre, corps, genre, n°, titre, corps, …]
const blocks = new Map()
for (let k = 1; k < parts.length; k += 4) {
  blocks.set(`${parts[k]} ${parts[k + 1]}`, { heading: parts[k + 2].trim(), body: parts[k + 3].trim() })
}
if (blocks.size !== CHAPTERS.length * 2) throw new Error(`${SOURCE} : ${blocks.size} blocs, ${CHAPTERS.length * 2} attendus.`)

/** Durée de lecture estimée, en minutes (≈ 120 mots/minute pour un cours, arrondi à 5). */
const minutes = (md) => Math.max(5, Math.round(md.split(/\s+/).length / 120 / 5) * 5)

for (const ch of CHAPTERS) {
  const cours = blocks.get(`Chapitre ${ch.number}`)
  const resume = blocks.get(`Résumé ${ch.number}`)
  if (!cours || !resume) throw new Error(`Chapitre ${ch.number} ou son résumé introuvable dans la source.`)
  if (cours.body.length < 5000) throw new Error(`« ${cours.heading} » suspicieusement court (${cours.body.length} car.).`)
  // Le cours garde définitions, formules, méthodes et exemples ; les exercices corrigés vont dans l'espace Exercices.
  const { course, exercises } = splitExercises(cours.body)
  ch.lessons = [
    { type: 'cours', order_index: 0, title: ch.title, content: `## ${cours.heading}\n\n${course.trim()}\n` },
    { type: 'resume', order_index: 1, title: `Résumé — ${resume.heading}`, content: `## Points essentiels à retenir\n\n${resume.body}\n` },
  ]
  for (const l of ch.lessons) l.duration_min = minutes(l.content)
  ch.exercises = exercises
}

/* ── Installation ───────────────────────────────────────────────────────── */

const backup = []
const tag = DRY_RUN ? '[dry-run] ' : ''
const log = (s) => console.log(s)

const [subject] = await sb(`/subjects?select=id,name,level&id=eq.${SUBJECT_ECO_BG}`)
if (!subject || subject.level !== 'bac_bg' || !/^[ÉE]CONOMIE$/i.test(subject.name.trim())) {
  throw new Error(`Matière cible inattendue : ${JSON.stringify(subject)}`)
}
log(`■ ${subject.name} — ${subject.level} (${subject.id})`)

// 1. Chapitres : créer ce qui manque, puis remettre l'ordre (nouveaux en tête, les autres derrière dans leur ordre actuel).
const before = await sb(`/chapters?select=id,title,order_index&subject_id=eq.${subject.id}&order=order_index`)
for (const ch of CHAPTERS) {
  const found = before.find((c) => c.title === ch.title)
  if (found) { ch.id = found.id; log(`  ${ch.title} : déjà présent (${ch.id})`); continue }
  log(`${tag}  ${ch.title} : chapitre créé`)
  if (DRY_RUN) continue
  const [created] = await sb('/chapters', {
    method: 'POST',
    body: JSON.stringify({
      subject_id: subject.id, series_id: SERIES_BG,
      title: ch.title, description: ch.description, order_index: ch.order,
    }),
  })
  ch.id = created.id
}

const ours = new Set(CHAPTERS.map((c) => c.title))
const others = before.filter((c) => !ours.has(c.title))
const wanted = [
  ...CHAPTERS.map((c) => ({ id: c.id, title: c.title, order_index: c.order })),
  ...others.map((c, k) => ({ id: c.id, title: c.title, order_index: CHAPTERS.length + k })),
]
for (const w of wanted) {
  const old = before.find((c) => c.id === w.id)
  if (old && old.order_index === w.order_index) continue
  if (!old) continue // chapitre tout juste créé : déjà à sa place
  backup.push({ table: 'chapters', id: old.id, before: old })
  log(`${tag}  ordre : « ${w.title} » ${old.order_index} → ${w.order_index}`)
  if (!DRY_RUN) await sb(`/chapters?id=eq.${w.id}`, { method: 'PATCH', body: JSON.stringify({ order_index: w.order_index }) })
}

// 2. Leçons et exercices.
for (const ch of CHAPTERS) {
  log(`  ▸ ${ch.title}`)
  if (!ch.id) {
    for (const l of ch.lessons) log(`${tag}      leçon ${l.type} créée (${l.content.length} car., ${l.duration_min} min)`)
    await syncExercises(sb, null, ch.exercises, { dryRun: DRY_RUN, backup })
    continue
  }
  const existing = await sb(`/lessons?select=id,type,title,content,order_index,duration_min&chapter_id=eq.${ch.id}`)
  for (const l of ch.lessons) {
    const old = existing.find((e) => e.type === l.type)
    if (!old) {
      log(`${tag}      leçon ${l.type} créée (${l.content.length} car., ${l.duration_min} min)`)
      if (!DRY_RUN) {
        await sb('/lessons', {
          method: 'POST',
          body: JSON.stringify({ chapter_id: ch.id, ...l, is_premium: false }),
        })
      }
      continue
    }
    const same = old.content === l.content && old.title === l.title && old.order_index === l.order_index && old.duration_min === l.duration_min
    if (same) { log(`      leçon ${l.type} : à jour`); continue }
    backup.push({ table: 'lessons', id: old.id, before: old })
    log(`${tag}      leçon ${l.type} mise à jour (${l.content.length} car.)`)
    if (!DRY_RUN) await sb(`/lessons?id=eq.${old.id}`, { method: 'PATCH', body: JSON.stringify(l) })
  }
  await syncExercises(sb, ch.id, ch.exercises, { dryRun: DRY_RUN, backup })
}

if (!DRY_RUN && backup.length) {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const file = join(__dirname, `.backup-economie-bg-cn-${stamp}.json`)
  writeFileSync(file, JSON.stringify(backup, null, 2), 'utf-8')
  log(`Sauvegarde de l'état précédent : ${file}`)
}

log(DRY_RUN ? 'Dry-run terminé — aucune écriture.' : 'Terminé.')
