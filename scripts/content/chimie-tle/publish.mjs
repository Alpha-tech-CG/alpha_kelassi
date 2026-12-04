/**
 * Publie les leçons de Chimie Tle C remises en forme (lecons/*.md) et recopie
 * automatiquement dans la Tle D (copies liées, rpc sync_chapter_copies).
 * Les marqueurs {{fig:clé|légende}} deviennent l'image (figures.json) + sa légende.
 *
 * Usage :
 *   node scripts/content/chimie-tle/publish.mjs c2-l0 [c1-l0 …]   → publie ces fichiers
 *   node scripts/content/chimie-tle/publish.mjs --dry c2-l0        → affiche le résultat sans écrire
 * Sauvegarde préalable : export.mjs (backups/chimie-tle-cd-*.json).
 */
import { readFileSync, readdirSync } from 'fs'
import { encadrer } from '../reformat/encadrer.mjs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const env = Object.fromEntries(readFileSync(join(__dirname, '..', '..', '..', 'apps', 'web', '.env.local'), 'utf-8').split('\n').filter(l => l.includes('=') && !l.startsWith('#')).map(l => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] }))
const URL = env.NEXT_PUBLIC_SUPABASE_URL, KEY = env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }

const args = process.argv.slice(2)
const dry = args.includes('--dry')
const names = args.filter((a) => !a.startsWith('--'))
if (!names.length) throw new Error('Indique au moins un fichier (ex. c2-l0)')

const figures = JSON.parse(readFileSync(join(__dirname, 'figures.json'), 'utf8'))
const backups = readdirSync(join(__dirname, 'backups')).filter((f) => f.startsWith('chimie-tle-cd-')).sort()
const backup = JSON.parse(readFileSync(join(__dirname, 'backups', backups[0]), 'utf8')) // la plus ancienne = état d'origine
const index = {}
for (const c of backup.bac_c) for (const l of c.lessons) index[`c${c.order_index + 1}-l${l.order_index}`] = { lesson: l.id, chapter: c.id }

const render = (md) => encadrer(md.replace(/\{\{fig:([\w-]+)\|([^}]+)\}\}/g, (_, key, caption) => {
  if (!figures[key]) throw new Error(`Figure inconnue : ${key}`)
  return `![${caption}](${figures[key]})\n\n*${caption}*`
}).replace(/\n{3,}/g, '\n\n').trim() + '\n')

const chapters = new Set()
for (const name of names) {
  const target = index[name]
  if (!target) throw new Error(`Fichier inconnu : ${name}`)
  const content = render(readFileSync(join(__dirname, 'lecons', `${name}.md`), 'utf8'))
  if (/\{\{fig:/.test(content)) throw new Error(`${name} : marqueur de figure mal formé`)
  if (dry) { console.log(content); continue }
  const r = await fetch(`${URL}/rest/v1/lessons?id=eq.${target.lesson}`, { method: 'PATCH', headers: { ...H, Prefer: 'return=minimal' }, body: JSON.stringify({ content }) })
  if (!r.ok) throw new Error(`${name} -> ${r.status} ${await r.text()}`)
  chapters.add(target.chapter)
  console.log(`${name} publié (${content.length} car.)`)
}
for (const ch of chapters) {
  const r = await fetch(`${URL}/rest/v1/rpc/sync_chapter_copies`, { method: 'POST', headers: H, body: JSON.stringify({ p_chapter: ch }) })
  if (!r.ok) throw new Error(`synchro ${ch} -> ${r.status} ${await r.text()}`)
  console.log(`chapitre ${ch} : ${await r.text()} copie(s) synchronisée(s)`)
}
