/**
 * Remise en forme de leçons importées (titres, restes d'import, tableaux), par lot.
 *
 *   node scripts/content/reformat/reformat.mjs export  <lot> <lessonId…>   sauvegarde + lot.json
 *   node scripts/content/reformat/reformat.mjs build   <lot>               lecons/<lot>/<id8>.md
 *   node scripts/content/reformat/reformat.mjs publish <lot> [id8…]        écrit en base (+ synchro des copies liées)
 *
 * build part TOUJOURS du contenu d'origine (backups/<lot>-*.json, le plus ancien) :
 *  1. corrections ciblées de specs/<lot>.mjs : { [id8]: [[ancienTexte, nouveauTexte], …] } (texte exact) ;
 *  2. règles automatiques : restes d'import (« Voici la transcription… ») supprimés, lignes
 *     « I- Titre » → ## , « 1- Titre » → ### , « a- Titre » → gras, « Introduction / Conclusion »
 *     → ## , puces ♣︎ → gras ; lignes vides réduites. Une ligne déjà titrée (#) est renumérotée
 *     selon les mêmes règles pour rester homogène.
 * Le texte n'est pas réécrit : seule la présentation change.
 */
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'fs'
import { encadrer } from './encadrer.mjs'
import { fileURLToPath, pathToFileURL } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const env = Object.fromEntries(readFileSync(join(__dirname, '..', '..', '..', 'apps', 'web', '.env.local'), 'utf-8').split(/\r?\n/).filter(l => l.includes('=') && !l.startsWith('#')).map(l => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] }))
const URL = env.NEXT_PUBLIC_SUPABASE_URL, KEY = env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }
const get = async (p) => { const r = await fetch(`${URL}/rest/v1/${p}`, { headers: H }); if (!r.ok) throw new Error(`${p} -> ${r.status} ${await r.text()}`); return r.json() }

const [cmd, lot, ...rest] = process.argv.slice(2)
if (!cmd || !lot) throw new Error('Usage : reformat.mjs export|build|publish <lot> …')
mkdirSync(join(__dirname, 'backups'), { recursive: true })
const backupOf = () => {
  const f = readdirSync(join(__dirname, 'backups')).filter((x) => x.startsWith(`${lot}-`)).sort()[0]
  if (!f) throw new Error(`Pas de sauvegarde pour ${lot} : lance export d'abord`)
  return JSON.parse(readFileSync(join(__dirname, 'backups', f), 'utf8'))
}

