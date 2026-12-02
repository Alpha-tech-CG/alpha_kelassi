/**
 * Renomme les leçons et les chapitres d'un lot réécrit (export TITLES de specs/<lot>.mjs) :
 * titre et type de chaque leçon du groupe, titre des chapitres originaux et de leurs copies liées
 * (les copies reprennent aussi les titres de leçons via rpc sync_chapter_copies).
 *
 *   node scripts/content/lycee-technique/titles.mjs <lot> [--dry-run]
 */
import { readFileSync, readdirSync } from 'fs'
import { fileURLToPath, pathToFileURL } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const env = Object.fromEntries(readFileSync(join(__dirname, '..', '..', '..', 'apps', 'web', '.env.local'), 'utf-8').split(/\r?\n/).filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] }))
const URL = env.NEXT_PUBLIC_SUPABASE_URL, KEY = env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }
const [lot] = process.argv.slice(2)
const dry = process.argv.includes('--dry-run')

const { TITLES } = await import(pathToFileURL(join(__dirname, 'specs', `${lot}.mjs`)).href)
const backup = readdirSync(join(__dirname, 'backups')).filter((x) => x.startsWith(`${lot}-`)).sort()[0]
const groups = JSON.parse(readFileSync(join(__dirname, 'backups', backup), 'utf8'))
const patch = async (table, id, body) => {
  if (dry) return console.log('[essai]', table, id.slice(0, 8), JSON.stringify(body))
  const r = await fetch(`${URL}/rest/v1/${table}?id=eq.${id}`, { method: 'PATCH', headers: { ...H, Prefer: 'return=minimal' }, body: JSON.stringify(body) })
  if (!r.ok) throw new Error(`${table} ${id} -> ${r.status} ${await r.text()}`)
}

const chapters = new Set()
for (const g of groups) {
  const t = TITLES.lessons?.[g.id.slice(0, 8)]
  if (!t) continue
  for (const m of g.members) { await patch('lessons', m.id, { title: t[0], type: t[1] }); chapters.add(m.chapter_id) }
  console.log(`${g.id.slice(0, 8)} → ${t[0]} (${t[1]})`)
}
for (const [id, title] of Object.entries(TITLES.chapters ?? {})) {
  await patch('chapters', id, { title })
  const r = await fetch(`${URL}/rest/v1/chapters?source_chapter_id=eq.${id}&select=id`, { headers: H })
  for (const c of await r.json()) await patch('chapters', c.id, { title })
  chapters.add(id)
  console.log(`chapitre ${id.slice(0, 8)} → ${title}`)
}
if (!dry) for (const ch of chapters) {
  const r = await fetch(`${URL}/rest/v1/rpc/sync_chapter_copies`, { method: 'POST', headers: H, body: JSON.stringify({ p_chapter: ch }) })
  if (!r.ok) throw new Error(`synchro ${ch} -> ${r.status} ${await r.text()}`)
}
