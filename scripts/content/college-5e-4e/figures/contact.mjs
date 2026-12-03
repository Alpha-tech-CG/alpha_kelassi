// Planche de contrôle : node contact.mjs <sortie.png> <motif> — assemble les PNG de out/ (2 colonnes).
import { readdirSync, readFileSync } from 'fs'
import { createRequire } from 'module'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
const __dirname = dirname(fileURLToPath(import.meta.url))
const require = createRequire(import.meta.url)
const pnpm = join(__dirname, '..', '..', '..', '..', 'node_modules', '.pnpm')
const sharp = require(join(pnpm, readdirSync(pnpm).find((n) => n.startsWith('sharp@')), 'node_modules', 'sharp'))
const [out, pat, dirArg] = process.argv.slice(2)
const dir = dirArg ?? join(__dirname, 'out')
const files = readdirSync(dir).filter((f) => /\.(png|jpg)$/.test(f) && f.includes(pat ?? '')).sort()
const W = 560, cols = 2
const tiles = []
for (const f of files) {
  const buf = await sharp(readFileSync(join(dir, f))).resize({ width: W, height: 420, fit: 'inside' }).flatten({ background: '#fff' }).png().toBuffer()
  const m = await sharp(buf).metadata()
  const lab = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="24"><rect width="100%" height="100%" fill="#ddd"/><text x="6" y="17" font-size="15" font-family="Arial">${f}</text></svg>`)
  tiles.push({ buf, h: m.height, lab })
}
const rows = Math.ceil(tiles.length / cols)
const rowH = []
for (let r = 0; r < rows; r++) rowH.push(Math.max(...tiles.slice(r * cols, r * cols + cols).map((x) => x.h)) + 30)
const H = rowH.reduce((a, b) => a + b, 0)
const comp = []
let y = 0
for (let r = 0; r < rows; r++) {
  for (let c = 0; c < cols; c++) {
    const tl = tiles[r * cols + c]
    if (!tl) continue
    comp.push({ input: tl.lab, left: c * (W + 10), top: y }, { input: tl.buf, left: c * (W + 10), top: y + 26 })
  }
  y += rowH[r]
}
await sharp({ create: { width: cols * (W + 10), height: H, channels: 3, background: '#ffffff' } }).composite(comp).png().toFile(out)
console.log(`${tiles.length} images → ${out}`)
