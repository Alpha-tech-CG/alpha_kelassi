/**
 * Schémas et courbes des cours de Chimie Terminale C/D, dessinés en SVG puis
 * convertis en PNG (fond blanc, 1000 px de large au plus).
 *
 * Usage :
 *   node scripts/content/chimie-tle/figures.mjs            → PNG dans ./figures (aperçu local)
 *   node scripts/content/chimie-tle/figures.mjs --upload   → + dépôt dans le bucket course-images/chimie-tle/
 * Écrit figures.json (clé → URL publique) utilisé par publish.mjs.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'fs'
import { createRequire } from 'module'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const require = createRequire(import.meta.url)
const sharp = require(join(__dirname, '..', '..', '..', 'node_modules', '.pnpm', 'sharp@0.34.5', 'node_modules', 'sharp'))

// ---------- petits outils SVG ----------
const F = 'Arial, Helvetica, sans-serif'
const GREEN = '#0F8F4F', BLUE = '#2563eb', RED = '#dc2626', GREY = '#6b7280', INK = '#111827', ORANGE = '#ea7a1f', PURPLE = '#7c3aed'
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs>
  ${['ink', 'blue', 'red', 'green', 'grey', 'orange', 'purple'].map((n) => {
    const c = { ink: INK, blue: BLUE, red: RED, green: GREEN, grey: GREY, orange: ORANGE, purple: PURPLE }[n]
    return `<marker id="a-${n}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${c}"/></marker>`
  }).join('\n  ')}
  <linearGradient id="rainbow" x1="0" x2="1" y1="0" y2="0">
    <stop offset="0" stop-color="#7b2cbf"/><stop offset="0.18" stop-color="#3a0ca3"/><stop offset="0.32" stop-color="#2563eb"/>
    <stop offset="0.48" stop-color="#16a34a"/><stop offset="0.62" stop-color="#facc15"/><stop offset="0.78" stop-color="#f97316"/><stop offset="1" stop-color="#b91c1c"/>
  </linearGradient>
</defs>
<rect width="100%" height="100%" fill="#ffffff"/>
${body}
</svg>`
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
/** Texte ; « _x » et « ^x » (ou _{..} / ^{..}) donnent indices et exposants. */
function t(x, y, s0, { size = 20, color = INK, anchor = 'start', weight = 'normal', style = 'normal' } = {}) {
  const s = String(s0)
  const parts = []
  const re = /([_^])(\{([^}]*)\}|(\S))/g
  let last = 0, m
  while ((m = re.exec(s))) {
    if (m.index > last) parts.push({ txt: s.slice(last, m.index), kind: 'n' })
    parts.push({ txt: m[3] ?? m[4], kind: m[1] === '_' ? 'sub' : 'sup' })
    last = re.lastIndex
  }
  if (last < s.length) parts.push({ txt: s.slice(last), kind: 'n' })
  let shift = 0
  const spans = parts.map((p) => {
    const target = p.kind === 'sub' ? size * 0.3 : p.kind === 'sup' ? -size * 0.4 : 0
    const dy = target - shift
    shift = target
    const fs = p.kind === 'n' ? size : size * 0.68
    return `<tspan dy="${dy}" font-size="${fs}">${esc(p.txt)}</tspan>`
  }).join('')
  return `<text xml:space="preserve" x="${x}" y="${y}" font-family="${F}" font-size="${size}" fill="${color}" text-anchor="${anchor}" font-weight="${weight}" font-style="${style}">${spans}</text>`
}
const line = (x1, y1, x2, y2, { color = INK, w = 2, dash = '', arrow = '' } = {}) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}${arrow ? ` marker-end="url(#a-${arrow})"` : ''}/>`
const path = (d, { color = INK, w = 2, fill = 'none', dash = '', arrow = '' } = {}) =>
  `<path d="${d}" stroke="${color}" stroke-width="${w}" fill="${fill}"${dash ? ` stroke-dasharray="${dash}"` : ''}${arrow ? ` marker-end="url(#a-${arrow})"` : ''}/>`
const circle = (cx, cy, r, { color = INK, w = 2, fill = 'none' } = {}) => `<circle cx="${cx}" cy="${cy}" r="${r}" stroke="${color}" stroke-width="${w}" fill="${fill}"/>`
/** Onde (photon) de (x1,y) vers (x2,y), avec flèche. */
function wave(x1, y, x2, color = ORANGE) {
  let d = `M${x1},${y}`
  const n = 6, step = (x2 - x1 - 14) / n
  for (let i = 0; i < n; i++) d += ` q${step / 4},${i % 2 ? 12 : -12} ${step / 2},0 t${step / 2},0`
  d += ` L${x2},${y}`
  return path(d, { color, w: 2.5, arrow: 'orange' })
}
/** Axes d'un graphique avec flèches. */
function axes(x0, y0, x1, y1, xl, yl) {
  return line(x0, y0, x1, y0, { arrow: 'ink' }) + line(x0, y0, x0, y1, { arrow: 'ink' }) +
    t(x1 - 4, y0 + 30, xl, { anchor: 'end', size: 19 }) + t(x0 + 10, y1 + 6, yl, { size: 19 })
}
const fmt = (v) => String(v).replace('.', ',')

// ---------- les figures ----------
const FIG = {}

// 1. Modèle de Bohr : orbite de rayon r
FIG['bohr-orbite'] = svg(520, 420, [
  circle(260, 210, 150, { color: BLUE, w: 2.5, dash: '8 6' }),
  circle(260, 210, 22, { color: RED, w: 2, fill: '#fee2e2' }), t(260, 218, '+', { anchor: 'middle', size: 26, color: RED, weight: 'bold' }),
  t(260, 262, 'noyau', { anchor: 'middle', size: 18, color: RED }),
  line(260, 210, 366, 104, { color: INK, w: 2 }), t(300, 145, 'r', { size: 24, style: 'italic', weight: 'bold' }),
  circle(366, 104, 11, { color: BLUE, w: 2, fill: '#dbeafe' }), t(366, 110, '−', { anchor: 'middle', size: 18, color: BLUE, weight: 'bold' }),
  t(384, 92, 'électron (é)', { size: 18, color: BLUE }),
  t(260, 395, 'orbite circulaire de rayon r_n = a_0·n²', { anchor: 'middle', size: 19, color: GREY }),
].join('\n'))

// 2. Diagramme des niveaux d'énergie (n = 1 à 5 et ∞) — échelle non respectée
{
  const lv = [[1, -13.6, 520], [2, -3.4, 250], [3, -1.51, 165], [4, -0.85, 125], [5, -0.54, 98], ['∞', 0, 50]]
  const b = [line(110, 590, 110, 20, { arrow: 'ink' }), t(122, 28, 'E (eV)', { size: 19 })]
  for (const [n, e, y] of lv) {
    b.push(line(110, y, 470, y, { color: n === 1 ? GREEN : n === '∞' ? RED : BLUE, w: 3, dash: n === '∞' ? '9 6' : '' }))
    b.push(t(100, y + 6, fmt(e === 0 ? 0 : e), { anchor: 'end', size: 18 }))
    b.push(t(480, y + 6, `n = ${n}`, { size: 19, weight: 'bold' }))
  }
  b.push(t(560, 56, 'état ionisé', { size: 18, color: RED }))
  b.push(t(560, 527, 'état fondamental', { size: 18, color: GREEN }))
  // accolade des états excités (n = 2 à 5)
  b.push(path('M548,98 q12,0 12,12 v58 q0,12 12,12 q-12,0 -12,12 v56 q0,12 -12,12', { color: BLUE, w: 2 }))
  b.push(t(582, 186, 'états excités', { size: 18, color: BLUE }))
  b.push(t(330, 608, '(échelle non respectée)', { anchor: 'middle', size: 16, color: GREY, style: 'italic' }))
  FIG['niveaux-energie'] = svg(760, 620, b.join('\n'))
}

// 3. Désexcitation (émission) et 4. excitation (absorption)
function transition(kind) {
  const em = kind === 'emission'
  const b = [line(80, 330, 80, 30, { arrow: 'ink' }), t(92, 38, 'E', { size: 20, weight: 'bold' })]
  b.push(line(80, 90, 470, 90, { color: BLUE, w: 3 }), t(480, 96, 'E_n  (niveau supérieur)', { size: 18 }))
  b.push(line(80, 280, 470, 280, { color: GREEN, w: 3 }), t(480, 286, 'E_p  (niveau inférieur)', { size: 18 }))
  if (em) {
    b.push(line(230, 94, 230, 272, { color: RED, w: 3.5, arrow: 'red' }))
    b.push(wave(250, 185, 450), t(350, 165, 'photon émis  h·ν', { anchor: 'middle', size: 18, color: ORANGE, weight: 'bold' }))
    b.push(t(275, 330, 'ΔE = E_n − E_p = h·ν  (perte d’énergie)', { anchor: 'middle', size: 19, color: RED }))
  } else {
    b.push(wave(110, 185, 290), t(200, 165, 'photon absorbé h·ν', { anchor: 'middle', size: 17, color: ORANGE, weight: 'bold' }))
    b.push(line(320, 276, 320, 98, { color: BLUE, w: 3.5, arrow: 'blue' }))
    b.push(t(275, 330, 'ΔE = E_n − E_p = h·ν  (gain d’énergie)', { anchor: 'middle', size: 19, color: BLUE }))
  }
  return svg(760, 350, b.join('\n'))
}
FIG['desexcitation'] = transition('emission')
FIG['excitation'] = transition('absorption')

// 5. Séries de raies (Lyman, Balmer, Paschen, Brackett, Pfund), niveaux n = 1 à 8 et ∞
{
  const Y = { 1: 600, 2: 370, 3: 270, 4: 210, 5: 168, 6: 141, 7: 123, 8: 111, inf: 80 }
  const E = { 1: -13.6, 2: -3.4, 3: -1.51, 4: -0.85, 5: -0.54, 6: -0.38, 7: -0.28, 8: -0.21 }
  const b = [line(90, 625, 90, 40, { arrow: 'ink' }), t(102, 48, 'E (eV)', { size: 19 })]
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8]) {
    b.push(line(90, Y[n], 900, Y[n], { color: n === 1 ? GREEN : '#94a3b8', w: n <= 5 ? 2.5 : 1.6 }))
    if (n <= 5 || n === 8) b.push(t(80, Y[n] + 6, fmt(E[n]), { anchor: 'end', size: 15 }))
    b.push(t(910, Y[n] + 5, `n = ${n}`, { size: n <= 5 ? 17 : 14, weight: n <= 5 ? 'bold' : 'normal' }))
  }
  b.push(line(90, Y.inf, 900, Y.inf, { color: RED, w: 2, dash: '8 5' }), t(80, Y.inf + 6, '0', { anchor: 'end', size: 15 }), t(910, Y.inf + 5, 'n = ∞', { size: 17, weight: 'bold', color: RED }))
  const series = [
    ['Lyman', 1, 130, PURPLE, 'ultraviolet'], ['Balmer', 2, 330, BLUE, 'visible'], ['Paschen', 3, 510, RED, 'infrarouge'],
    ['Brackett', 4, 660, ORANGE, 'infrarouge'], ['Pfund', 5, 790, GREEN, 'infrarouge'],
  ]
  for (const [name, p, x0, c, dom] of series) {
    const ups = [p + 1, p + 2, p + 3, p + 4, p + 5].filter((n) => n <= 8)
    ups.forEach((n, i) => {
      const x = x0 + i * 16
      b.push(line(x, Y[n], x, Y[p] - 3, { color: c, w: 2.2, arrow: { [PURPLE]: 'purple', [BLUE]: 'blue', [RED]: 'red', [ORANGE]: 'orange', [GREEN]: 'green' }[c] }))
    })
    b.push(t(x0 + ups.length * 16 + 4, Y[p] - 7, name, { size: 15, weight: 'bold', color: c }))
    const i = series.findIndex((s) => s[0] === name)
    b.push(t(110 + (i % 2) * 430, 650 + Math.floor(i / 2) * 24, `■ Série de ${name} : arrivée p = ${p} (${dom})`, { size: 15, color: c }))
  }
  b.push(t(980, 698, '(échelle non respectée)', { anchor: 'end', size: 15, color: GREY, style: 'italic' }))
  FIG['series-raies'] = svg(1000, 710, b.join('\n'))
}

// 6. Domaines spectraux
{
  const b = []
  const x = (um) => 120 + (um - 0.1) * 700 // 0,1 µm → 120 px ; 1,1 µm → 820 px
  b.push(`<rect x="${x(0.1)}" y="90" width="${x(0.4) - x(0.1)}" height="60" fill="#ede9fe" stroke="${PURPLE}"/>`)
  b.push(`<rect x="${x(0.4)}" y="90" width="${x(0.8) - x(0.4)}" height="60" fill="url(#rainbow)" stroke="${INK}"/>`)
  b.push(`<rect x="${x(0.8)}" y="90" width="${x(1.1) - x(0.8)}" height="60" fill="#fee2e2" stroke="${RED}"/>`)
  b.push(t((x(0.1) + x(0.4)) / 2, 75, 'ultraviolet (UV)', { anchor: 'middle', size: 18, color: PURPLE, weight: 'bold' }))
  b.push(t((x(0.4) + x(0.8)) / 2, 75, 'visible', { anchor: 'middle', size: 18, weight: 'bold' }))
  b.push(t((x(0.8) + x(1.1)) / 2, 75, 'infrarouge (IR)', { anchor: 'middle', size: 18, color: RED, weight: 'bold' }))
  b.push(line(100, 175, 870, 175, { arrow: 'ink' }), t(872, 205, 'λ (µm)', { anchor: 'end', size: 18 }))
  for (const v of [0.4, 0.8]) b.push(line(x(v), 150, x(v), 182, { w: 2 }), t(x(v), 205, fmt(v), { anchor: 'middle', size: 19, weight: 'bold' }))
  b.push(t(x(0.6), 245, '0,4 µm < λ < 0,8 µm  soit  400 nm < λ < 800 nm', { anchor: 'middle', size: 18 }))
  b.push(t(x(0.6), 272, 'UV et IR : domaine de l’invisible', { anchor: 'middle', size: 16, color: GREY }))
  FIG['domaines-spectraux'] = svg(900, 290, b.join('\n'))
}

// 7. Somme des fréquences : n → q = (n → p) + (p → q)
{
  const b = [line(80, 380, 80, 30, { arrow: 'ink' }), t(92, 38, 'E', { size: 20, weight: 'bold' })]
  const Yn = 80, Yp = 200, Yq = 340
  for (const [y, lab] of [[Yn, 'E_n  (n)'], [Yp, 'E_p  (p)'], [Yq, 'E_q  (q)']]) b.push(line(80, y, 520, y, { color: BLUE, w: 3 }), t(530, y + 6, lab, { size: 19, weight: 'bold' }))
  b.push(line(200, Yn + 4, 200, Yq - 4, { color: RED, w: 3, arrow: 'red' }), t(190, 275, 'ν_{(n ; q)}', { anchor: 'end', size: 19, color: RED }))
  b.push(line(360, Yn + 4, 360, Yp - 4, { color: GREEN, w: 3, arrow: 'green' }), t(372, (Yn + Yp) / 2 + 6, 'ν_{(n ; p)}', { size: 19, color: GREEN }))
  b.push(line(360, Yp + 4, 360, Yq - 4, { color: ORANGE, w: 3, arrow: 'orange' }), t(372, (Yp + Yq) / 2 + 6, 'ν_{(p ; q)}', { size: 19, color: ORANGE }))
  b.push(t(330, 410, 'ν_{(n ; q)} = ν_{(n ; p)} + ν_{(p ; q)}', { anchor: 'middle', size: 21, weight: 'bold' }))
  FIG['somme-frequences'] = svg(700, 430, b.join('\n'))
}

// 8. Courbe d'Aston  E_L/A = f(A)
{
  const X = (A) => 90 + A * 3.2, Yv = (v) => 490 - v * 50 // A 0→250 ; 0→9 MeV
  const b = [axes(90, 490, 920, 15, '', 'E_L / A  (MeV/nucléon)'), t(X(125), 548, 'A (nombre de nucléons)', { anchor: 'middle', size: 19 })]
  for (const A of [40, 80, 120, 160, 200, 240]) b.push(line(X(A), 490, X(A), 498), t(X(A), 518, A, { anchor: 'middle', size: 16 }))
  for (let v = 1; v <= 9; v++) b.push(line(84, Yv(v), 90, Yv(v)), t(78, Yv(v) + 6, v, { anchor: 'end', size: 16 }), line(90, Yv(v), 900, Yv(v), { color: '#e5e7eb', w: 1 }))
  // zones
  b.push(`<rect x="${X(1)}" y="${Yv(9.3)}" width="${X(30) - X(1)}" height="${Yv(0) - Yv(9.3)}" fill="#dbeafe" opacity="0.45"/>`)
  b.push(`<rect x="${X(200)}" y="${Yv(9.3)}" width="${X(245) - X(200)}" height="${Yv(0) - Yv(9.3)}" fill="#fee2e2" opacity="0.55"/>`)
  b.push(t(X(15), Yv(0.5), 'fusion', { anchor: 'middle', size: 16, color: BLUE, weight: 'bold' }))
  b.push(t(X(222), Yv(0.5), 'fission', { anchor: 'middle', size: 16, color: RED, weight: 'bold' }))
  b.push(t(X(140), Yv(9.25), 'noyaux les plus stables (≈ 8,7 MeV/nucléon)', { anchor: 'middle', size: 16, color: GREEN, weight: 'bold' }))
  const pts = [[2, 1.11], [3, 2.83], [4, 7.07], [6, 5.33], [7, 5.61], [9, 6.46], [12, 7.68], [16, 7.98], [20, 8.03], [28, 8.45], [40, 8.55], [56, 8.79], [62, 8.79], [80, 8.71], [100, 8.6], [120, 8.51], [140, 8.38], [160, 8.24], [180, 8.08], [200, 7.92], [208, 7.87], [220, 7.75], [238, 7.57]]
  const smooth = pts.filter(([A]) => A !== 4)
  b.push(path('M' + smooth.map(([A, v]) => `${X(A)},${Yv(v)}`).join(' L'), { color: GREEN, w: 3 }))
  const mark = (A, v, lab, dx = 10, dy = -10) => circle(X(A), Yv(v), 5, { color: INK, fill: INK, w: 1 }) + t(X(A) + dx, Yv(v) + dy, lab, { size: 17, weight: 'bold' })
  b.push(mark(2, 1.11, '²H', 10, 4), mark(3, 2.83, '³H', 10, 4), mark(4, 7.07, '⁴He', 8, -10), mark(60, 8.79, 'Ni', -6, -14), mark(208, 7.87, 'Pb', -6, -14), mark(238, 7.57, 'U', 4, -14))
  FIG['courbe-aston'] = svg(960, 565, b.join('\n'))
}

// 9. Décroissance radioactive N = f(t)
{
  const X = (k) => 90 + k * 120, Yv = (f) => 440 - f * 380 // f = N/N0
  const b = [axes(90, 440, 900, 20, 't', 'N')]
  let d = ''
  for (let i = 0; i <= 200; i++) { const k = (i / 200) * 6.4; d += `${i ? 'L' : 'M'}${X(k)},${Yv(Math.pow(2, -k))} ` }
  b.push(path(d, { color: GREEN, w: 3 }))
  const labs = ['N_0', 'N_0/2', 'N_0/4', 'N_0/8', 'N_0/16']
  for (let k = 0; k <= 6; k++) {
    const f = Math.pow(2, -k)
    if (k >= 1) b.push(line(X(k), 440, X(k), Yv(f), { color: GREY, w: 1.2, dash: '5 5' }), t(X(k), 466, k === 1 ? 'T' : `${k}T`, { anchor: 'middle', size: 17, weight: 'bold' }))
    if (k <= 4) b.push(line(90, Yv(f), X(k), Yv(f), { color: GREY, w: 1.2, dash: '5 5' }), t(82, Yv(f) + 6, labs[k], { anchor: 'end', size: 16 }))
  }
  b.push(t(82, 466, '0', { anchor: 'end', size: 16 }))
  b.push(t(560, 120, 'N = N_0 · e^{−λt} = N_0 / 2^{t/T}', { anchor: 'middle', size: 20, color: GREEN, weight: 'bold' }))
  FIG['decroissance-radioactive'] = svg(940, 490, b.join('\n'))
}

// 10-11. Cinétique : formation d'un produit et disparition d'un réactif
function cinetique(kind) {
  const prod = kind === 'formation'
  const X = (s) => 80 + s * 2.2, Yv = (c) => 330 - c * 280
  const b = [axes(80, 330, 640, 20, 't', prod ? '[P]' : '[R]')]
  let d = ''
  for (let i = 0; i <= 120; i++) { const s = i * 2.1, f = 1 - Math.exp(-s / 70); d += `${i ? 'L' : 'M'}${X(s)},${Yv(prod ? f : 1 - f)} ` }
  b.push(path(d, { color: prod ? BLUE : RED, w: 3 }))
  if (prod) {
    // tangente à t_i pour la vitesse instantanée
    const s = 60, f = 1 - Math.exp(-s / 70), slope = Math.exp(-s / 70) / 70
    const x1 = s - 50, x2 = s + 60
    b.push(line(X(x1), Yv(f - slope * 50), X(x2), Yv(f + slope * 60), { color: ORANGE, w: 2.2 }))
    b.push(circle(X(s), Yv(f), 5, { fill: ORANGE, color: ORANGE }), line(X(s), Yv(f), X(s), 330, { color: GREY, dash: '5 4', w: 1.2 }), t(X(s), 352, 't_i', { anchor: 'middle', size: 17 }))
    b.push(t(X(x1) + 4, Yv(f - slope * 50) + 26, 'tangente (T)', { size: 16, color: ORANGE }))
    b.push(t(440, 290, 'courbe de formation d’un produit', { anchor: 'middle', size: 18, color: BLUE, weight: 'bold' }))
  } else {
    b.push(t(72, Yv(1) + 6, '[R]_0', { anchor: 'end', size: 16 }))
    b.push(t(380, 80, 'courbe de disparition d’un réactif', { anchor: 'middle', size: 18, color: RED, weight: 'bold' }))
  }
  return svg(680, 370, b.join('\n'))
}
FIG['cinetique-formation'] = cinetique('formation')
FIG['cinetique-disparition'] = cinetique('disparition')

// 12. Molécule d'eau
FIG['molecule-eau'] = svg(560, 330, [
  line(280, 120, 160, 250, { w: 5 }), line(280, 120, 400, 250, { w: 5 }),
  circle(280, 120, 46, { color: RED, w: 2.5, fill: '#fee2e2' }), t(280, 129, 'O', { anchor: 'middle', size: 30, weight: 'bold', color: RED }),
  circle(160, 250, 30, { color: BLUE, w: 2.5, fill: '#dbeafe' }), t(160, 259, 'H', { anchor: 'middle', size: 26, weight: 'bold', color: BLUE }),
  circle(400, 250, 30, { color: BLUE, w: 2.5, fill: '#dbeafe' }), t(400, 259, 'H', { anchor: 'middle', size: 26, weight: 'bold', color: BLUE }),
  t(330, 72, 'δ⁻', { size: 26, weight: 'bold', color: RED }), t(112, 300, 'δ⁺', { size: 24, weight: 'bold', color: BLUE }), t(430, 300, 'δ⁺', { size: 24, weight: 'bold', color: BLUE }),
  path('M236,170 A64,64 0 0 0 324,170', { color: GREEN, w: 2.5 }), t(280, 205, '105°', { anchor: 'middle', size: 20, weight: 'bold', color: GREEN }),
].join('\n'))

// 13. Échelle de pH
{
  const X = (p) => 60 + p * 52
  const b = [`<defs><linearGradient id="ph" x1="0" x2="1"><stop offset="0" stop-color="#dc2626"/><stop offset="0.35" stop-color="#facc15"/><stop offset="0.5" stop-color="#16a34a"/><stop offset="0.7" stop-color="#2563eb"/><stop offset="1" stop-color="#6d28d9"/></linearGradient></defs>`]
  b.push(`<rect x="${X(0)}" y="70" width="${X(14) - X(0)}" height="34" rx="6" fill="url(#ph)"/>`)
  b.push(line(X(0) - 10, 128, X(14) + 30, 128, { arrow: 'ink' }), t(X(14) + 36, 134, 'pH', { size: 18, weight: 'bold' }))
  for (let p = 0; p <= 14; p++) b.push(line(X(p), 120, X(p), 136, { w: p === 7 ? 3 : 1.5 }), t(X(p), 158, p, { anchor: 'middle', size: 16, weight: p === 7 ? 'bold' : 'normal' }))
  b.push(t((X(0) + X(7)) / 2, 55, 'solution acide (pH < 7)', { anchor: 'middle', size: 18, color: RED, weight: 'bold' }))
  b.push(t(X(7), 190, 'neutre (pH = 7)', { anchor: 'middle', size: 18, color: GREEN, weight: 'bold' }))
  b.push(t((X(7) + X(14)) / 2, 55, 'solution basique (pH > 7)', { anchor: 'middle', size: 18, color: BLUE, weight: 'bold' }))
  b.push(t((X(0) + X(7)) / 2, 218, '[H₃O⁺] > [OH⁻]', { anchor: 'middle', size: 17, color: RED }))
  b.push(t((X(7) + X(14)) / 2, 218, '[H₃O⁺] < [OH⁻]', { anchor: 'middle', size: 17, color: BLUE }))
  FIG['echelle-ph'] = svg(900, 235, b.join('\n'))
}

// 14. Domaines de prédominance d'un couple acide/base
{
  const X = (p) => 60 + p * 52
  const b = []
  b.push(`<rect x="${X(0)}" y="70" width="${X(6) - X(0)}" height="40" fill="#fee2e2" stroke="${RED}"/>`)
  b.push(`<rect x="${X(6)}" y="70" width="${X(14) - X(6)}" height="40" fill="#dbeafe" stroke="${BLUE}"/>`)
  b.push(t((X(0) + X(6)) / 2, 97, 'l’acide prédomine', { anchor: 'middle', size: 18, color: RED, weight: 'bold' }))
  b.push(t((X(6) + X(14)) / 2, 97, 'la base prédomine', { anchor: 'middle', size: 18, color: BLUE, weight: 'bold' }))
  b.push(line(X(0) - 10, 128, X(14) + 30, 128, { arrow: 'ink' }), t(X(14) + 36, 134, 'pH', { size: 18, weight: 'bold' }))
  b.push(line(X(6), 60, X(6), 140, { color: INK, w: 3 }), t(X(6), 158, 'pKa', { anchor: 'middle', size: 18, weight: 'bold' }))
  b.push(t(X(0), 158, '0', { anchor: 'middle', size: 16 }), t(X(14), 158, '14', { anchor: 'middle', size: 16 }))
  b.push(t((X(0) + X(6)) / 2, 192, 'pH < pKa : [acide] > [base]', { anchor: 'middle', size: 17, color: RED }))
  b.push(t((X(6) + X(14)) / 2, 192, 'pH > pKa : [acide] < [base]', { anchor: 'middle', size: 17, color: BLUE }))
  b.push(t(X(6), 48, 'pH = pKa : [acide] = [base]', { anchor: 'middle', size: 16, color: GREY }))
  FIG['predominance'] = svg(900, 210, b.join('\n'))
}

// 15-17. Courbes de dosage pH = f(V)
function dosage(kind) {
  const X = (v) => 90 + v * 28, Yv = (p) => 440 - p * 29 // V 0→25 mL ; pH 0→14
  const b = [axes(90, 440, 860, 15, kind === 'bf-af' ? 'V_a (mL)' : 'V_b (mL)', 'pH')]
  for (let p = 2; p <= 14; p += 2) b.push(line(84, Yv(p), 90, Yv(p)), t(80, Yv(p) + 6, p, { anchor: 'end', size: 15 }))
  const VE = 20
  let f
  if (kind === 'af-bf') f = (v) => (v < VE ? -Math.log10(Math.max(0.1 * (VE - v) / (VE + v + 20), 1e-14)) : 14 + Math.log10(Math.max(0.1 * (v - VE) / (VE + v + 20), 1e-14)))
  if (kind === 'afaible-bf') f = (v) => (v < 0.05 ? 2.9 : v < VE ? 4.8 + Math.log10(v / (VE - v)) : 14 + Math.log10(Math.max(0.1 * (v - VE) / (VE + v + 20), 1e-14)))
  if (kind === 'bf-af') f = (v) => (v < 0.05 ? 11.1 : v < VE ? 9.2 - Math.log10(v / (VE - v)) : -Math.log10(Math.max(0.1 * (v - VE) / (VE + v + 20), 1e-14)))
  const clamp = (p) => Math.min(13.2, Math.max(0.8, p))
  let d = ''
  for (let i = 0; i <= 500; i++) { const v = i * 0.05; if (Math.abs(v - VE) < 0.02) continue; d += `${d ? 'L' : 'M'}${X(v)},${Yv(clamp(f(v)))} ` }
  b.push(path(d, { color: GREEN, w: 3 }))
  const pE = kind === 'af-bf' ? 7 : kind === 'afaible-bf' ? 8.7 : 5.3
  b.push(circle(X(VE), Yv(pE), 6, { color: RED, fill: RED }), t(X(VE) + 12, Yv(pE) + 6, 'E', { size: 20, weight: 'bold', color: RED }))
  b.push(line(X(VE), Yv(pE), X(VE), 440, { color: GREY, dash: '5 5', w: 1.3 }), t(X(VE), 466, 'V_E', { anchor: 'middle', size: 17, weight: 'bold' }))
  b.push(line(90, Yv(pE), X(VE), Yv(pE), { color: GREY, dash: '5 5', w: 1.3 }), t(80, Yv(pE) + 6, kind === 'af-bf' ? 'pH_E = 7' : 'pH_E', { anchor: 'end', size: 15, color: RED }))
  b.push(t(X(VE) + 40, Yv(kind === 'bf-af' ? 9 : 5), 'saut de pH', { size: 17, color: ORANGE, weight: 'bold' }))
  b.push(t(98, Yv(f(0.06)) + (kind === 'bf-af' ? -12 : 24), 'pH initial', { size: 15, color: GREY }))
  if (kind !== 'af-bf') {
    const pk = kind === 'afaible-bf' ? 4.8 : 9.2
    b.push(circle(X(VE / 2), Yv(pk), 6, { color: BLUE, fill: BLUE }), t(X(VE / 2) + 10, Yv(pk) - 12, 'E_{1/2}', { size: 18, weight: 'bold', color: BLUE }))
    b.push(line(X(VE / 2), Yv(pk), X(VE / 2), 440, { color: GREY, dash: '5 5', w: 1.3 }), t(X(VE / 2), 466, 'V_E/2', { anchor: 'middle', size: 16 }))
    b.push(line(90, Yv(pk), X(VE / 2), Yv(pk), { color: GREY, dash: '5 5', w: 1.3 }), t(80, Yv(pk) + 6, 'pKa', { anchor: 'end', size: 15, color: BLUE }))
  }
  const title = { 'af-bf': 'acide fort dosé par une base forte', 'afaible-bf': 'acide faible dosé par une base forte', 'bf-af': 'base faible dosée par un acide fort' }[kind]
  b.push(t(500, 34, title, { anchor: 'middle', size: 18, weight: 'bold', color: GREEN }))
  return svg(900, 490, b.join('\n'))
}
FIG['dosage-acide-fort'] = dosage('af-bf')
FIG['dosage-acide-faible'] = dosage('afaible-bf')
FIG['dosage-base-faible'] = dosage('bf-af')

// ---------- Physique Tle C : rappels mathématiques (préfixe phy-, dossier physique-tle/) ----------
const vec = (x1, y1, x2, y2, color, label, lx, ly) => line(x1, y1, x2, y2, { color, w: 3.5, arrow: { [BLUE]: 'blue', [RED]: 'red', [GREEN]: 'green', [INK]: 'ink', [ORANGE]: 'orange' }[color] }) + (label ? t(lx, ly, label, { size: 22, color, weight: 'bold', style: 'italic' }) : '')
const arrowOver = (x, y, s, color) => t(x, y, s, { size: 22, color, weight: 'bold', style: 'italic' }) + line(x - 1, y - 22, x + 13, y - 22, { color, w: 1.6 })
FIG['phy-vecteurs-meme-sens'] = svg(700, 150, [
  vec(60, 80, 260, 80, BLUE), arrowOver(150, 62, 'u', BLUE),
  vec(360, 80, 640, 80, GREEN), arrowOver(495, 62, 'v', GREEN),
  t(350, 130, 'deux vecteurs colinéaires et de même sens', { anchor: 'middle', size: 17, color: GREY }),
].join('\n'))
FIG['phy-addition-meme-sens'] = svg(700, 210, [
  vec(60, 70, 260, 70, BLUE), arrowOver(150, 52, 'u', BLUE),
  vec(260, 70, 540, 70, GREEN), arrowOver(395, 52, 'v', GREEN),
  vec(60, 140, 540, 140, RED), arrowOver(290, 178, 'F', RED),
  t(620, 146, 'F = u + v', { anchor: 'middle', size: 19, color: RED, weight: 'bold' }),
].join('\n'))
FIG['phy-sens-contraires'] = svg(700, 230, [
  vec(300, 70, 140, 70, BLUE), arrowOver(215, 52, 'u', BLUE),
  vec(300, 70, 560, 70, GREEN), arrowOver(425, 52, 'v', GREEN),
  t(300, 98, 'O', { anchor: 'middle', size: 17, color: GREY }),
  vec(200, 150, 300, 150, RED), arrowOver(245, 182, 'F', RED),
  t(320, 156, 'F = u + v (sens de v, le plus grand)', { size: 16, color: RED, weight: 'bold' }),
  t(350, 210, 'en module : F = |v − u|', { anchor: 'middle', size: 18, color: GREY }),
].join('\n'))
FIG['phy-parallelogramme'] = svg(640, 330, [
  line(80, 270, 330, 270, { color: BLUE, w: 3.5, arrow: 'blue' }), arrowOver(195, 298, 'u', BLUE),
  line(80, 270, 230, 90, { color: GREEN, w: 3.5, arrow: 'green' }), arrowOver(128, 175, 'v', GREEN),
  line(330, 270, 480, 90, { color: GREY, w: 1.5, dash: '6 5' }), line(230, 90, 480, 90, { color: GREY, w: 1.5, dash: '6 5' }),
  line(80, 270, 478, 92, { color: RED, w: 3.5, arrow: 'red' }), arrowOver(300, 160, 'S', RED),
  path('M120,270 A40,40 0 0 0 106,239', { color: INK, w: 1.8 }), t(128, 252, 'θ', { size: 18 }),
  t(320, 320, 'S = u + v  (règle du parallélogramme), θ = angle (u, v)', { anchor: 'middle', size: 16, color: GREY }),
].join('\n'))
FIG['phy-projection'] = svg(560, 420, [
  line(70, 360, 520, 360, { arrow: 'ink' }), t(522, 390, 'x', { anchor: 'end', size: 20, style: 'italic' }),
  line(70, 360, 70, 30, { arrow: 'ink' }), t(84, 40, 'y', { size: 20, style: 'italic' }),
  t(58, 384, 'O', { size: 18 }),
  line(70, 360, 380, 110, { color: RED, w: 3.5, arrow: 'red' }), arrowOver(212, 214, 'v', RED),
  line(380, 110, 380, 360, { color: GREY, w: 1.4, dash: '6 5' }), line(380, 110, 70, 110, { color: GREY, w: 1.4, dash: '6 5' }),
  line(70, 360, 376, 360, { color: BLUE, w: 3.5, arrow: 'blue' }), t(215, 392, 'vₓ = v cos α', { size: 18, color: BLUE, weight: 'bold' }),
  line(70, 360, 70, 114, { color: GREEN, w: 3.5, arrow: 'green' }), t(80, 240, 'v_y = v sin α', { size: 18, color: GREEN, weight: 'bold' }),
  path('M130,360 A60,60 0 0 0 117,323', { color: INK, w: 1.8 }), t(138, 342, 'α', { size: 20 }),
].join('\n'))
FIG['phy-triangle-rectangle'] = svg(520, 360, [
  path('M90,300 L430,300 L90,80 Z', { color: INK, w: 3, fill: '#f0f7ff' }),
  path('M90,280 L110,280 L110,300', { color: INK, w: 1.6 }),
  t(70, 320, 'A', { size: 22, weight: 'bold' }), t(440, 320, 'B', { size: 22, weight: 'bold' }), t(70, 76, 'C', { size: 22, weight: 'bold' }),
  path('M372,300 A58,58 0 0 0 381,268', { color: BLUE, w: 2 }), t(352, 290, 'α', { size: 20, color: BLUE, weight: 'bold' }),
  path('M90,136 A56,56 0 0 0 122,123', { color: GREEN, w: 2 }), t(102, 160, 'β', { size: 20, color: GREEN, weight: 'bold' }),
  t(260, 175, 'hypoténuse BC', { size: 16, color: GREY }),
].join('\n'))
FIG['phy-triangle-quelconque'] = svg(560, 360, [
  path('M70,300 L490,300 L190,70 Z', { color: INK, w: 3, fill: '#f0f7ff' }),
  line(190, 70, 190, 300, { color: GREY, w: 1.6, dash: '6 5' }), t(198, 200, 'h', { size: 20, color: GREY, style: 'italic' }),
  path('M190,282 L208,282 L208,300', { color: GREY, w: 1.4 }),
  t(170, 60, 'A', { size: 22, weight: 'bold' }), t(50, 322, 'B', { size: 22, weight: 'bold' }), t(498, 322, 'C', { size: 22, weight: 'bold' }),
  path('M180,98 A30,30 0 0 0 214,92', { color: RED, w: 2 }), t(188, 122, 'α', { size: 19, color: RED, weight: 'bold' }),
  path('M120,300 A50,50 0 0 0 110,269', { color: BLUE, w: 2 }), t(126, 290, 'β', { size: 19, color: BLUE, weight: 'bold' }),
  path('M430,300 A60,60 0 0 1 443,264', { color: GREEN, w: 2 }), t(410, 290, 'γ', { size: 19, color: GREEN, weight: 'bold' }),
].join('\n'))

// ---------- SVT CEPE (préfixe svt-, dossier svt-cepe/) ----------
const label = (x1, y1, x2, y2, txt, anchor = 'start') => line(x1, y1, x2, y2, { color: GREY, w: 1.4 }) + t(x2 + (anchor === 'start' ? 8 : -8), y2 + 6, txt, { size: 17, anchor })
FIG['svt-articulation'] = svg(760, 520, [
  // muscle et tendon
  path('M150,60 C120,120 120,190 165,215 L215,215 C260,190 260,120 230,60 Z', { color: '#b91c1c', w: 2, fill: '#fca5a5' }),
  path('M190,215 L190,262', { color: '#a16207', w: 6 }),
  // os du haut et du bas
  path('M300,40 L300,190 Q300,250 360,250 Q420,250 420,190 L420,40 Z', { color: INK, w: 2.5, fill: '#fef3c7' }),
  path('M300,470 L300,330 Q300,270 360,270 Q420,270 420,330 L420,470 Z', { color: INK, w: 2.5, fill: '#fef3c7' }),
  // cartilages
  path('M302,205 Q310,248 360,248 Q410,248 418,205 Q410,236 360,236 Q310,236 302,205 Z', { color: BLUE, w: 1.5, fill: '#93c5fd' }),
  path('M302,315 Q310,272 360,272 Q410,272 418,315 Q410,284 360,284 Q310,284 302,315 Z', { color: BLUE, w: 1.5, fill: '#93c5fd' }),
  // capsule + membrane synoviale + liquide
  path('M282,170 Q260,260 282,350 L438,350 Q460,260 438,170', { color: GREEN, w: 3, fill: 'none' }),
  path('M290,180 Q272,260 290,340 M430,180 Q448,260 430,340', { color: PURPLE, w: 2, dash: '5 4' }),
  `<ellipse cx="360" cy="260" rx="70" ry="9" fill="#bae6fd" stroke="${BLUE}" stroke-width="1"/>`,
  // ligament
  path('M440,150 Q470,260 440,370', { color: ORANGE, w: 5 }),
  path('M190,262 L300,300', { color: '#a16207', w: 6 }),
  label(230, 120, 560, 70, 'Muscle'),
  label(250, 280, 560, 110, 'Tendon (muscle → os)'),
  label(420, 100, 560, 150, 'Os'),
  label(410, 243, 560, 195, 'Cartilage articulaire'),
  label(285, 255, 560, 240, 'Capsule articulaire'),
  label(432, 220, 560, 285, 'Membrane synoviale'),
  label(400, 260, 560, 330, 'Liquide synovial'),
  label(457, 300, 560, 375, 'Ligament (os → os)'),
  t(380, 505, 'Structure d’une articulation mobile', { anchor: 'middle', size: 18, weight: 'bold', color: GREEN }),
].join('\n'))
FIG['svt-dent'] = svg(720, 560, [
  // gencive et os de la mâchoire
  `<rect x="120" y="230" width="360" height="270" fill="#fecaca" opacity="0.55"/>`,
  `<rect x="120" y="300" width="360" height="200" fill="#e7e5e4"/>`,
  // dent : cément/racine, ivoire, émail, pulpe
  path('M220,90 Q300,40 380,90 L388,230 Q380,330 345,470 Q330,490 315,470 L300,330 L285,470 Q270,490 255,470 Q220,330 212,230 Z', { color: INK, w: 2.5, fill: '#fef9c3' }),
  path('M220,90 Q300,40 380,90 L384,170 Q300,140 216,170 Z', { color: '#64748b', w: 1.5, fill: '#e0f2fe' }),
  path('M265,150 Q300,125 335,150 L338,240 Q330,330 320,440 L312,440 L300,300 L288,440 L280,440 Q270,330 262,240 Z', { color: '#be123c', w: 1.8, fill: '#fda4af' }),
  line(316, 440, 330, 480, { color: '#be123c', w: 2 }), line(284, 440, 270, 480, { color: '#be123c', w: 2 }),
  label(330, 75, 520, 60, 'Émail'),
  label(235, 215, 110, 180, 'Ivoire', 'end'),
  label(300, 200, 520, 160, 'Pulpe (nerfs, vaisseaux)'),
  label(385, 245, 520, 245, 'Collet'),
  label(140, 265, 110, 280, 'Gencive', 'end'),
  label(345, 400, 520, 395, 'Racine'),
  label(225, 380, 110, 400, 'Cément', 'end'),
  label(150, 470, 110, 470, 'Mâchoire', 'end'),
  line(500, 90, 500, 230, { color: GREY, w: 1.4 }), t(510, 115, 'Couronne', { size: 17, weight: 'bold' }),
  line(500, 250, 500, 470, { color: GREY, w: 1.4 }),
  t(360, 545, 'Structure d’une dent (coupe)', { anchor: 'middle', size: 18, weight: 'bold', color: GREEN }),
].join('\n'))

// ---------- rendu + dépôt ----------
const env = Object.fromEntries(readFileSync(join(__dirname, '..', '..', '..', 'apps', 'web', '.env.local'), 'utf-8').split('\n').filter(l => l.includes('=') && !l.startsWith('#')).map(l => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] }))
const URL = env.NEXT_PUBLIC_SUPABASE_URL, KEY = env.SUPABASE_SERVICE_ROLE_KEY
const upload = process.argv.includes('--upload')
const outDir = join(__dirname, 'figures')
mkdirSync(outDir, { recursive: true })
const out = {}
for (const [key, s] of Object.entries(FIG)) {
  writeFileSync(join(outDir, `${key}.svg`), s)
  const png = await sharp(Buffer.from(s), { density: 96 }).resize({ width: 960, withoutEnlargement: true }).flatten({ background: '#ffffff' }).png({ compressionLevel: 9 }).toBuffer()
  writeFileSync(join(outDir, `${key}.png`), png)
  const p = key.startsWith('phy-') ? `physique-tle/${key}.png` : key.startsWith('svt-') ? `svt-cepe/${key}.png` : `chimie-tle/${key}.png`
  if (upload) {
    const res = await fetch(`${URL}/storage/v1/object/course-images/${p}`, { method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'image/png', 'x-upsert': 'true' }, body: png })
    if (!res.ok) throw new Error(`${key} -> HTTP ${res.status}: ${await res.text()}`)
  }
  out[key] = `${URL}/storage/v1/object/public/course-images/${p}?v=2`
  console.log(key, Math.round(png.length / 1024) + ' Ko')
}
writeFileSync(join(__dirname, 'figures.json'), JSON.stringify(out, null, 1))
console.log(`${Object.keys(FIG).length} figures${upload ? ' en ligne' : ' (local)'} → figures.json`)