// ---------- règles automatiques ----------
const ROMAN = '(?:I{1,3}|IV|VI{0,3}|IX|X)'
const OCR = /^(?:Voici\s+(?:le|la|l['’])\s*(?:texte|transcription|extraction)|Voici l['’]extraction|Voici la transcription)/i
// Exercices : après « Application », « Exercice n » ou « Solution », les lignes numérotées
// sont des questions (texte normal) ou des étapes de solution (gras), pas des titres.
// Une ligne déjà titrée (# …) dans le contenu ou la spec referme ce mode.
function autoRules(md, { exercise = false } = {}) {
  const out = []
  let mode = exercise ? 'q' : null // null | 'q' | 's' ; une leçon d'exercices reste en 'q'
  for (let raw of md.split('\n')) {
    let s = raw.replace(/\s+$/, '').replace(/^ {1,2}(?=\S)/, '')
    s = s.replace(/\s*\.?\s*Voici la\s*$/, '') // « …congolaise.Voici la » (reste collé)
    const forced = /^#{2,4}\s/.test(s.trim())
    if (forced) { mode = null; out.push('', s.trim(), ''); continue }
    const t = s.trim().replace(/^#{1,4}\s*/, '').replace(/^\*\*(.+)\*\*$/, '$1').trim()
    if (OCR.test(t)) continue
    let m
    if (!forced && (m = /^(Exercices? d['’]applications?|Applications?|Exercice\s*:?\s*(\d+)|EXO\s*(\d+))\s*:?\s*(.*)$/i.exec(t))) {
      const n = m[2] ?? m[3]
      out.push('', n ? `#### Exercice ${n}` : /^Exercices/i.test(m[1]) ? "### Exercices d'application" : '#### Application', '')
      if (m[4]) out.push(m[4])
      mode = 'q'; continue
    }
    if (!forced && (m = /^(?:Solutions?|Corrigé)\s*:?\s*(\d*)\s*:?\s*(.*)$/i.exec(t)) && t.length < 60) {
      out.push('', m[1] ? `**Solution de l'exercice ${m[1]}**` : '**Solution**', '')
      if (m[2]) out.push(m[2])
      mode = 's'; continue
    }
    if (mode && !forced && new RegExp(`^${ROMAN}\\s*[-–.)]`).test(t)) mode = exercise ? 'q' : null
    if (mode && !forced && (m = /^(\d{1,2}|[a-h])\s*(?:[-–)/]\s*)+(.+)$/.exec(t))) {
      const lab = /^\d/.test(m[1]) ? `${m[1]}.` : `${m[1]})`
      const body = m[2].trim()
      if (mode === 'q') out.push('', `${/^\d/.test(m[1]) ? '' : '   '}${lab} ${body}`, '')
      else {
        const [head, ...tail] = body.split(/\s*:\s+(?=\S)/)
        out.push('', `**${lab} ${head.replace(/[\s:]+$/, '')}**${tail.length ? '\n\n' + tail.join(' : ') : ''}`, '')
      }
      continue
    }
    // « I- 1- Titre » / « II- 2-1 - Titre » : sous-partie numérotée sous un chiffre romain
    if ((m = new RegExp(`^${ROMAN}\\s*[-–.)]\\s*(\\d{1,2}(?:\\s*-\\s*\\d{1,2})?)\\s*[-–)]\\s*(.{2,120})$`).exec(t))) {
      const num = m[1].replace(/\s+/g, '')
      out.push('', `${num.includes('-') ? '####' : '###'} ${num}) ${m[2].replace(/[\s.:]+$/, '')}`, ''); continue
    }
    if ((m = new RegExp(`^(${ROMAN})\\s*(?:[-–.)/]\\s*)+(.{2,140})$`).exec(t)) && !/[.;,]$/.test(m[2].replace(/\.\s*$/, '')) ) {
      out.push('', `## ${m[1]}- ${m[2].replace(/[\s.:]+$/, '')}`, ''); continue
    }
    if ((m = /^(\d{1,2}(?:[-.]\d{1,2})?)\s*(?:[-–)/]\s*)+([^\d\s].{1,110})$/.exec(t)) && !/[?;]$/.test(m[2]) && !/[.:]\s*\S/.test(m[2])) {
      const lvl = m[1].includes('-') || m[1].includes('.') ? '####' : '###'
      out.push('', `${lvl} ${m[1].replace('.', '-')}) ${m[2].replace(/[\s.:]+$/, '')}`, ''); continue
    }
    if ((m = /^([a-h])\s*(?:[-–)/]\s*)+([^\s].{1,100})$/.exec(t)) && !/[.:;?]\s*\S/.test(m[2]) && t.length < 100) {
      out.push('', `**${m[1]}) ${m[2].replace(/[\s.:]+$/, '')}**`, ''); continue
    }
    if (/^(Introduction|Conclusion)\s*:?\s*$/i.test(t)) { out.push('', `## ${t.replace(/\s*:?\s*$/, '')}`, ''); continue }
    if ((m = /^[♣•]︎?\s*(.+)$/.exec(t))) {
      const body = m[1].trim()
      const lab = /^([^:]{2,60}?)\s*:\s+(\S.*)$/.exec(body)
      if (lab) out.push(`- **${lab[1]} :** ${lab[2]}`)
      else if (body.length < 70 && t.startsWith('♣')) out.push('', `**${body.replace(/[\s.:]+$/, '')}**`, '')
      else out.push(`- ${body}`)
      continue
    }
    out.push(s)
  }
  // pas de gras imbriqué dans un titre ou un intitulé (« ### 6) **Mode** », « **a) **Le mode**** »)
  const clean = out.join('\n').split('\n').map((x) => {
    if (/^#{2,4} /.test(x)) return x.replace(/\*\*/g, '')
    const b = /^\*\*(.*)\*\*$/.exec(x)
    return b && b[1].includes('**') ? `**${b[1].replace(/\*\*/g, '')}**` : x
  })
  return clean.join('\n').replace(/\n[ \t]*\n(?:[ \t]*\n)+/g, '\n\n').trim() + '\n'
}

if (cmd === 'export') {
  const ids = rest
  const lessons = await get(`lessons?id=in.(${ids.join(',')})&select=id,title,content,chapter_id,order_index`)
  if (lessons.length !== ids.length) throw new Error(`${ids.length} id demandés, ${lessons.length} trouvés`)
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  writeFileSync(join(__dirname, 'backups', `${lot}-${stamp}.json`), JSON.stringify(lessons, null, 1))
  console.log(`${lessons.length} leçons sauvegardées → backups/${lot}-${stamp}.json`)
} else if (cmd === 'build') {
  const lessons = backupOf()
  const specFile = join(__dirname, 'specs', `${lot}.mjs`)
  const spec = existsSync(specFile) ? (await import(pathToFileURL(specFile).href)).default : {}
  mkdirSync(join(__dirname, 'lecons', lot), { recursive: true })
  for (const l of lessons) {
    const k = l.id.slice(0, 8)
    let md = l.content
    for (const [a, b] of spec[k] ?? []) {
      if (!md.includes(a)) throw new Error(`${k} (${l.title}) : texte introuvable → ${a.slice(0, 70)}`)
      md = md.replace(a, b)
    }
    md = autoRules(md, { exercise: /exerc|avalia|prepara|correc/i.test(l.title) || (spec.__exercise ?? []).includes(k) })
    const figures = JSON.parse(readFileSync(join(__dirname, '..', 'chimie-tle', 'figures.json'), 'utf8'))
    md = md.replace(/\{\{fig:([\w-]+)\|([^}]+)\}\}/g, (_, key, caption) => {
      if (!figures[key]) throw new Error(`Figure inconnue : ${key}`)
      return `![${caption}](${figures[key]})\n\n*${caption}*`
    })
    md = encadrer(md)
    writeFileSync(join(__dirname, 'lecons', lot, `${k}.md`), md)
    const heads = md.split('\n').filter((x) => /^#{2,4} /.test(x))
    console.log(`${k} ${l.title.slice(0, 60)} — ${heads.length} titres`)
    for (const h of heads) console.log('    ' + h.slice(0, 100))
  }
} else if (cmd === 'publish') {
  const lessons = backupOf()
  const chapters = new Set()
  for (const l of lessons) {
    const k = l.id.slice(0, 8)
    if (rest.length && !rest.includes(k)) continue
    const content = readFileSync(join(__dirname, 'lecons', lot, `${k}.md`), 'utf8')
    const r = await fetch(`${URL}/rest/v1/lessons?id=eq.${l.id}`, { method: 'PATCH', headers: { ...H, Prefer: 'return=minimal' }, body: JSON.stringify({ content }) })
    if (!r.ok) throw new Error(`${k} -> ${r.status} ${await r.text()}`)
    chapters.add(l.chapter_id)
    console.log(`${k} publié`)
  }
  for (const ch of chapters) {
    const r = await fetch(`${URL}/rest/v1/rpc/sync_chapter_copies`, { method: 'POST', headers: H, body: JSON.stringify({ p_chapter: ch }) })
    if (!r.ok) throw new Error(`synchro ${ch} -> ${r.status} ${await r.text()}`)
    const n = await r.text()
    if (n !== '0') console.log(`chapitre ${ch} : ${n} copie(s) synchronisée(s)`)
  }
}
