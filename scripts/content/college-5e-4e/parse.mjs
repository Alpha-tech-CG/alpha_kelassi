/**
 * Lit les cours de 5e et 4e (sources/*.md, format du README-source) et les découpe :
 *  - une leçon (ou Unit) = un chapitre, avec une leçon de cours et ses exercices corrigés ;
 *  - un devoir de fin de trimestre = un chapitre « Devoir », exercices corrigés.
 * Histoire-Géographie est scindée en Histoire et Géographie, comme en 3e.
 */
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { MISSING_SOLUTIONS } from './specs.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))

export const FILES = [
  { file: 'francais', subject: 'Français' },
  { file: 'mathematiques', subject: 'Mathématiques' },
  { file: 'svt', subject: 'SVT' },
  { file: 'physique-chimie', subject: 'Physique-Chimie' },
  { file: 'anglais', subject: 'Anglais' },
  { file: 'histoire-geographie', subject: 'Histoire-Géographie' },
]
export const LEVELS = { '6e': 'sixieme', '5e': 'cinquieme', '4e': 'quatrieme' }

/** Découpe un texte en blocs « ## titre » (niveau donné). */
function splitBy(text, re) {
  const out = []
  let cur = null
  for (const line of text.split('\n')) {
    const m = line.match(re)
    if (m) { cur = { title: m[1].trim(), lines: [] }; out.push(cur); continue }
    if (cur) cur.lines.push(line)
  }
  return out.map((b) => ({ title: b.title, body: b.lines.join('\n').trim() }))
}

/** « 1. … » en tête de ligne (liste numérotée, éventuellement sur plusieurs lignes). */
function numbered(body) {
  const items = []
  for (const line of body.split('\n')) {
    const m = line.match(/^(\d+)\.\s+(.*)$/)
    if (m) items.push({ n: Number(m[1]), text: m[2] })
    else if (items.length && line.trim()) items[items.length - 1].text += '\n' + line
  }
  return items
}

