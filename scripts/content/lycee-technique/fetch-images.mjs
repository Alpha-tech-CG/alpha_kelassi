/**
 * Télécharge les images de images-sources.mjs depuis Wikimedia Commons (licence + auteur relus
 * dans les métadonnées), les réduit (960 px max, JPEG), les dépose dans le bucket course-images
 * (dossier lycee-technique/) et écrit images.json (clé → url, légende, crédit).
 *
 * Commons limite fortement le débit : une requête toutes les quelques secondes, et l'on respecte
 * le délai Retry-After en cas de refus (HTTP 429). Les fichiers sont gardés dans cache/ (gitignoré)
 * pour ne jamais les retélécharger.
 *
 * Usage : node scripts/content/lycee-technique/fetch-images.mjs [--upload] [clé…]
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs'
import { createRequire } from 'module'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { SOURCES } from './images-sources.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..', '..', '..')
const require = createRequire(import.meta.url)
// sharp n'est installé que dans le checkout principal (pnpm) : on le cherche aux deux endroits
const sharpPath = [join(ROOT, 'node_modules', '.pnpm', 'sharp@0.34.5', 'node_modules', 'sharp'), 'D:/alpha-kelassi-new/node_modules/.pnpm/sharp@0.34.5/node_modules/sharp'].find(existsSync)
const sharp = require(sharpPath)
const env = Object.fromEntries(readFileSync(join(ROOT, 'apps', 'web', '.env.local'), 'utf-8').split(/\r?\n/).filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] }))
const URL = env.NEXT_PUBLIC_SUPABASE_URL, KEY = env.SUPABASE_SERVICE_ROLE_KEY
const upload = process.argv.includes('--upload')
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const UA = { 'User-Agent': 'CoursEducatifBot/1.0 (usage pedagogique)' }
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const cache = join(__dirname, 'cache')
mkdirSync(cache, { recursive: true })
const LICENCES = /^(public domain|cc0|cc by(-sa)? \d)/i

async function politeFetch(url) {
  for (let i = 0; i < 10; i++) {
    const r = await fetch(url, { headers: UA })
    if (r.status !== 429 && r.status !== 503) return r
    await r.arrayBuffer().catch(() => {})
    const after = Number(r.headers.get('retry-after')) || 30 * (i + 1)
    console.log(`  HTTP ${r.status}, nouvel essai dans ${after + 5} s`)
    await wait((after + 5) * 1000)
  }
  throw new Error(`Commons refuse toujours : ${url}`)
}

async function meta(title) {
  const r = await politeFetch('https://commons.wikimedia.org/w/api.php?format=json&' + new URLSearchParams({ action: 'query', titles: title, prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '960' }))
  const p = Object.values((await r.json()).query.pages)[0]
  const ii = p.imageinfo?.[0]
  if (!ii) throw new Error(`Introuvable sur Commons : ${title}`)
  const m = ii.extmetadata ?? {}
  const strip = (h) => (h?.value ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
  return { url: ii.thumburl ?? ii.url, page: ii.descriptionurl, license: strip(m.LicenseShortName) || 'voir la page', author: strip(m.Artist).slice(0, 80) || 'auteur inconnu' }
}

const outFile = join(__dirname, 'images.json')
const out = existsSync(outFile) ? JSON.parse(readFileSync(outFile, 'utf8')) : {}
for (const [key, s] of Object.entries(SOURCES)) {
  if (only.length && !only.includes(key)) continue
  const bin = join(cache, `${key}.bin`), mf = join(cache, `${key}.json`)
  let info
  if (existsSync(bin) && existsSync(mf)) info = JSON.parse(readFileSync(mf, 'utf8'))
  else {
    info = await meta(s.file)
    if (!LICENCES.test(info.license)) throw new Error(`${key} : licence non retenue (${info.license})`)
    await wait(3000)
    const r = await politeFetch(info.url)
    if (!r.ok) throw new Error(`${key} : HTTP ${r.status}`)
    writeFileSync(bin, Buffer.from(await r.arrayBuffer()))
    writeFileSync(mf, JSON.stringify(info))
    await wait(4000)
  }
  const img = await sharp(readFileSync(bin), { density: 150 }).resize({ width: 960, height: 900, fit: 'inside', withoutEnlargement: true }).flatten({ background: '#ffffff' }).jpeg({ quality: 82 }).toBuffer()
  const path = `lycee-technique/${key}.jpg`
  if (upload) {
    const res = await fetch(`${URL}/storage/v1/object/course-images/${path}`, { method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'image/jpeg', 'x-upsert': 'true' }, body: img })
    if (!res.ok) throw new Error(`${path} -> ${res.status} ${await res.text()}`)
  }
  const author = /^(auteur inconnu|(unknown author)+|anonymous|anonyme)$/i.test(info.author.replace(/\s+/g, ' ').replace(/(Unknown author)\s*\1/i, '$1')) ? 'auteur inconnu' : info.author
  out[key] = {
    url: `${URL}/storage/v1/object/public/course-images/${path}?v=1`,
    caption: s.caption,
    credit: `<small>Image : ${author} — ${info.license}, via [Wikimedia Commons](${info.page})</small>`,
  }
  console.log(`${key} : ${Math.round(img.length / 1024)} Ko, ${info.license} — ${author}${upload ? ' (en ligne)' : ''}`)
}
writeFileSync(outFile, JSON.stringify(out, null, 1))
console.log(`${Object.keys(out).length} images → images.json`)
