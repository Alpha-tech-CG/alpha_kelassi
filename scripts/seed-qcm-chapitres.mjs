/**
 * QCM de fin de chapitre — classes ouvertes hors CEPE (BEPC, Terminales, séries techniques).
 *
 * Les questions sont rédigées à la main dans `scripts/content/qcm-chapitres/lots/*.md`,
 * à partir du texte des leçons (jamais des exercices protégés), au format :
 *
 *   ## <groupe> | <niveau> | <matière> | <titre du chapitre>
 *   ? Énoncé (LaTeX entre $…$ autorisé, comme dans les cours)
 *   + bonne réponse
 *   - mauvaise réponse
 *   - mauvaise réponse
 *   - mauvaise réponse
 *   = explication courte
 *
 * <groupe> est l'empreinte du texte des leçons dans `sauvegarde-avant-2026-11-30.json`
 * (produit par `scripts/content/qcm-chapitres/export.mjs`) : un même texte publié dans
 * plusieurs séries sans copie liée reçoit le même QCM dans chacune.
 *
 * Les propositions sont mélangées de façon déterministe (même ordre à chaque passage),
 * pour que la bonne réponse ne soit pas toujours à la même place.
 *
 * Garde-fous : le chapitre doit exister, appartenir à la matière et à la classe annoncées,
 * porter le titre annoncé et ne pas être une copie liée. Idempotent : un chapitre qui a déjà
 * un QCM est laissé intact (index unique `idx_quizzes_one_per_chapter`). Après création,
 * les copies liées de l'original sont synchronisées (`sync_chapter_copies`).
 *
 * Usage :
 *   node scripts/seed-qcm-chapitres.mjs --dry-run            # tout vérifier sans écrire
 *   node scripts/seed-qcm-chapitres.mjs --lot=bepc-physique  # un seul fichier de lots/
 *   node scripts/seed-qcm-chapitres.mjs --print --lot=…      # afficher les questions mélangées
 */
import { readFileSync, readdirSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { createHash } from 'crypto'

const __dirname = dirname(fileURLToPath(import.meta.url))
const DIR = join(__dirname, 'content', 'qcm-chapitres')
const DRY_RUN = process.argv.includes('--dry-run')
const PRINT = process.argv.includes('--print')
const ONLY = (process.argv.find((a) => a.startsWith('--lot=')) ?? '').split('=')[1]

const env = Object.fromEntries(
  readFileSync(join(__dirname, '..', 'apps', 'web', '.env.local'), 'utf-8')
    .split(/\r?\n/)
    .filter((l) => l.includes('=') && !l.trimStart().startsWith('#'))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] }),
)
async function sb(path, init) {
  const res = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      Prefer: 'return=representation',
      ...(init?.headers ?? {}),
    },
  })
  const text = await res.text()
  const json = text ? JSON.parse(text) : null
  if (!res.ok) throw new Error(`${init?.method ?? 'GET'} ${path} -> HTTP ${res.status}: ${JSON.stringify(json)}`)
  return json
}

/* ── Lecture des fiches ─────────────────────────────────────────────────── */
export function parseLot(text, file) {
  const chapitres = []
  let ch = null
  let q = null
  const fin = () => { if (q) { ch.questions.push(q); q = null } }
  text.split(/\r?\n/).forEach((raw, n) => {
    const line = raw.trim()
    const where = `${file}:${n + 1}`
    if (!line || line.startsWith('<!--')) return
    if (line.startsWith('## ')) {
      fin()
      const [groupe, niveau, matiere, ...titre] = line.slice(3).split(' | ')
      ch = { groupe: groupe.trim(), niveau: niveau?.trim(), matiere: matiere?.trim(), titre: titre.join(' | ').trim(), questions: [], where }
      chapitres.push(ch)
      return
    }
    if (!ch) throw new Error(`${where} : ligne hors chapitre`)
    const tag = line[0]
    const body = line.slice(1).trim()
    if (tag === '?') { fin(); q = { prompt: body, good: null, bad: [], explanation: '', where } }
    else if (!q) throw new Error(`${where} : ligne hors question`)
    else if (tag === '+') { if (q.good !== null) throw new Error(`${where} : deux bonnes réponses`); q.good = body }
    else if (tag === '-') q.bad.push(body)
    else if (tag === '=') q.explanation = q.explanation ? `${q.explanation} ${body}` : body
    else q.prompt += ` ${line}` // énoncé sur plusieurs lignes
  })
  fin()
  return chapitres
}

/** Mélange déterministe : la position de la bonne réponse dépend de l'énoncé. */
function melanger(q) {
  const opts = [q.good, ...q.bad]
  const seed = createHash('md5').update(q.prompt).digest()
  for (let i = opts.length - 1; i > 0; i--) {
    const j = seed[i] % (i + 1)
    ;[opts[i], opts[j]] = [opts[j], opts[i]]
  }
  return { prompt: q.prompt, options: opts, correct_index: opts.indexOf(q.good), explanation: q.explanation }
}

