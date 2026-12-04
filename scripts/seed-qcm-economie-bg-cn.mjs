/**
 * QCM de fin de chapitre — ÉCONOMIE Terminale BG, « Comptabilité nationale I et II ».
 *
 * Questions : `scripts/content/economie-bg/qcm.mjs`, rédigées à partir du cours
 * importé par `scripts/seed-economie-bg-comptabilite-nationale.mjs`.
 *
 * Garde-fous : chapitre rattaché à ÉCONOMIE bac_bg et titre exact ; 4 propositions
 * distinctes par question, `correct_index` entre 0 et 3, explication obligatoire.
 *
 * Idempotent : un chapitre qui porte déjà un QCM est laissé tel quel (un index
 * unique n'autorise qu'un QCM par chapitre, migration 053). `--replace` réécrit
 * les questions, mais seulement si aucun élève n'a encore passé ce QCM.
 *
 * Usage :
 *   node scripts/seed-qcm-economie-bg-cn.mjs --dry-run
 *   node scripts/seed-qcm-economie-bg-cn.mjs [--replace]
 */
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { QUIZZES } from './content/economie-bg/qcm.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const DRY_RUN = process.argv.includes('--dry-run')
const REPLACE = process.argv.includes('--replace')

const env = Object.fromEntries(
  readFileSync(join(__dirname, '..', 'apps', 'web', '.env.local'), 'utf-8')
    .split(/\r?\n/)
    .filter((l) => l.includes('=') && !l.trimStart().startsWith('#'))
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

const SUBJECT_ECO_BG = 'a3daa115-9471-45d0-a337-e2b52a0c18e1' // « ECONOMIE », bac_bg
const LEVEL = 'bac_bg'

/* ── Contrôle de forme, avant toute lecture en base ─────────────────────── */
for (const quiz of QUIZZES) {
  quiz.questions.forEach((q, i) => {
    const where = `« ${quiz.title} », question ${i + 1}`
    if (!q.prompt?.trim()) throw new Error(`${where} : énoncé vide.`)
    if (!Array.isArray(q.options) || q.options.length !== 4) throw new Error(`${where} : 4 propositions attendues.`)
    if (new Set(q.options.map((o) => o.trim().toLowerCase())).size !== 4) throw new Error(`${where} : propositions en double.`)
    if (!Number.isInteger(q.correct_index) || q.correct_index < 0 || q.correct_index > 3) throw new Error(`${where} : correct_index hors bornes.`)
    if (!q.explanation?.trim()) throw new Error(`${where} : explication manquante.`)
    if (/\$|\*\*/.test(q.prompt + q.options.join('') + q.explanation)) throw new Error(`${where} : LaTeX ou Markdown interdit (texte natif sur mobile).`)
  })
  const spread = [0, 1, 2, 3].map((k) => quiz.questions.filter((q) => q.correct_index === k).length)
  console.log(`✓ ${quiz.title} : ${quiz.questions.length} questions, bonnes réponses en A/B/C/D = ${spread.join('/')}`)
}

/* ── Installation ───────────────────────────────────────────────────────── */
for (const quiz of QUIZZES) {
  const fullTitle = `QCM — ${quiz.title}`
  const [chapter] = await sb(`/chapters?select=id,title,subject_id&id=eq.${quiz.chapter}`)
  if (!chapter) throw new Error(`Chapitre ${quiz.chapter} introuvable.`)
  if (chapter.subject_id !== SUBJECT_ECO_BG) throw new Error(`Le chapitre ${quiz.chapter} n'appartient pas à ÉCONOMIE ${LEVEL}. Abandon.`)
  if (chapter.title.trim() !== quiz.title.trim()) throw new Error(`Chapitre ${quiz.chapter} : titre « ${chapter.title} » ≠ « ${quiz.title} ».`)
  console.log(`\n■ ${chapter.title}`)

  const already = await sb(`/quizzes?select=id,title&chapter_id=eq.${quiz.chapter}`)
  if (already.length && !REPLACE) {
    console.log(`  déjà un QCM : « ${already[0].title} » (${already[0].id}) — rien à faire (--replace pour réécrire).`)
    continue
  }
  if (already.length) {
    // Les réponses déjà données par un élève pointent sur les questions actuelles.
    const attempts = await sb(`/quiz_attempts?select=id&quiz_id=eq.${already[0].id}&limit=1`)
    if (attempts.length) throw new Error(`« ${already[0].title} » a déjà été passé par au moins un élève : réécriture refusée.`)
  }

  if (DRY_RUN) {
    console.log(`  [dry-run] ${already.length ? 'réécriture' : 'création'} de « ${fullTitle} » (${quiz.questions.length} questions, ${quiz.time_limit_sec} s)`)
    quiz.questions.forEach((q, i) => {
      console.log(`  ${i + 1}. ${q.prompt}`)
      q.options.forEach((o, j) => console.log(`     ${j === q.correct_index ? '✓' : ' '} ${String.fromCharCode(65 + j)}. ${o}`))
    })
    continue
  }

  let quizId
  if (already.length) {
    quizId = already[0].id
    await sb(`/quiz_questions?quiz_id=eq.${quizId}`, { method: 'DELETE' })
    await sb(`/quizzes?id=eq.${quizId}`, {
      method: 'PATCH',
      body: JSON.stringify({ title: fullTitle, time_limit_sec: quiz.time_limit_sec, is_premium: false }),
    })
    console.log(`  anciennes questions supprimées (${quizId})`)
  } else {
    const [created] = await sb('/quizzes', {
      method: 'POST',
      body: JSON.stringify({
        subject_id: SUBJECT_ECO_BG, chapter_id: quiz.chapter, title: fullTitle,
        level: LEVEL, time_limit_sec: quiz.time_limit_sec, is_premium: false,
      }),
    })
    quizId = created.id
    console.log(`  QCM créé : ${quizId}`)
  }
  const inserted = await sb('/quiz_questions', {
    method: 'POST',
    body: JSON.stringify(quiz.questions.map((q, i) => ({
      quiz_id: quizId, position: i + 1, prompt: q.prompt, options: q.options,
      correct_index: q.correct_index, explanation: q.explanation,
    }))),
  })
  console.log(`  ${inserted.length} questions insérées`)
}

console.log(DRY_RUN ? '\nDry-run terminé — aucune écriture.' : '\nTerminé.')
