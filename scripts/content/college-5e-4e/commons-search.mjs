/**
 * Cherche des images libres sur Wikimedia Commons (outil d'aide au choix, rien n'est publié).
 * Usage : node commons-search.mjs queries.txt   (une ligne « clé | requête »)
 * Affiche, pour chaque requête, les 6 premiers fichiers sous licence libre retenue.
 */
import { readFileSync } from 'fs'
const UA = { 'User-Agent': 'CoursEducatifBot/1.0 (usage pedagogique)' }
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const LICENCES = /^(public domain|cc0|cc by(-sa)? \d|pd)/i
const lines = readFileSync(process.argv[2], 'utf8').split(/\r?\n/).filter((l) => l.includes('|'))
for (const l of lines) {
  const [key, q] = l.split('|').map((s) => s.trim())
  const url = 'https://commons.wikimedia.org/w/api.php?format=json&' + new URLSearchParams({ action: 'query', generator: 'search', gsrsearch: `${q} filetype:bitmap|drawing`, gsrnamespace: '6', gsrlimit: '12', prop: 'imageinfo', iiprop: 'extmetadata|size' })
  let j
  for (let i = 0; i < 6; i++) {
    const r = await fetch(url, { headers: UA })
    if (r.status === 429) { await wait(20000); continue }
    j = await r.json(); break
  }
  const pages = Object.values(j?.query?.pages ?? {}).sort((a, b) => a.index - b.index)
  const ok = pages.map((p) => ({ title: p.title, lic: p.imageinfo?.[0]?.extmetadata?.LicenseShortName?.value ?? '?', w: p.imageinfo?.[0]?.width, h: p.imageinfo?.[0]?.height }))
    .filter((p) => LICENCES.test(p.lic) && p.w >= 400).slice(0, 6)
  console.log(`\n## ${key} (${q})`)
  for (const p of ok) console.log(`  ${p.title}  [${p.lic}] ${p.w}x${p.h}`)
  await wait(800)
}
