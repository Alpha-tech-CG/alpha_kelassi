/**
 * Construit les chapitres de 5e et 4e au format des cours Cognix :
 *  - leçon de cours : encadré 🎯 situation de départ, objectifs, J'observe, Je retiens,
 *    encadré 💡 « retour à la situation » ; exemples en encadré ✏ ; images placées
 *    d'après specs.mjs (ILLUSTRATIONS) ;
 *  - exercices (Je m'exerce + situation d'évaluation) et devoirs : table exercises,
 *    corrigé ouvert à la demande (règle « exercices hors du cours »).
 * Écrit un aperçu de chaque leçon dans lecons/ et renvoie la liste des chapitres.
 *
 * Usage : node scripts/content/college-5e-4e/build.mjs   (aperçu + contrôles)
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { FILES, LEVELS, parseFile } from './parse.mjs'
import { ILLUSTRATIONS } from './specs.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const imagesFile = join(__dirname, 'images.json')
const IMAGES = existsSync(imagesFile) ? JSON.parse(readFileSync(imagesFile, 'utf8')) : {}
const usedImages = new Set()

const quote = (s) => s.trim().split('\n').map((l) => (l.trim() ? `> ${l}` : '>')).join('\n')
const callout = (title, body) => `> **${title}**\n>\n${quote(body)}`

/** Balise {{img:clé}} → image + légende + crédit. Clé inconnue : erreur (sauf aperçu sans images). */
export function renderImages(md, { strict = true } = {}) {
  return md.replace(/\{\{img:([a-z0-9-]+)(?:\|([^}]+))?\}\}/g, (_, key, cap) => {
    const im = IMAGES[key]
    if (!im) {
      if (strict) throw new Error(`Image inconnue : ${key}`)
      return `*[image ${key} à venir]*`
    }
    usedImages.add(key)
    const caption = (cap ?? im.caption).trim()
    return `![${caption.replace(/[[\]]/g, '')}](${im.url})\n\n*${caption}*${im.credit ? `  \n${im.credit}` : ''}`
  })
}

/** Paragraphe « *Exemple : …* » → encadré ✏ Exemple. */
function examples(md) {
  return md.split('\n\n').map((p) => {
    const m = p.match(/^\*Exemples? ?: ?([\s\S]+?)\*$/)
    return m && !m[1].includes('\n') ? callout('✏ Exemple', m[1].trim()) : p
  }).join('\n\n')
}