function verifier(ch) {
  const où = `${ch.where} « ${ch.titre} »`
  if (!/^[0-9a-f]{10}$/.test(ch.groupe) || !ch.niveau || !ch.matiere || !ch.titre) throw new Error(`${où} : en-tête incomplet`)
  if (ch.questions.length < 10) throw new Error(`${où} : ${ch.questions.length} question(s), 10 attendues`)
  for (const q of ch.questions) {
    const n = `${q.where}`
    if (!q.prompt) throw new Error(`${n} : énoncé vide`)
    if (q.good === null) throw new Error(`${n} : pas de bonne réponse`)
    if (q.bad.length !== 3) throw new Error(`${n} : ${q.bad.length} mauvaise(s) réponse(s), 3 attendues`)
    const all = [q.good, ...q.bad]
    if (all.some((o) => !o)) throw new Error(`${n} : proposition vide`)
    if (new Set(all.map((o) => o.trim())).size !== 4) throw new Error(`${n} : propositions en double`)
    if (!q.explanation) throw new Error(`${n} : explication manquante`)
    for (const s of [q.prompt, ...all, q.explanation]) {
      if ((s.match(/(?<!\\)\$/g) ?? []).length % 2) throw new Error(`${n} : $ non refermé dans « ${s} »`)
    }
  }
}

/* ── Programme ─────────────────────────────────────────────────────────── */
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const inv = JSON.parse(readFileSync(join(DIR, 'sauvegarde-avant-2026-11-30.json'), 'utf-8'))
  const fichiers = readdirSync(join(DIR, 'lots')).filter((f) => f.endsWith('.md'))
    .filter((f) => !ONLY || f === `${ONLY}.md`).sort()
  if (!fichiers.length) throw new Error(`Aucune fiche${ONLY ? ` « ${ONLY} »` : ''} dans ${join(DIR, 'lots')}`)

  // Tout vérifier avant la moindre écriture.
  const lots = fichiers.map((f) => ({ f, chapitres: parseLot(readFileSync(join(DIR, 'lots', f), 'utf-8'), f) }))
  const vus = new Set()
  for (const { chapitres } of lots) for (const ch of chapitres) {
    verifier(ch)
    if (vus.has(ch.groupe)) throw new Error(`${ch.where} : groupe ${ch.groupe} déjà rédigé ailleurs`)
    vus.add(ch.groupe)
    const ids = inv.groups[ch.groupe]
    if (!ids?.length) throw new Error(`${ch.where} : groupe ${ch.groupe} absent de l'inventaire`)
    const premier = inv.rows.find((r) => r.chapter_id === ids[0])
    const norm = (s) => s.replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim()
    if (norm(premier.title) !== norm(ch.titre) ||premier.subject !== ch.matiere || premier.level !== ch.niveau) {
      throw new Error(`${ch.where} : l'inventaire donne « ${premier.level} | ${premier.subject} | ${premier.title} »`)
    }
  }

  let créés = 0, ignorés = 0, questions = 0, copies = 0
  for (const { f, chapitres } of lots) {
    console.log(`\n=== ${f} (${chapitres.length} contenu${chapitres.length > 1 ? 's' : ''}) ===`)
    for (const ch of chapitres) {
      const qs = ch.questions.map(melanger)
      if (PRINT) {
        console.log(`\n■ ${ch.titre}`)
        qs.forEach((q, i) => {
          console.log(`${i + 1}. ${q.prompt}`)
          q.options.forEach((o, j) => console.log(`   ${j === q.correct_index ? '✓' : ' '} ${'ABCD'[j]}. ${o}`))
          console.log(`   → ${q.explanation}`)
        })
      }
      for (const chapterId of inv.groups[ch.groupe]) {
        const row = inv.rows.find((r) => r.chapter_id === chapterId)
        const [chapter] = await sb(`/chapters?select=id,title,source_chapter_id,subjects(id,name,level)&id=eq.${chapterId}`)
        const lib = `${row.level} / ${row.subject} / ${row.title}`
        if (!chapter) throw new Error(`${lib} : chapitre introuvable`)
        if (chapter.subjects.id !== row.subject_id || chapter.subjects.level !== row.level || chapter.subjects.name !== row.subject) {
          throw new Error(`${lib} : la matière a changé (${chapter.subjects.level} / ${chapter.subjects.name}). Abandon.`)
        }
        if (chapter.title.trim() !== row.title.trim()) throw new Error(`${lib} : titre actuel « ${chapter.title} ». Abandon.`)
        if (chapter.source_chapter_id) throw new Error(`${lib} : c'est une copie liée. Abandon.`)

        const existant = await sb(`/quizzes?select=id&chapter_id=eq.${chapterId}&deleted_at=is.null`)
        if (existant.length) { console.log(`  = ${lib} — QCM déjà en place`); ignorés++; continue }
        if (DRY_RUN) { console.log(`  + ${lib} (${qs.length} questions) [essai]`); créés++; questions += qs.length; continue }

        const [quiz] = await sb('/quizzes', {
          method: 'POST',
          body: JSON.stringify({
            subject_id: row.subject_id, chapter_id: chapterId, title: `QCM — ${row.title.trim()}`,
            level: row.level, time_limit_sec: 600, is_premium: false,
          }),
        })
        const ins = await sb('/quiz_questions', {
          method: 'POST',
          body: JSON.stringify(qs.map((q, i) => ({ quiz_id: quiz.id, position: i + 1, ...q }))),
        })
        if (ins.length !== qs.length) throw new Error(`${lib} : ${ins.length}/${qs.length} questions insérées`)
        const n = await sb('/rpc/sync_chapter_copies', { method: 'POST', body: JSON.stringify({ p_chapter: chapterId }) })
        copies += n
        console.log(`  + ${lib} (${ins.length} questions${n ? `, ${n} copie(s) synchronisée(s)` : ''})`)
        créés++; questions += ins.length
      }
    }
  }
  console.log(`\n${DRY_RUN ? '[essai à blanc] ' : ''}QCM créés : ${créés} | déjà en place : ${ignorés} | questions : ${questions} | copies synchronisées : ${copies}`)
}