function parseLesson(title, body, ctx) {
  const dur = body.match(/^\*Durée : ([^*]+)\*/m)?.[1]
  const secs = Object.fromEntries(splitBy(body, /^### (.+)$/).map((s) => [s.title, s.body]))
  const need = ['Situation de départ', 'Objectifs', 'Je retiens', "Je m'exerce", "Situation d'évaluation", 'Corrigés']
  for (const k of need) if (!(k in secs)) throw new Error(`${ctx} « ${title} » : section « ${k} » absente`)

  // Corrigés : liste numérotée, puis **Évaluation :** et **Situation de départ :**
  const cor = secs['Corrigés']
  const evalIdx = cor.search(/^\*\*Évaluation :\*\*/m)
  const sitIdx = cor.search(/^\*\*Situation de départ :\*\*/m)
  if (evalIdx < 0 || sitIdx < 0) throw new Error(`${ctx} « ${title} » : corrigé d'évaluation ou de situation absent`)
  const answers = numbered(cor.slice(0, evalIdx))
  const evalAnswer = cor.slice(evalIdx, sitIdx).replace(/^\*\*Évaluation :\*\*\s*/, '').trim()
  const sitAnswer = cor.slice(sitIdx).replace(/^\*\*Situation de départ :\*\*\s*/, '').trim()

  const questions = numbered(secs["Je m'exerce"])
  const byN = new Map(answers.map((a) => [a.n, a.text]))
  const exercises = questions.map((q, i) => ({
    title: `Exercice ${q.n}`,
    statement: q.text.trim(),
    // Corrigé absent de la source (construction, schéma) : fourni par specs.mjs (MISSING_SOLUTIONS).
    solution: (byN.get(q.n) ?? MISSING_SOLUTIONS[`${ctx}#${title.match(/\d+/)[0]}#${q.n}`] ?? (() => { throw new Error(`${ctx} « ${title} » : pas de corrigé pour l'exercice ${q.n}`) })()).trim(),
    difficulty: i < 2 ? 1 : 2,
    order_index: i,
  }))
  const ev = secs["Situation d'évaluation"]
  exercises.push({ title: "Situation d'évaluation", statement: ev.trim(), solution: evalAnswer, difficulty: 3, order_index: exercises.length })

  return {
    kind: 'lecon',
    duration: dur,
    situation: secs['Situation de départ'],
    objectifs: secs['Objectifs'],
    observe: secs["J'observe"] ?? secs['Je découvre'],
    retiens: secs['Je retiens'],
    situationAnswer: sitAnswer,
    exercises,
  }
}

function parseDevoir(title, body, ctx) {
  const dur = body.match(/^\*Durée : ([^*]+)\*/m)?.[1]
  const corIdx = body.search(/^\*\*Corrigé :\*\*/m)
  if (corIdx < 0) throw new Error(`${ctx} « ${title} » : corrigé absent`)
  const sujet = body.slice(0, corIdx).replace(/^\*Durée : [^*]+\*\s*/, '').trim()
  const corrige = body.slice(corIdx).replace(/^\*\*Corrigé :\*\*\s*/, '').trim()

  // Énoncés : **Exercice N …** (ou Exercise N) ; ce qui précède le 1er = support commun (texte…).
  const parts = sujet.split(/^(?=\*\*Exerci[cs]e \d+)/m)
  const support = /^\*\*Exerci[cs]e \d+/.test(parts[0]) ? '' : parts.shift().trim()
  const statements = parts.map((p) => {
    const head = p.match(/^\*\*(Exerci[cs]e (\d+)[^*]*)\*\*/)
    return { n: Number(head[2]), heading: head[1].trim(), text: p.slice(head[0].length).trim() }
  })
  // Corrigé : une ligne par exercice, « Exercice N : » (la 1re ligne peut ne pas l'avoir).
  const sols = {}
  let cur = null
  for (const line of corrige.split('\n')) {
    const m = line.match(/^Exerci[cs]e (\d+)\s*:\s*(.*)$/)
    if (m) { cur = Number(m[1]); sols[cur] = m[2]; continue }
    if (!line.trim()) continue
    if (cur == null) { cur = 1; sols[1] = line; continue }
    sols[cur] += '\n' + line
  }
  const exercises = statements.map((s, i) => {
    if (!sols[s.n]) throw new Error(`${ctx} « ${title} » : pas de corrigé pour l'exercice ${s.n}`)
    return {
      title: s.heading.replace(/\s+/g, ' '),
      statement: (support ? `${support}\n\n` : '') + s.text,
      solution: sols[s.n].trim(),
      difficulty: 2,
      order_index: i,
    }
  })
  return { kind: 'devoir', duration: dur, support, statements, exercises }
}

/** Tous les chapitres d'une matière d'une classe, dans l'ordre. */
export function parseFile(classe, file) {
  const md = readFileSync(join(__dirname, 'sources', `${file}-${classe}.md`), 'utf8').replace(/\r\n/g, '\n')
  const terms = splitBy(md, /^# ((?:Trimestre|Term) \d+)$/)
  const chapters = []
  for (const [ti, term] of terms.entries()) {
    for (const b of splitBy(term.body, /^## (.+)$/)) {
      const ctx = `${file}-${classe}`
      if (/^(Devoir|Test|Examen)/.test(b.title)) {
        chapters.push({ term: ti + 1, rawTitle: b.title, ...parseDevoir(b.title, b.body, ctx) })
      } else {
        const m = b.title.match(/^(Leçon|Unit) (\d+) — (.+)$/)
        if (!m) throw new Error(`${ctx} : titre inattendu « ${b.title} »`)
        chapters.push({ term: ti + 1, rawTitle: b.title, num: Number(m[2]), name: m[3].trim(), ...parseLesson(b.title, b.body, ctx) })
      }
    }
  }
  return chapters
}
