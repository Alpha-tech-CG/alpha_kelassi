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
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'fs'
import { createRequire } from 'module'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { SOURCES, PORTRAITS } from './images-sources.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..', '..', '..')
const require = createRequire(import.meta.url)
// sharp n'est installé que dans le checkout principal (pnpm) : on le cherche aux deux endroits
const sharpPath = [join(ROOT, 'node_modules', '.pnpm'), 'D:/alpha-kelassi-new/node_modules/.pnpm']
  .filter(existsSync)
  .flatMap((d) => readdirSync(d).filter((n) => n.startsWith('sharp@')).map((n) => join(d, n, 'node_modules', 'sharp')))
  .find(existsSync)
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
const authorOf = (info) => ((info = { ...info, author: info.author.replace(/[\u200B-\u200D\uFEFF]/g, '') }), /^(auteur inconnu|(unknown author)+|anonymous|anonyme)$/i.test(info.author.replace(/\s+/g, ' ').replace(/(Unknown author)\s*\1/i, '$1')) ? 'auteur inconnu' : info.author)

/** Fichier Commons en cache (cache/<clé>.bin + .json), téléchargé poliment s'il manque. */
async function getFile(key, file) {
  const bin = join(cache, `${key}.bin`), mf = join(cache, `${key}.json`)
  if (existsSync(bin) && existsSync(mf)) return { buf: readFileSync(bin), info: JSON.parse(readFileSync(mf, 'utf8')) }
  const info = await meta(file)
  if (!LICENCES.test(info.license)) throw new Error(`${key} : licence non retenue (${info.license})`)
  await wait(3000)
  const r = await politeFetch(info.url)
  if (!r.ok) throw new Error(`${key} : HTTP ${r.status}`)
  const buf = Buffer.from(await r.arrayBuffer())
  writeFileSync(bin, buf)
  writeFileSync(mf, JSON.stringify(info))
  await wait(4000)
  return { buf, info }
}

/** Planche : portraits côte à côte, le nom sous chacun (une seule image, crédits de chaque portrait). */
async function planche(names) {
  const W = 220, H = 270, PAD = 14, LABEL = 34
  const tiles = [], credits = []
  for (const n of names) {
    const p = PORTRAITS[n]
    if (!p) throw new Error(`Portrait inconnu : ${n}`)
    const { buf, info } = await getFile(`portrait-${n}`, p.file)
    tiles.push(await sharp(buf).resize(W, H, { fit: 'cover', position: 'top' }).toBuffer())
    credits.push(`[${p.name}](${info.page}) : ${authorOf(info)}, ${info.license}`)
  }
  const width = names.length * W + (names.length + 1) * PAD, height = H + LABEL + PAD * 2
  const labels = names.map((n, i) => `<text x="${PAD + i * (W + PAD) + W / 2}" y="${PAD + H + 24}" font-family="Arial, Helvetica, sans-serif" font-size="20" font-weight="bold" fill="#1f2937" text-anchor="middle">${PORTRAITS[n].name}</text>`).join('')
  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${labels}</svg>`)
  const img = await sharp({ create: { width, height, channels: 3, background: '#ffffff' } })
    .composite([...tiles.map((t, i) => ({ input: t, left: PAD + i * (W + PAD), top: PAD })), { input: svg, left: 0, top: 0 }])
    .jpeg({ quality: 84 }).toBuffer()
  return { img, credit: `<small>Portraits via Wikimedia Commons — ${credits.join(' ; ')}</small>` }
}

// Figures tirées des polycopiés (figures-<lot>.json : page et cadre dans le PDF, découpées dans
// cache/<clé>.png par le script de découpe) : tableaux de calcul illisibles une fois convertis.
for (const f of readdirSync(__dirname).filter((x) => /^figures-.*\.json$/.test(x))) {
  for (const [key, fig] of Object.entries(JSON.parse(readFileSync(join(__dirname, f), 'utf8')))) SOURCES[key] ??= { local: key, ...fig }
}

for (const [key, s] of Object.entries(SOURCES)) {
  if (only.length && !only.includes(key)) continue
  let img, credit, ext = 'jpg', type = 'image/jpeg'
  if (s.local) {
    // schéma ou tableau découpé dans le PDF : PNG en palette, net pour du trait et du texte
    img = await sharp(readFileSync(join(cache, `${s.local}.png`))).resize({ width: 1100, withoutEnlargement: true }).flatten({ background: '#ffffff' }).png({ palette: true, compressionLevel: 9 }).toBuffer()
    credit = s.bare ? '' : `<small>${s.credit ?? 'Schéma : polycopié « Mes cours à la maison » (METPFQE)'}</small>`
    ext = 'png'; type = 'image/png'
  } else if (s.planche) ({ img, credit } = await planche(s.planche))
  else {
    const { buf, info } = await getFile(key, s.file)
    img = await sharp(buf, { density: 150 }).resize({ width: 960, height: 900, fit: 'inside', withoutEnlargement: true }).flatten({ background: '#ffffff' }).jpeg({ quality: 82 }).toBuffer()
    credit = `<small>Image : ${s.author ?? authorOf(info)} — ${info.license}, via [Wikimedia Commons](${info.page})</small>`
  }
  const path = `lycee-technique/${key}.${ext}`
  writeFileSync(join(cache, `${key}.preview.${ext}`), img)
  if (upload) {
    const res = await fetch(`${URL}/storage/v1/object/course-images/${path}`, { method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': type, 'x-upsert': 'true' }, body: img })
    if (!res.ok) throw new Error(`${path} -> ${res.status} ${await res.text()}`)
  }
  out[key] = { url: `${URL}/storage/v1/object/public/course-images/${path}?v=1`, caption: s.caption, credit, ...(s.bare ? { bare: true } : {}) }
  console.log(`${key} : ${Math.round(img.length / 1024)} Ko${upload ? ' (en ligne)' : ''}`)
}
writeFileSync(outFile, JSON.stringify(out, null, 1))
console.log(`${Object.keys(out).length} images → images.json`)
