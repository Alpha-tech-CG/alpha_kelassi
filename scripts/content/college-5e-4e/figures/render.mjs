/**
 * Dessine les figures (SVG → PNG) des cours de 5e/4e et les ajoute à images.json.
 *
 * Usage :
 *   node scripts/content/college-5e-4e/figures/render.mjs [clé…]            → PNG dans figures/out (aperçu)
 *   node scripts/content/college-5e-4e/figures/render.mjs --upload [clé…]   → + bucket course-images/college/
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'fs'
import { createRequire } from 'module'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { FIG as MATHS } from './maths.mjs'
import { FIG as PHYS } from './physique.mjs'
import { FIG as AUTRES } from './autres.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..', '..', '..', '..')
const require = createRequire(import.meta.url)
const pnpm = join(ROOT, 'node_modules', '.pnpm')
const sharp = require(join(pnpm, readdirSync(pnpm).find((n) => n.startsWith('sharp@')), 'node_modules', 'sharp'))
const env = Object.fromEntries(readFileSync(join(ROOT, 'apps', 'web', '.env.local'), 'utf-8').split(/\r?\n/).filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] }))
const URL = env.NEXT_PUBLIC_SUPABASE_URL, KEY = env.SUPABASE_SERVICE_ROLE_KEY

const FIG = { ...MATHS, ...PHYS, ...AUTRES }
const upload = process.argv.includes('--upload')
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const outDir = join(__dirname, 'out')
mkdirSync(outDir, { recursive: true })
const imagesFile = join(__dirname, '..', 'images.json')
const images = existsSync(imagesFile) ? JSON.parse(readFileSync(imagesFile, 'utf8')) : {}
const VERSION = 1

for (const [key, { caption, svg }] of Object.entries(FIG)) {
  if (only.length && !only.includes(key)) continue
  writeFileSync(join(outDir, `${key}.svg`), svg)
  const png = await sharp(Buffer.from(svg), { density: 144 }).resize({ width: 1100, withoutEnlargement: true }).flatten({ background: '#ffffff' }).png({ palette: true, compressionLevel: 9 }).toBuffer()
  writeFileSync(join(outDir, `${key}.png`), png)
  const path = `college/${key}.png`
  if (upload) {
    const r = await fetch(`${URL}/storage/v1/object/course-images/${path}`, { method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'image/png', 'x-upsert': 'true' }, body: png })
    if (!r.ok) throw new Error(`${path} -> ${r.status} ${await r.text()}`)
    images[key] = { url: `${URL}/storage/v1/object/public/course-images/${path}?v=${VERSION}`, caption, credit: '', kind: 'figure' }
  }
  console.log(`${key} : ${Math.round(png.length / 1024)} Ko${upload ? ' (en ligne)' : ''}`)
}
if (upload) writeFileSync(imagesFile, JSON.stringify({ ...(existsSync(imagesFile) ? JSON.parse(readFileSync(imagesFile, 'utf8')) : {}), ...Object.fromEntries(Object.entries(images).filter(([, v]) => v.kind === 'figure')) }, null, 1))
console.log(`${Object.keys(FIG).length} figures dessinées`)