/** Insère les images d'une leçon : après le paragraphe qui contient `near`, sinon en fin de section. */
function place(sectionMd, imgs) {
  let md = sectionMd
  const atEnd = []
  for (const { img, near } of imgs) {
    const tag = `{{img:${img}}}`
    if (!near) { atEnd.push(tag); continue }
    const blocks = md.split('\n\n')
    const i = blocks.findIndex((b) => b.includes(near))
    if (i < 0) throw new Error(`Ancre introuvable « ${near} » pour ${img}`)
    // une liste ou un tableau dont une ligne contient l'ancre : on place l'image après le bloc entier
    blocks.splice(i + 1, 0, tag)
    md = blocks.join('\n\n')
  }
  return [md, ...atEnd].join('\n\n')
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const cleanTitle = (s) => cap(s.replace(/\*/g, '').replace(/^(Histoire|Géographie) : /, '').trim())
/**
 * Les listes et tableaux collés au texte qui précède ne sont pas reconnus en Markdown strict ;
 * une ligne d'exemple en italique collée sous une liste ou un paragraphe devient un paragraphe.
 */
function tidy(s) {
  const isItem = (l) => /^\s*(- |\d+\. |\|)/.test(l)
  const lines = s.split('\n'), out = []
  for (const [i, l] of lines.entries()) {
    const prev = out[out.length - 1]
    if (i > 0 && prev?.trim()) {
      if (isItem(l) && !isItem(prev)) out.push('')
      else if (prev.trim().startsWith('|') && l.trim() && !isItem(l)) out.push('')
      else if (/^\*[^*]/.test(l)) out.push('')
    }
    out.push(l)
  }
  return out.join('\n')
}

function lessonCourse(ch, key, opts) {
  const ill = ILLUSTRATIONS[key] ?? []
  const inObs = ill.filter((x) => x.section === 'observe')
  const inRet = ill.filter((x) => x.section !== 'observe' && x.section !== 'situation')
  const inSit = ill.filter((x) => x.section === 'situation')
  const parts = []
  parts.push(callout('🎯 Situation de départ', ch.situation))
  if (inSit.length) parts.push(inSit.map((x) => `{{img:${x.img}}}`).join('\n\n'))
  parts.push(`## Objectifs\n\n${tidy(ch.objectifs)}`)
  if (ch.observe) parts.push(`## J'observe\n\n${place(examples(tidy(ch.observe)), inObs)}`)
  parts.push(`## Je retiens\n\n${place(examples(tidy(ch.retiens)), inRet)}`)
  parts.push(callout('💡 Retour à la situation de départ', cap(ch.situationAnswer)))
  const n = ch.exercises.length - 1
  parts.push(callout('✏ À toi de jouer', `${n} exercices corrigés et une situation d'évaluation t'attendent dans les **Exercices**, en bas de la page. Écris ta réponse avant d'ouvrir le corrigé.`))
  return renderImages(parts.join('\n\n'), opts) + '\n'
}

function devoirCourse(ch, lessons, opts) {
  const parts = []
  const scope = lessons.map((l) => `- ${l}`).join('\n')
  parts.push(callout('🎯 Le devoir', `${ch.duration ? `Durée : ${ch.duration}. ` : ''}Il reprend les leçons du trimestre :\n\n${scope}`))
  parts.push(`## Comment t'organiser\n\n- Lis tout le sujet avant de commencer et repère les points de chaque exercice.\n- Commence par l'exercice où tu te sens le plus à l'aise.\n- Garde 10 minutes à la fin pour te relire.\n- Le corrigé de chaque exercice est dans les **Exercices**, en bas de la page : ouvre-le seulement après avoir écrit ta réponse.`)
  const sujet = [ch.support ? tidy(ch.support) : '', ...ch.statements.map((s) => `### ${s.heading}\n\n${tidy(s.text)}`)].filter(Boolean).join('\n\n')
  parts.push(`## Le sujet\n\n${sujet}`)
  return renderImages(parts.join('\n\n'), opts) + '\n'
}

/** Chapitres prêts à publier, par classe et matière (HG scindée en Histoire et Géographie). */
export function buildAll(opts = {}) {
  const out = []
  for (const [classe, level] of Object.entries(LEVELS)) {
    for (const { file, subject } of FILES) {
      if (opts.onlyFile && file !== opts.onlyFile) continue
      if (!existsSync(join(__dirname, 'sources', `${file}-${classe}.md`))) continue
      const chapters = parseFile(classe, file)
      const subjects = file === 'histoire-geographie' ? ['Histoire', 'Géographie'] : [subject]
      for (const subj of subjects) {
        const list = []
        let termLessons = []
        for (const ch of chapters) {
          if (ch.kind === 'lecon') {
            if (subjects.length > 1 && !ch.name.startsWith(subj)) continue
            const key = `${classe}/${file}/${ch.num}`
            const title = file === 'anglais' ? `Unit ${ch.num} — ${cleanTitle(ch.name)}` : cleanTitle(ch.name)
            termLessons.push(title)
            list.push({
              key, title,
              description: ch.objectifs.split('\n')[0].replace(/^- /, '').replace(/\*/g, '').trim(),
              course: lessonCourse(ch, key, opts),
              exercises: ch.exercises.map((e) => ({ ...e, statement: renderImages(tidy(e.statement), opts), solution: renderImages(tidy(e.solution), opts) })),
            })
          } else {
            let d = ch
            if (subjects.length > 1) {
              // devoir d'histoire-géographie : exercice 1 = histoire, exercice 2 = géographie
              const keep = (s) => s.heading.includes(subj)
              const idx = ch.statements.map((s, i) => (keep(s) ? i : -1)).filter((i) => i >= 0)
              if (!idx.length) throw new Error(`Devoir HG ${classe} sans exercice de ${subj}`)
              d = { ...ch, statements: idx.map((i) => ch.statements[i]), exercises: idx.map((i, k) => ({ ...ch.exercises[i], order_index: k })) }
            }
            const title = ch.rawTitle.replace(/^Test — /, 'Test — ')
            list.push({
              key: `${classe}/${file}/devoir-${ch.term}-${subj}`, title,
              description: `Devoir corrigé${d.duration ? ` (${d.duration.replace(/ —.*/, '')})` : ''} sur les leçons du trimestre ${ch.term}.`,
              course: devoirCourse(d, termLessons, opts),
              exercises: d.exercises.map((e) => ({ ...e, statement: renderImages(tidy(e.statement), opts), solution: renderImages(tidy(e.solution), opts) })),
              devoir: true,
            })
            termLessons = []
          }
        }
        out.push({ classe, level, subject: subj, chapters: list })
      }
    }
  }
  return out
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const all = buildAll({ strict: false })
  const dir = join(__dirname, 'lecons')
  mkdirSync(dir, { recursive: true })
  let n = 0, ex = 0, missing = new Set()
  for (const s of all) {
    for (const [i, ch] of s.chapters.entries()) {
      const slug = `${s.classe}-${s.subject.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]+/g, '-')}-${String(i + 1).padStart(2, '0')}`
      const exMd = ch.exercises.map((e) => `### ${e.title}\n\n${e.statement}\n\n**Corrigé**\n\n${e.solution}`).join('\n\n')
      writeFileSync(join(dir, `${slug}.md`), `# ${ch.title}\n\n${ch.course}\n\n---\n# EXERCICES\n\n${exMd}\n`)
      for (const m of (ch.course + exMd).matchAll(/\*\[image ([a-z0-9-]+) à venir\]\*/g)) missing.add(m[1])
      n++; ex += ch.exercises.length
    }
    console.log(`${s.classe} ${s.subject} : ${s.chapters.length} chapitres`)
  }
  const ill = Object.values(ILLUSTRATIONS).flat().length
  console.log(`${n} chapitres, ${ex} exercices ; ${ill} illustrations prévues, ${usedImages.size} images prêtes, ${missing.size} manquantes`)
  if (missing.size) console.log('Manquantes :', [...missing].join(' '))
}
