/**
 * Contrôle hors-ligne des cours de Physique 3e avant publication :
 *  - chaque fichier a sa balise <!-- chapter: … --> ;
 *  - les figures {{fig:nom}} existent dans figures.mjs ;
 *  - splitExercises() s'exécute sans erreur (titres d'exercices uniques, etc.) ;
 *  - toutes les formules $...$ et $$...$$ sont acceptées par KaTeX.
 *
 * Usage : node scripts/content/physique-3e/validate.mjs
 */
import { readFileSync, readdirSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { createRequire } from 'module'
import { splitExercises } from '../../lib/exercises.mjs'
import { FIGURES } from './figures.mjs'

const require = createRequire(import.meta.url)
const katex = require(require.resolve('katex', { paths: [join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'apps', 'web', 'node_modules')] }))
const __dirname = dirname(fileURLToPath(import.meta.url))

/** Extrait les formules $$…$$ (bloc) puis $…$ (en ligne) d'un texte. */
function mathSegments(text) {
  const segs = []
  let t = text.replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => { segs.push({ display: true, src: m }); return ' ' })
  t = t.replace(/(?<!\\)\$([^\n$]+?)(?<!\\)\$/g, (_, m) => { segs.push({ display: false, src: m }); return ' ' })
  return segs
}

let errors = 0, formulas = 0, figuresUsed = new Set()
const files = readdirSync(join(__dirname, 'lecons')).filter((f) => f.endsWith('.md')).sort()
if (!files.length) { console.log('Aucun fichier dans lecons/'); process.exit(0) }

for (const file of files) {
  const raw = readFileSync(join(__dirname, 'lecons', file), 'utf-8')
  const problems = []
  const mTitle = raw.match(/^<!--\s*chapter:\s*(.+?)\s*-->/m)
  if (!mTitle) problems.push('pas de balise <!-- chapter: … -->')

  // Figures
  for (const m of raw.matchAll(/\{\{fig:([a-z0-9-]+)(?:\|[^}]*)?\}\}/g)) {
    if (!FIGURES[m[1]]) problems.push(`figure inconnue : ${m[1]}`)
    else figuresUsed.add(m[1])
  }

  // Corps → splitExercises
  let body = raw.replace(/^<!--[\s\S]*?-->\s*/, '').replace(/^#\s+.*\n/, '').trim()
  body = body.replace(/\{\{fig:[a-z0-9-]+(?:\|[^}]*)?\}\}/g, '![figure](x)')
  let parsed
  try { parsed = splitExercises(body) } catch (e) { problems.push(`splitExercises: ${e.message}`); parsed = { course: '', exercises: [] } }

  const texts = [parsed.course, ...parsed.exercises.flatMap((e) => [e.statement, e.solution])]
  for (const txt of texts) {
    for (const seg of mathSegments(txt)) {
      formulas++
      try { katex.renderToString(seg.src, { displayMode: seg.display, throwOnError: true }) }
      catch (e) { problems.push(`KaTeX (${seg.display ? '$$' : '$'}): "${seg.src.slice(0, 60)}" → ${e.message.split('\n')[0]}`) }
    }
  }

  if (problems.length) { errors += problems.length; console.log(`\n✗ ${file}`); for (const p of problems) console.log(`   - ${p}`) }
  else console.log(`✓ ${file}  (${parsed.exercises.length} exos, cours ${parsed.course.length}c)`)
}

const unused = Object.keys(FIGURES).filter((k) => !figuresUsed.has(k))
console.log(`\n${formulas} formules contrôlées, ${errors} problème(s).`)
if (unused.length) console.log(`Figures définies mais non utilisées : ${unused.join(', ')}`)
process.exit(errors ? 1 : 0)
