/**
 * Schémas de Physique 3e (BEPC) dessinés en SVG : circuits, lentilles, miroirs,
 * poulies, courbes d'oscilloscope… Ils remplacent les captures d'écran de
 * l'ancien cours (formules en image, photos de catalogues, dessins filigranés).
 * Fond blanc, traits sombres : lisibles en thème clair comme en thème sombre.
 *
 * `FIGURES` associe un nom (placeholder {{fig:nom}}) à une chaîne SVG.
 * `node scripts/content/physique-3e/figures.mjs` écrit figures/<nom>.svg, et
 * `--png` en fait aussi des PNG (via sharp) pour relecture.
 */
import { writeFileSync, mkdirSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { createRequire } from 'module'

const C = {
  ink: '#1e293b', wire: '#334155', blue: '#2563eb', red: '#dc2626', green: '#16a34a',
  purple: '#9333ea', grey: '#64748b', light: '#e2e8f0', fillBlue: 'rgba(37,99,235,0.10)',
  fillGlass: 'rgba(56,189,248,0.25)', orange: '#ea580c',
}
const FONT = "font-family='Segoe UI, system-ui, -apple-system, sans-serif'"
const n = (x) => Math.round(x * 100) / 100

// ─── Primitives ─────────────────────────────────────────────────────────────
const svg = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img">` +
  `<rect x="0" y="0" width="${w}" height="${h}" fill="#ffffff"/>` + body + `</svg>`
const line = (a, b, { color = C.ink, w = 2.2, dash = '' } = {}) =>
  `<line x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}" stroke="${color}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''} stroke-linecap="round"/>`
const poly = (pts, { color = C.ink, w = 2.2, fill = 'none', close = false, dash = '' } = {}) =>
  `<${close ? 'polygon' : 'polyline'} points="${pts.map((p) => `${n(p[0])},${n(p[1])}`).join(' ')}" fill="${fill}" stroke="${color}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''} stroke-linejoin="round" stroke-linecap="round"/>`
const circle = (c, r, { color = C.ink, w = 2.2, fill = 'none', dash = '' } = {}) =>
  `<circle cx="${n(c[0])}" cy="${n(c[1])}" r="${n(r)}" fill="${fill}" stroke="${color}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`
const rect = (x, y, w, h, { color = C.ink, sw = 2.2, fill = '#ffffff', rx = 0 } = {}) =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${rx}" fill="${fill}" stroke="${color}" stroke-width="${sw}"/>`
const dot = (p, { color = C.ink, r = 3.5 } = {}) => `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${r}" fill="${color}"/>`
const text = (p, s, { size = 15, color = C.ink, weight = 600, anchor = 'middle', italic = false } = {}) =>
  `<text x="${n(p[0])}" y="${n(p[1])}" ${FONT} font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}"${italic ? ' font-style="italic"' : ''}>${String(s).replace(/<(?=[\s\d])/g, '&lt;')}</text>`
const path = (d, { color = C.ink, w = 2.2, fill = 'none', dash = '' } = {}) =>
  `<path d="${d}" fill="${fill}" stroke="${color}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''} stroke-linejoin="round" stroke-linecap="round"/>`

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]]
const unit = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l] }
/** Flèche de a vers b (pointe en b). */
const arrow = (a, b, { color = C.blue, w = 2.4, dash = '', head = 10 } = {}) => {
  const u = unit(sub(b, a)); const p = [-u[1], u[0]]; const s = head
  const L = [b[0] - u[0] * s + p[0] * s * 0.5, b[1] - u[1] * s + p[1] * s * 0.5]
  const R = [b[0] - u[0] * s - p[0] * s * 0.5, b[1] - u[1] * s - p[1] * s * 0.5]
  return line(a, b, { color, w, dash }) + poly([L, b, R], { color, w, fill: color, close: true })
}
/** Petite pointe de flèche posée au milieu d'un segment (sens de la lumière). */
const midArrow = (a, b, { color = C.red, at = 0.5 } = {}) => {
  const m = [a[0] + (b[0] - a[0]) * at, a[1] + (b[1] - a[1]) * at]
  const u = unit(sub(b, a)); const p = [-u[1], u[0]]; const s = 9
  return poly([[m[0] - u[0] * s + p[0] * 5, m[1] - u[1] * s + p[1] * 5], m, [m[0] - u[0] * s - p[0] * 5, m[1] - u[1] * s - p[1] * 5]], { color, w: 2 })
}
/** Sol / plafond hachuré entre x1 et x2 à l'ordonnée y (hachures du côté `side`). */
const hatch = (x1, x2, y, side = 1, { color = C.grey } = {}) => {
  let s = line([x1, y], [x2, y], { color: C.ink, w: 2.4 })
  for (let x = x1 + 6; x < x2; x += 14) s += line([x, y], [x - 9, y + side * 10], { color, w: 1.4 })
  return s
}
/** Cote : double flèche entre a et b avec étiquette. */
const cote = (a, b, label, { color = C.grey, off = [0, 0], size = 14 } = {}) =>
  arrow(a, b, { color, w: 1.6, head: 8 }) + arrow(b, a, { color, w: 1.6, head: 8 }) +
  text([(a[0] + b[0]) / 2 + off[0], (a[1] + b[1]) / 2 + off[1]], label, { size, color, italic: true })

/** Nom de vecteur : lettre + petite flèche au-dessus (+ indice éventuel). */
const vec = (p, letter, { sub = '', color = C.ink, size = 16 } = {}) => {
  const w = size * 0.62
  return text(p, letter + (sub ? '<tspan font-size="' + Math.round(size * 0.7) + '" dy="4">' + sub + '</tspan>' : ''), { size, color, weight: 700 }) +
    arrow([p[0] - w / 2 - (sub ? 3 : 0), p[1] - size - 1], [p[0] + w / 2 - (sub ? 3 : 0), p[1] - size - 1], { color, w: 1.4, head: 5 })
}

// ─── Composants électriques (posés sur un fil déjà tracé) ───────────────────
const lamp = ([x, y], label = '') =>
  circle([x, y], 15, { fill: '#fff' }) + line([x - 10.6, y - 10.6], [x + 10.6, y + 10.6], { w: 1.8 }) +
  line([x - 10.6, y + 10.6], [x + 10.6, y - 10.6], { w: 1.8 }) + (label ? text([x, y - 22], label, { size: 13 }) : '')
const meter = ([x, y], letter, label = '', { color = C.ink, below = false } = {}) =>
  circle([x, y], 17, { fill: '#fff', color }) + text([x, y + 6], letter, { size: 16, weight: 700, color }) +
  (label ? text([x, below ? y + 34 : y - 24], label, { size: 13, color: C.grey }) : '')
const resistor = ([x, y], label = '', vertical = false) =>
  (vertical ? rect(x - 8, y - 22, 16, 44) : rect(x - 22, y - 8, 44, 16)) +
  (label ? (vertical ? text([x + 24, y + 5], label, { size: 14, anchor: 'start' }) : text([x, y - 15], label, { size: 14 })) : '')
const battery = ([x, y], vertical = false, label = '') => {
  if (!vertical) {
    return `<rect x="${x - 7}" y="${y - 18}" width="14" height="36" fill="#fff"/>` +
      line([x - 5, y - 16], [x - 5, y + 16], { w: 2 }) + line([x + 5, y - 9], [x + 5, y + 9], { w: 5 }) +
      text([x - 14, y - 14], '+', { size: 14, color: C.red }) + (label ? text([x, y + 34], label, { size: 13, color: C.grey }) : '')
  }
  return `<rect x="${x - 18}" y="${y - 7}" width="36" height="14" fill="#fff"/>` +
    line([x - 16, y - 5], [x + 16, y - 5], { w: 2 }) + line([x - 9, y + 5], [x + 9, y + 5], { w: 5 }) +
    text([x - 22, y - 6], '+', { size: 14, color: C.red }) + (label ? text([x + 28, y + 5], label, { size: 13, color: C.grey, anchor: 'start' }) : '')
}
const switchOpen = ([x, y], vertical = false, label = 'K') => {
  if (!vertical) return `<rect x="${x - 18}" y="${y - 4}" width="36" height="8" fill="#fff"/>` + dot([x - 18, y]) + dot([x + 18, y]) + line([x - 18, y], [x + 14, y - 16]) + text([x, y + 22], label, { size: 13 })
  return `<rect x="${x - 4}" y="${y - 18}" width="8" height="36" fill="#fff"/>` + dot([x, y - 18]) + dot([x, y + 18]) + line([x, y - 18], [x + 16, y + 14]) + text([x + 26, y + 5], label, { size: 13 })
}
const node = (p) => dot(p, { r: 4.5 })
const wire = (pts) => poly(pts, { color: C.wire, w: 2.2 })

const FIGURES = {}

// ═══ 1. Le mouvement ════════════════════════════════════════════════════════
FIGURES['translation'] = (() => {
  const shape = (dx) => rect(40 + dx, 60, 110, 70, { fill: C.fillBlue, color: C.blue, rx: 10 })
  const A1 = [70, 110], B1 = [125, 78]
  const seg = (dx) => line([A1[0] + dx, A1[1]], [B1[0] + dx, B1[1]], { color: C.red, w: 3 }) + dot([A1[0] + dx, A1[1]]) + dot([B1[0] + dx, B1[1]]) +
    text([A1[0] + dx - 10, A1[1] + 14], 'A', { size: 14 }) + text([B1[0] + dx + 10, B1[1] - 4], 'B', { size: 14 })
  return svg(460, 170, shape(0) + seg(0) + shape(260) + seg(260) + arrow([175, 95], [285, 95], { color: C.green, w: 3 }) +
    text([230, 155], '[AB] reste parallèle à lui-même', { size: 14, color: C.grey }))
})()

FIGURES['rotation'] = (() => {
  const O = [170, 120], r = 80
  let s = circle(O, r, { color: C.blue, fill: C.fillBlue }) + dot(O, { r: 6 }) + text([O[0] - 4, O[1] + 26], '(Δ)', { size: 14 })
  const P = [O[0] + r * Math.cos(-0.6), O[1] + r * Math.sin(-0.6)]
  s += line(O, P, { color: C.red, w: 2.4 }) + dot(P, { color: C.red }) + text([P[0] + 14, P[1] - 6], 'M', { size: 14, color: C.red })
  s += path(`M${O[0] + 105},${O[1] - 30} A110,110 0 0 1 ${O[0] + 60},${O[1] + 92}`, { color: C.green, w: 2.5 })
  s += poly([[O[0] + 70, O[1] + 80], [O[0] + 60, O[1] + 92], [O[0] + 76, O[1] + 94]], { color: C.green, w: 2.5 })
  s += text([360, 110], 'Chaque point décrit', { size: 13, color: C.grey }) + text([360, 128], 'un cercle centré', { size: 13, color: C.grey }) + text([360, 146], 'sur l’axe (Δ)', { size: 13, color: C.grey })
  return svg(460, 240, s)
})()

// ═══ 2. Travail et puissance ════════════════════════════════════════════════
const cart = (x, y) => rect(x, y - 52, 90, 40, { fill: C.fillBlue, color: C.blue, rx: 4 }) + circle([x + 20, y - 6], 8, { fill: '#334155' }) + circle([x + 70, y - 6], 8, { fill: '#334155' })
FIGURES['travail-translation'] = (() => {
  const y = 130
  return svg(480, 190, hatch(20, 460, y + 2) + cart(40, y) + cart(320, y) +
    arrow([130, y - 32], [185, y - 32], { color: C.red, w: 3 }) + vec([160, y - 44], 'F', { color: C.red }) +
    arrow([410, y - 32], [465, y - 32], { color: C.red, w: 3 }) + vec([440, y - 44], 'F', { color: C.red }) +
    line([85, y + 2], [85, y + 26], { color: C.grey, w: 1.2, dash: '4 3' }) + line([365, y + 2], [365, y + 26], { color: C.grey, w: 1.2, dash: '4 3' }) +
    text([85, y + 42], 'A', { size: 14 }) + text([365, y + 42], 'B', { size: 14 }) + cote([85, y + 20], [365, y + 20], 'AB = L', { off: [0, 20] }))
})()

FIGURES['travail-poids'] = (() => {
  const G = [230, 60]
  return svg(360, 230, hatch(30, 330, 200) + circle(G, 22, { fill: C.fillBlue, color: C.blue }) + dot(G) + text([G[0] + 16, G[1] - 6], 'G', { size: 14 }) +
    arrow(G, [G[0], G[1] + 75], { color: C.red, w: 3 }) + vec([G[0] + 18, G[1] + 70], 'P', { color: C.red }) +
    line([60, G[1]], [G[0] - 24, G[1]], { color: C.grey, w: 1.2, dash: '5 4' }) + cote([80, G[1]], [80, 200], 'h', { off: [-14, 0], size: 16 }))
})()

FIGURES['moment-force'] = (() => {
  const O = [160, 130], r = 90, P = [O[0] + r, O[1]]
  return svg(400, 260, circle(O, r, { color: C.grey, w: 1.6, dash: '6 5' }) + dot(O, { r: 6 }) + text([O[0] - 6, O[1] + 26], '(Δ)', { size: 14 }) +
    line(O, P, { color: C.ink, w: 2.4 }) + text([O[0] + r / 2, O[1] - 10], 'R', { size: 16, italic: true }) +
    `<path d="M${P[0] - 12},${P[1]} L${P[0] - 12},${P[1] + 12} L${P[0]},${P[1] + 12}" fill="none" stroke="${C.ink}" stroke-width="1.5"/>` +
    arrow(P, [P[0], P[1] + 85], { color: C.red, w: 3 }) + vec([P[0] + 18, P[1] + 80], 'F', { color: C.red }) +
    text([330, 60], 'force perpendiculaire', { size: 13, color: C.grey }) + text([330, 78], 'au rayon', { size: 13, color: C.grey }))
})()

// ═══ 3. Transmission ════════════════════════════════════════════════════════
FIGURES['bicyclette'] = (() => {
  const P = [120, 120], R = 62, S = [380, 120], r = 26
  // tangentes extérieures (chaîne)
  const d = S[0] - P[0], a = Math.asin((R - r) / d)
  const t1 = [P[0] + R * Math.sin(a), P[1] - R * Math.cos(a)], t2 = [S[0] + r * Math.sin(a), S[1] - r * Math.cos(a)]
  const b1 = [P[0] + R * Math.sin(a), P[1] + R * Math.cos(a)], b2 = [S[0] + r * Math.sin(a), S[1] + r * Math.cos(a)]
  const teeth = (c, rad, k) => { let s = ''; for (let i = 0; i < k; i++) { const t = (2 * Math.PI * i) / k; s += line([c[0] + rad * Math.cos(t), c[1] + rad * Math.sin(t)], [c[0] + (rad + 6) * Math.cos(t), c[1] + (rad + 6) * Math.sin(t)], { color: C.grey, w: 2 }) } return s }
  return svg(500, 250, teeth(P, R, 32) + teeth(S, r, 14) + circle(P, R, { fill: C.fillBlue, color: C.blue }) + circle(S, r, { fill: C.fillBlue, color: C.blue }) +
    line(t1, t2, { color: C.ink, w: 3, dash: '7 3' }) + line(b1, b2, { color: C.ink, w: 3, dash: '7 3' }) +
    line(P, [P[0] - 40, P[1] + 70], { color: C.ink, w: 5 }) + rect(P[0] - 62, P[1] + 66, 36, 10, { fill: '#334155' }) + dot(P, { r: 5 }) + dot(S, { r: 4 }) +
    text([P[0], 30], 'Plateau (pédalier) : Zₑ dents', { size: 13 }) + text([S[0], 70], 'Pignon : Zₛ dents', { size: 13 }) +
    text([250, 108], 'chaîne', { size: 13, color: C.grey }) + text([P[0] + 70, 230], 'manivelle + pédale', { size: 12, color: C.grey }))
})()

const ceiling = (x1, x2, y) => hatch(x1, x2, y, -1)
const load = (x, y) => rect(x - 22, y, 44, 30, { fill: '#fde68a', color: '#a16207' })
FIGURES['poulie-fixe'] = (() => {
  const O = [200, 90], r = 26
  return svg(420, 300, ceiling(140, 260, 30) + line([200, 30], O, { w: 2 }) + circle(O, r, { fill: '#f1f5f9' }) + dot(O, { r: 4 }) +
    line([O[0] - r, O[1]], [O[0] - r, 200], { color: C.wire }) + load(O[0] - r, 200) +
    line([O[0] + r, O[1]], [O[0] + r + 90, O[1] + 140], { color: C.wire }) +
    arrow([O[0] + r + 60, O[1] + 93], [O[0] + r + 100, O[1] + 155], { color: C.red, w: 3 }) + vec([O[0] + r + 118, O[1] + 140], 'F', { sub: 'e', color: C.red }) +
    arrow([O[0] - r, 200], [O[0] - r, 150], { color: C.blue, w: 3 }) + vec([O[0] - r - 22, 165], 'F', { sub: 's', color: C.blue }) +
    arrow([O[0] - r, 230], [O[0] - r, 285], { color: C.green, w: 3 }) + vec([O[0] - r + 20, 282], 'P', { color: C.green }) +
    text([330, 60], 'Poulie fixe', { size: 14, color: C.grey }))
})()

FIGURES['poulie-mobile'] = (() => {
  const O = [200, 170], r = 26
  return svg(420, 320, ceiling(120, 200, 30) + line([O[0] - r, 30], [O[0] - r, O[1]], { color: C.wire }) +
    path(`M${O[0] - r},${O[1]} A${r},${r} 0 0 0 ${O[0] + r},${O[1]}`, { color: C.wire }) +
    circle(O, r, { fill: '#f1f5f9' }) + dot(O, { r: 4 }) + line([O[0] + r, O[1]], [O[0] + r, 60], { color: C.wire }) +
    arrow([O[0] + r, 90], [O[0] + r, 30], { color: C.red, w: 3 }) + vec([O[0] + r + 24, 50], 'F', { sub: 'e', color: C.red }) +
    line(O, [O[0], O[1] + 50], { w: 2 }) + load(O[0], O[1] + 50) +
    arrow([O[0], O[1] + 80], [O[0], O[1] + 135], { color: C.green, w: 3 }) + vec([O[0] + 20, O[1] + 130], 'P', { color: C.green }) +
    text([330, 120], 'Poulie mobile', { size: 14, color: C.grey }) + text([330, 140], 'F = P / 2', { size: 14, color: C.grey }))
})()

// ═══ 6. Moteur à piston : les 4 temps ═══════════════════════════════════════
FIGURES['moteur-4-temps'] = (() => {
  const panel = (x, title, pistonY, adm, ech, spark, dirDown, gasColor) => {
    let s = rect(x, 60, 90, 150, { fill: '#fff', color: C.ink, sw: 2.5 })
    s += `<rect x="${x + 3}" y="63" width="84" height="${pistonY - 63}" fill="${gasColor}"/>`
    s += rect(x + 4, pistonY, 82, 26, { fill: '#94a3b8', color: C.ink })
    s += line([x + 45, pistonY + 26], [x + 45, 240], { w: 4 })                 // bielle
    // soupapes (gauche = admission, droite = échappement)
    s += line([x + 22, 30], [x + 22, adm ? 72 : 60], { w: 3, color: C.blue }) + line([x + 12, adm ? 72 : 60], [x + 32, adm ? 72 : 60], { w: 4, color: C.blue })
    s += line([x + 68, 30], [x + 68, ech ? 72 : 60], { w: 3, color: C.orange }) + line([x + 58, ech ? 72 : 60], [x + 78, ech ? 72 : 60], { w: 4, color: C.orange })
    s += line([x + 45, 38], [x + 45, 60], { w: 3 }) + (spark ? text([x + 45, 92], '⚡', { size: 22 }) : '')
    s += dirDown ? arrow([x + 108, 110], [x + 108, 170], { color: C.red, w: 3 }) : arrow([x + 108, 170], [x + 108, 110], { color: C.red, w: 3 })
    s += text([x + 50, 270], title, { size: 14, weight: 700 })
    return s
  }
  return svg(560, 290,
    panel(10, '1. Admission', 160, true, false, false, true, 'rgba(37,99,235,0.15)') +
    panel(150, '2. Compression', 90, false, false, false, false, 'rgba(37,99,235,0.35)') +
    panel(290, '3. Explosion-détente', 160, false, false, true, true, 'rgba(234,88,12,0.35)') +
    panel(430, '4. Échappement', 90, false, true, false, false, 'rgba(100,116,139,0.3)') +
    text([280, 20], 'soupape d’admission (bleu) · bougie (centre) · soupape d’échappement (orange)', { size: 12, color: C.grey }))
})()

// ═══ 7. Chaîne énergétique ═════════════════════════════════════════════════
FIGURES['chaine-energetique'] = (() => {
  const box = (x, label) => rect(x, 60, 100, 44, { fill: C.fillBlue, color: C.blue, rx: 8 }) + text([x + 50, 88], label, { size: 15, weight: 700 })
  const link = (x1, x2, l) => arrow([x1, 82], [x2, 82], { color: C.ink, w: 2 }) + text([(x1 + x2) / 2, 128], l, { size: 11, color: C.grey })
  return svg(620, 170, box(10, 'Pile') + link(110, 170, 'électrique') + box(170, 'Moteur') + link(270, 330, 'mécanique') +
    box(330, 'Dynamo') + link(430, 490, 'électrique') + box(490, 'Lampe') +
    text([60, 46], 'énergie chimique', { size: 11, color: C.grey }) + text([540, 46], 'lumière + chaleur', { size: 11, color: C.grey }))
})()

// ═══ 8. Électrons libres dans un métal ══════════════════════════════════════
FIGURES['electrons-metal'] = (() => {
  let s = line([20, 30], [440, 30], { color: C.grey }) + line([20, 190], [440, 190], { color: C.grey })
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) {
    const c = [55 + i * 70, 75 + j * 70]
    s += circle(c, 18, { color: C.ink, fill: '#fff' }) + text([c[0], c[1] + 6], '+', { size: 18, weight: 700 })
  }
  const e = [[95, 110, 1, -1], [160, 60, -1, 1], [230, 115, 1, 0], [300, 160, 0, -1], [365, 105, -1, -1], [125, 170, 1, 1], [400, 160, 1, 0], [20 + 250, 60, 1, 1]]
  for (const [x, y, dx, dy] of e) s += dot([x, y], { color: C.red, r: 5 }) + arrow([x, y], [x + dx * 16, y + dy * 16], { color: C.red, w: 1.6, head: 6 })
  return svg(460, 240, s + text([120, 220], '⊕ ion positif (fixe)', { size: 13 }) + text([330, 220], '● électron libre', { size: 13, color: C.red }))
})()

// ═══ 9. Tensions à l'oscilloscope ═════════════════════════════════════════
const axes = (O, w, h, xl, yl, { down = 0 } = {}) =>
  arrow([O[0] - 10, O[1]], [O[0] + w, O[1]], { color: C.grey, w: 1.6, head: 8 }) + arrow([O[0], O[1] + down + 10], [O[0], O[1] - h], { color: C.grey, w: 1.6, head: 8 }) +
  text([O[0] + w - 4, O[1] + 20], xl, { size: 13, color: C.grey, anchor: 'end' }) + text([O[0] + 8, O[1] - h + 6], yl, { size: 13, color: C.grey, anchor: 'start' })
FIGURES['tension-continue'] = svg(420, 200, axes([40, 150], 360, 130, 't (temps)', 'U (tension)') + line([40, 80], [390, 80], { color: C.red, w: 3 }) + text([30, 85], 'U', { size: 14, anchor: 'end', color: C.red }))
const sine = (O, amp, period, from, to, { rect: rectify = false } = {}) => {
  const pts = []
  for (let x = from; x <= to; x += 2) { let v = Math.sin((2 * Math.PI * (x - from)) / period); if (rectify && v < 0) v = 0; pts.push([O[0] + x, O[1] - amp * v]) }
  return poly(pts, { color: C.red, w: 3 })
}
FIGURES['tension-alternative'] = (() => {
  const O = [50, 130], A = 80, T = 160
  return svg(460, 250, axes(O, 390, 115, 't (s)', 'U (V)', { down: 100 }) + sine(O, A, T, 0, 360) +
    line([O[0], O[1] - A], [O[0] + 50, O[1] - A], { color: C.grey, w: 1, dash: '4 3' }) + cote([O[0] + 44, O[1]], [O[0] + 44, O[1] - A], 'Uₘ', { off: [-20, 4], color: C.purple }) +
    cote([O[0] + 40, O[1] + 105], [O[0] + 40 + T, O[1] + 105], 'période T', { off: [0, -10], color: C.blue }) +
    line([O[0] + 40, O[1] - A], [O[0] + 40, O[1] + 110], { color: C.light, w: 1, dash: '3 3' }) + line([O[0] + 200, O[1] - A], [O[0] + 200, O[1] + 110], { color: C.light, w: 1, dash: '3 3' }))
})()
FIGURES['tension-redressee'] = (() => {
  const O = [40, 120]
  return svg(440, 170, axes(O, 380, 100, 't', 'U') + sine(O, 70, 160, 0, 370, { rect: true }) + text([300, 30], 'tout est d’un seul côté de l’axe', { size: 12, color: C.grey }))
})()

// ═══ 10. Mesure de la tension ═══════════════════════════════════════════════
FIGURES['voltmetre-derivation'] = (() => {
  const L = 60, R = 360, T = 50, B = 170
  return svg(430, 270, wire([[L, T], [R, T], [R, B], [L, B], [L, T]]) + wire([[150, B], [150, 235], [270, 235], [270, B]]) +
    battery([210, T], false, 'pile') + switchOpen([R, 110], true) + lamp([210, B]) + node([150, B]) + node([270, B]) + meter([210, 235], 'V', '', { color: C.blue }) +
    text([210, 265], 'le voltmètre est branché en dérivation aux bornes de la lampe', { size: 12, color: C.grey }))
})()
FIGURES['puissance-montage'] = (() => {
  const L = 60, R = 360, T = 50, B = 170
  return svg(430, 270, wire([[L, T], [R, T], [R, B], [L, B], [L, T]]) + wire([[150, B], [150, 235], [270, 235], [270, B]]) +
    battery([210, T], false) + switchOpen([R, 110], true) + meter([L, 110], 'A', '', { color: C.red }) + lamp([210, B]) + node([150, B]) + node([270, B]) + meter([210, 235], 'V', '', { color: C.blue }) +
    text([210, 265], 'ampèremètre en série, voltmètre en dérivation', { size: 12, color: C.grey }))
})()
FIGURES['tension-serie'] = (() => {
  const L = 40, R = 480, T = 60, B = 160
  let s = wire([[L, T], [R, T], [R, B], [L, B], [L, T]])
  const xs = [120, 240, 360]
  xs.forEach((x, i) => { s += wire([[x - 40, T], [x - 40, T + 55], [x + 40, T + 55], [x + 40, T]]) + node([x - 40, T]) + node([x + 40, T]) + lamp([x, T], `L${i + 1}`) + meter([x, T + 55], `V${i + 1}`.replace(/(\d)/, '<tspan font-size="11">$1</tspan>'), '', { color: C.blue }) })
  s += battery([260, B], false) + switchOpen([R, 110], true) + wire([[200, B], [200, 215], [320, 215], [320, B]]) + node([200, B]) + node([320, B]) + meter([260, 215], 'V', '', { color: C.blue })
  return svg(520, 245, s)
})()
FIGURES['tension-derivation'] = (() => {
  const L = 60, R = 320, ys = [50, 120, 190], B = 260
  let s = wire([[L, ys[0]], [L, B], [R, B], [R, ys[0]]])
  ys.forEach((y, i) => { s += wire([[L, y], [R, y]]) + node([L, y]) + node([R, y]) + lamp([170, y], '') + text([240, y - 8], `L${i + 1}`, { size: 12 }) + wire([[125, y], [125, y + 32], [215, y + 32], [215, y]]) + node([125, y]) + node([215, y]) + meter([170, y + 32], `V${i + 1}`.replace(/(\d)/, '<tspan font-size="11">$1</tspan>'), '', { color: C.blue }) })
  s += battery([120, B], false) + switchOpen([R, 230], true)
  return svg(380, 290, s)
})()

// ═══ 11. Mesure de l'intensité ═════════════════════════════════════════════
FIGURES['amperemetre-serie'] = (() => {
  const L = 60, R = 360, T = 60, B = 180
  return svg(420, 230, wire([[L, T], [R, T], [R, B], [L, B], [L, T]]) + meter([210, T], 'A', '', { color: C.red }) + lamp([L, 120]) + switchOpen([R, 120], true) + battery([210, B]) +
    text([210, 220], 'l’ampèremètre est branché en série', { size: 12, color: C.grey }))
})()
FIGURES['intensite-serie'] = (() => {
  const L = 40, R = 480, T = 60, B = 170
  return svg(520, 215, wire([[L, T], [R, T], [R, B], [L, B], [L, T]]) + meter([100, T], 'A₁', 'I₁ = 2 A', { color: C.red, below: true }) + lamp([190, T], 'L₁') +
    meter([290, T], 'A₂', 'I₂ = 2 A', { color: C.red, below: true }) + lamp([385, T], 'L₂') + switchOpen([R, 115], true) + battery([260, B]))
})()
FIGURES['intensite-derivation'] = (() => {
  const L = 50, R = 430, y0 = 50, y1 = 140, y2 = 230
  return svg(480, 280, wire([[L, y0], [R, y0], [R, y2], [L, y2], [L, y0]]) + wire([[L, y1], [R, y1]]) + node([L, y1]) + node([R, y1]) +
    meter([130, y0], 'A', 'I = 5 A', { color: C.red, below: true }) + battery([260, y0]) + switchOpen([R, 95], true) +
    meter([180, y1], 'A₁', 'I₁ = 2 A', { color: C.red, below: true }) + lamp([320, y1], 'L₁') +
    meter([180, y2], 'A₂', 'I₂ = 3 A', { color: C.red, below: true }) + lamp([320, y2], 'L₂'))
})()

// ═══ 12. Résistance ════════════════════════════════════════════════════════
FIGURES['loi-ohm-montage'] = (() => {
  const L = 60, R = 360, T = 50, B = 160
  return svg(420, 260, wire([[L, T], [R, T], [R, B], [L, B], [L, T]]) + wire([[150, B], [150, 225], [270, 225], [270, B]]) +
    battery([210, T], false) + text([210, 25], 'générateur à tension variable', { size: 12, color: C.grey }) + meter([R, 105], 'A', '', { color: C.red }) +
    resistor([210, B], 'R') + node([150, B]) + node([270, B]) + meter([210, 225], 'V', '', { color: C.blue }) + switchOpen([L, 105], true, ''))
})()
FIGURES['caracteristique-ohm'] = (() => {
  const O = [60, 255], sx = 14, sy = 50   // 1 mA = 14 px ; 1 V = 50 px
  const data = [[0, 0], [5.5, 1], [10.9, 2], [16.4, 3], [21.9, 4]]
  let s = ''
  for (let i = 5; i <= 25; i += 5) s += line([O[0] + i * sx, O[1]], [O[0] + i * sx, O[1] - 4.4 * sy], { color: C.light, w: 1 }) + text([O[0] + i * sx, O[1] + 18], String(i), { size: 11, color: C.grey })
  for (let v = 1; v <= 4; v++) s += line([O[0], O[1] - v * sy], [O[0] + 25 * sx, O[1] - v * sy], { color: C.light, w: 1 }) + text([O[0] - 10, O[1] - v * sy + 4], String(v), { size: 11, color: C.grey, anchor: 'end' })
  s += axes(O, 25 * sx + 60, 4.4 * sy + 20, 'I (mA)', 'U (V)') + line(O, [O[0] + 24 * sx, O[1] - (24 / 5.475) * sy], { color: C.blue, w: 2.6 })
  for (const [i, u] of data) s += dot([O[0] + i * sx, O[1] - u * sy], { color: C.red, r: 4.5 })
  return svg(500, 290, s + text([150, 70], 'droite passant par l’origine', { size: 12, color: C.blue }))
})()
FIGURES['resistances-serie'] = (() => {
  const L = 50, R = 390, T = 60, B = 180
  return svg(440, 220, wire([[L, T], [R, T], [R, B], [L, B], [L, T]]) + resistor([160, T], 'R₁') + resistor([290, T], 'R₂') + battery([L, 120], true) +
    arrow([225, T - 26], [245, T - 26], { color: C.red, w: 2, head: 7 }) + text([235, T - 34], 'I', { size: 13, color: C.red }) +
    text([220, B + 30], 'R = R₁ + R₂', { size: 15, color: C.blue }))
})()
FIGURES['resistances-derivation'] = (() => {
  const L = 50, X1 = 210, X2 = 360, T = 50, B = 190
  return svg(420, 240, wire([[L, T], [X2, T], [X2, B], [L, B], [L, T]]) + wire([[X1, T], [X1, B]]) + node([X1, T]) + node([X1, B]) +
    battery([L, 120], true) + resistor([X1, 120], 'R₁', true) + resistor([X2, 120], 'R₂', true) +
    text([210, 230], '1/R = 1/R₁ + 1/R₂', { size: 15, color: C.blue }))
})()

// ═══ 14. Transformateur et diode ════════════════════════════════════════════
FIGURES['transformateur'] = (() => {
  const coil = (x, k) => { let d = `M${x},70`; for (let i = 0; i < k; i++) d += ` a14,9 0 1 1 0,18`; return path(d, { color: C.red, w: 2.4 }) }
  return svg(440, 260, rect(150, 40, 140, 190, { fill: '#e2e8f0', color: C.grey, rx: 6 }) + rect(180, 70, 80, 130, { fill: '#fff', color: C.grey }) +
    coil(165, 7) + coil(275, 7) + line([60, 70], [165, 70], { color: C.wire }) + line([60, 196], [165, 196], { color: C.wire }) +
    line([275, 70], [380, 70], { color: C.wire }) + line([275, 196], [380, 196], { color: C.wire }) +
    text([80, 140], 'U₁', { size: 16, color: C.blue }) + text([360, 140], 'U₂', { size: 16, color: C.blue }) +
    text([120, 250], 'primaire (N₁ spires)', { size: 12, color: C.grey }) + text([330, 250], 'secondaire (N₂ spires)', { size: 12, color: C.grey }) +
    text([220, 30], 'noyau de fer feuilleté', { size: 12, color: C.grey }))
})()
FIGURES['transformateur-symbole'] = svg(260, 130, circle([105, 65], 40) + circle([155, 65], 40) + line([20, 45], [70, 45]) + line([20, 85], [70, 85]) + line([190, 45], [240, 45]) + line([190, 85], [240, 85]) + dot([70, 45]) + dot([70, 85]) + dot([190, 45]) + dot([190, 85]))
FIGURES['diode'] = svg(300, 110, line([20, 55], [110, 55]) + poly([[110, 25], [110, 85], [170, 55]], { close: true, fill: C.fillBlue }) + line([170, 25], [170, 85], { w: 3.5 }) + line([170, 55], [280, 55]) +
  arrow([200, 95], [250, 95], { color: C.red, w: 2, head: 7 }) + text([150, 105], 'sens passant', { size: 12, color: C.red, anchor: 'end' }))

// ═══ 16-17-19. Lentilles ════════════════════════════════════════════════════
/** Symbole de lentille à l'abscisse x (convergente : flèches vers l'extérieur). */
const lensSymbol = (x, y0, half, conv = true, color = C.ink) => {
  const t = y0 - half, b = y0 + half, s = 9
  return line([x, t], [x, b], { color, w: 2.6 }) + (conv
    ? poly([[x - s, t + s], [x, t], [x + s, t + s]], { color, w: 2.6 }) + poly([[x - s, b - s], [x, b], [x + s, b - s]], { color, w: 2.6 })
    : poly([[x - s, t - s], [x, t], [x + s, t - s]], { color, w: 2.6 }) + poly([[x - s, b + s], [x, b], [x + s, b + s]], { color, w: 2.6 }))
}
FIGURES['lentilles-types'] = (() => {
  const g = { color: C.blue, w: 2, fill: C.fillGlass }
  const bicvx = (x) => path(`M${x},20 Q${x + 26},65 ${x},110 Q${x - 26},65 ${x},20 Z`, g)
  const plancvx = (x) => path(`M${x},20 L${x},110 Q${x + 30},65 ${x},20 Z`, g)
  const menisc = (x) => path(`M${x},20 Q${x + 34},65 ${x},110 Q${x + 14},65 ${x},20 Z`, g)
  const bicvc = (x) => path(`M${x - 14},20 L${x + 14},20 Q${x + 2},65 ${x + 14},110 L${x - 14},110 Q${x - 2},65 ${x - 14},20 Z`, g)
  const plancvc = (x) => path(`M${x - 10},20 L${x + 14},20 Q${x + 2},65 ${x + 14},110 L${x - 10},110 Z`, g)
  const meniscd = (x) => path(`M${x - 6},20 L${x + 12},20 Q${x + 2},65 ${x + 18},110 L${x},110 Q${x - 14},65 ${x - 6},20 Z`, g)
  const row = (y, title, shapes, conv) => `<g transform="translate(0,${y})">` + text([10, 10], title, { size: 14, weight: 700, anchor: 'start' }) +
    shapes.map(([f, lbl], i) => f(70 + i * 110) + text([70 + i * 110, 132], lbl, { size: 12, color: C.grey })).join('') +
    lensSymbol(420, 65, 45, conv) + text([420, 132], 'symbole', { size: 12, color: C.grey }) + '</g>'
  return svg(480, 330, row(5, 'Lentilles convergentes (bords minces)', [[bicvx, 'biconvexe'], [plancvx, 'plan-convexe'], [menisc, 'ménisque conv.']], true) +
    row(170, 'Lentilles divergentes (bords épais)', [[bicvc, 'biconcave'], [plancvc, 'plan-concave'], [meniscd, 'ménisque div.']], false))
})()

/** Repère optique : lentille en X0, axe en Y0, échelle s px par cm. */
const optic = ({ w = 620, h = 300, X0 = 310, Y0 = 160, s = 10, f = 6, half = 120 } = {}) => {
  const P = (x, y) => [X0 + x * s, Y0 - y * s]
  const base = '<defs><clipPath id="rc"><rect x="0" y="0" width="' + w + '" height="' + (h - 32) + '"/></clipPath></defs>' + line([10, Y0], [w - 10, Y0], { color: C.grey, w: 1.4, dash: '10 4 2 4' }) + lensSymbol(X0, Y0, half) +
    dot(P(-f, 0), { color: C.blue }) + dot(P(f, 0), { color: C.blue }) + dot(P(0, 0)) +
    text([P(-f, 0)[0], Y0 + 22], 'F', { size: 15, color: C.blue }) + text([P(f, 0)[0], Y0 + 22], 'F′', { size: 15, color: C.blue }) + text([X0 + 12, Y0 + 20], 'O', { size: 15 })
  return { P, base, w, h, X0, Y0, s, f }
}
/** Prolonge le rayon (a→b) jusqu'à l'abscisse x. */
const extendTo = (a, b, x) => [x, a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])]
const rayC = (pts, color = C.red) => '<g clip-path="url(#rc)">' + ray(pts, color) + '</g>'
const ray = (pts, color = C.red) => { let s = poly(pts, { color, w: 2.2 }); for (let i = 0; i < pts.length - 1; i++) s += midArrow(pts[i], pts[i + 1], { color, at: 0.55 }); return s }

FIGURES['rayon-parallele'] = (() => {
  const o = optic({ h: 260, Y0: 140, half: 100 }); const yIn = 5
  const I = o.P(0, yIn), Fp = o.P(o.f, 0)
  return svg(o.w, o.h, o.base + rayC([o.P(-28, yIn), I, extendTo(I, Fp, o.w - 20)]) + text([20, o.h - 14], 'Parallèle à l’axe → ressort en passant par le foyer image F′', { size: 13, color: C.grey, anchor: 'start' }))
})()
FIGURES['rayon-foyer'] = (() => {
  const o = optic({ h: 260, Y0: 140, half: 100 }); const F = o.P(-o.f, 0)
  const start = extendTo(o.P(-o.f, 0), o.P(0, 5), 20); const I = o.P(0, 5)
  return svg(o.w, o.h, o.base + rayC([start, F, I, [o.w - 20, I[1]]]) + text([20, o.h - 14], 'Passe par le foyer objet F → ressort parallèle à l’axe', { size: 13, color: C.grey, anchor: 'start' }))
})()
FIGURES['rayon-centre'] = (() => {
  const o = optic({ h: 260, Y0: 140, half: 100 }); const a = o.P(-28, 6)
  return svg(o.w, o.h, o.base + rayC([a, o.P(0, 0), extendTo(a, o.P(0, 0), o.w - 20)]) + text([20, o.h - 14], 'Passe par le centre optique O → n’est pas dévié', { size: 13, color: C.grey, anchor: 'start' }))
})()

/** Construction complète de l'image d'un objet AB (A sur l'axe) à la distance oa. */
const imageFig = (oa, { f = 6, hObj = 4, X0 = 330, w = 660, h = 320, Y0 = 170, s = 10, note = '', screen = '' } = {}) => {
  const o = optic({ w, h, X0, Y0, s, f, half: 130 })
  const A = o.P(-oa, 0), B = o.P(-oa, hObj), O = o.P(0, 0), I = o.P(0, hObj), F = o.P(-f, 0), Fp = o.P(f, 0)
  let body = o.base + arrow(A, B, { color: C.green, w: 3 }) + text([A[0] - 12, A[1] + 22], 'A', { size: 15, color: C.green }) + text([B[0] - 14, B[1]], 'B', { size: 15, color: C.green })
  const right = w - 15, left = 15
  if (Math.abs(oa - f) < 1e-9) {          // objet au foyer : rayons émergents parallèles
    body += rayC([B, I, extendTo(I, Fp, right)]) + rayC([B, O, extendTo(B, O, right)], C.purple)
    body += text([w / 2, h - 12], 'Les rayons ressortent parallèles : l’image est rejetée à l’infini.', { size: 13, color: C.grey })
    return svg(w, h, body)
  }
  const p = -oa, pp = 1 / (1 / f + 1 / p), hImg = (hObj * pp) / p
  const A2 = o.P(pp, 0), B2 = o.P(pp, hImg)
  const viaF = extendTo(B, F, 0 + X0)                       // où le rayon passant par F touche la lentille
  if (pp > 0) {                                             // image réelle
    body += rayC([B, I, extendTo(I, Fp, Math.min(right, B2[0] + 60))]) + rayC([B, O, extendTo(B, O, Math.min(right, B2[0] + 60))], C.purple)
    body += rayC([B, viaF, [Math.min(right, B2[0] + 60), viaF[1]]], C.orange)
    body += arrow(A2, B2, { color: C.blue, w: 3 }) + text([A2[0] + 14, A2[1] - 8], 'A′', { size: 15, color: C.blue }) + text([B2[0] + 16, B2[1] + 18], 'B′', { size: 15, color: C.blue })
    if (screen) body += line([A2[0], Y0 - 125], [A2[0], Y0 + 125], { color: C.grey, w: 4 }) + text([A2[0], Y0 - 132], screen, { size: 12, color: C.grey })
  } else {                                                  // image virtuelle (loupe)
    const e1 = extendTo(I, Fp, right), e2 = extendTo(B, O, right)
    body += rayC([B, I, e1]) + rayC([B, O, e2], C.purple)
    body += line(I, B2, { color: C.red, w: 1.6, dash: '6 5' }) + line(B, B2, { color: C.purple, w: 1.6, dash: '6 5' })
    body += `<g opacity="0.9">` + line(A2, B2, { color: C.blue, w: 3, dash: '7 4' }) + '</g>' + poly([[B2[0] - 6, B2[1] + 10], B2, [B2[0] + 6, B2[1] + 10]], { color: C.blue, w: 3 })
    body += text([A2[0] - 4, A2[1] + 22], 'A′', { size: 15, color: C.blue }) + text([B2[0] - 18, B2[1]], 'B′', { size: 15, color: C.blue })
  }
  if (left > A[0]) throw new Error('objet hors cadre')
  if (note) body += text([w / 2, h - 10], note, { size: 13, color: C.grey })
  return svg(w, h, body)
}
FIGURES['image-loin'] = imageFig(15, { s: 13, hObj: 5, X0: 340, note: 'OA > 2f : image réelle, renversée, plus petite que l’objet' })
FIGURES['image-2f'] = imageFig(12, { s: 13, hObj: 4, X0: 300, note: 'OA = 2f : image réelle, renversée, de même taille que l’objet' })
FIGURES['image-entre-f-2f'] = imageFig(9, { X0: 230, w: 660, s: 8.5, note: 'f < OA < 2f : image réelle, renversée, plus grande que l’objet' })
FIGURES['image-au-foyer'] = imageFig(6, { X0: 260 })
FIGURES['image-loupe'] = imageFig(3.5, { X0: 380, s: 12, hObj: 3, note: 'OA < f : image virtuelle, droite, plus grande que l’objet (loupe)' })
FIGURES['appareil-photo'] = imageFig(20, { X0: 330, s: 14, f: 5, hObj: 6, w: 620, screen: 'pellicule', note: 'L’objectif (lentille convergente) forme sur la pellicule une image réelle et renversée' })

FIGURES['foyer-convergente'] = (() => {
  const o = optic({ h: 260, Y0: 130, half: 100 }); const Fp = o.P(o.f, 0)
  let s = o.base
  for (const y of [-7, -3.5, 3.5, 7]) { const I = o.P(0, y); s += rayC([o.P(-28, y), I, extendTo(I, Fp, Fp[0] + (Fp[0] - o.X0) * 1.6)]) }
  return svg(o.w, o.h, s + cote([o.X0, o.Y0 + 50], [Fp[0], o.Y0 + 50], 'f', { off: [0, 18], size: 16 }) + text([o.w / 2, o.h - 10], 'Un faisceau parallèle à l’axe converge au foyer image F′', { size: 13, color: C.grey }))
})()

// ═══ 18. Miroir plan ════════════════════════════════════════════════════════
FIGURES['reflexion-lois'] = (() => {
  const I = [230, 170], A = [100, 50], R = [360, 50], A2 = [100, 290]
  return svg(460, 320, hatch(30, 430, I[1], 1) + line(I, [I[0], 30], { color: C.grey, w: 1.6, dash: '6 4' }) + text([I[0] + 12, 40], 'N', { size: 15 }) +
    ray([A, I]) + ray([I, R], C.blue) + dot(A) + text([A[0] - 12, A[1]], 'A', { size: 15 }) + text([I[0] + 6, I[1] + 26], 'I', { size: 15 }) +
    path(`M${I[0] - 24},${I[1] - 22} A33,33 0 0 1 ${I[0]},${I[1] - 33}`, { color: C.purple, w: 2 }) + text([I[0] - 26, I[1] - 42], 'i', { size: 16, color: C.purple, italic: true }) +
    path(`M${I[0]},${I[1] - 33} A33,33 0 0 1 ${I[0] + 24},${I[1] - 22}`, { color: C.purple, w: 2 }) + text([I[0] + 26, I[1] - 42], 'r', { size: 16, color: C.purple, italic: true }) +
    line(A, A2, { color: C.grey, w: 1.2, dash: '4 4' }) + line(I, A2, { color: C.blue, w: 1.4, dash: '6 5' }) + dot(A2, { color: C.grey }) + text([A2[0] - 16, A2[1] + 4], 'A′', { size: 15, color: C.grey }) +
    text([110, 140], 'rayon incident', { size: 12, color: C.red }) + text([395, 140], 'rayon réfléchi', { size: 12, color: C.blue }))
})()
FIGURES['miroir-image'] = (() => {
  const mx = 260, A = [110, 200], A2 = [410, 200]
  let s = line([mx, 30], [mx, 260], { w: 3 })
  for (let y = 36; y < 260; y += 14) s += line([mx, y], [mx + 9, y - 9], { color: C.grey, w: 1.4 })
  for (const iy of [140, 90]) {
    const I = [mx, iy]; const out = [mx - 150, iy - (A2[1] - iy) * (150 / (A2[0] - mx))]
    s += ray([A, I]) + ray([I, out], C.blue) + line(I, A2, { color: C.blue, w: 1.4, dash: '6 5' })
  }
  s += line(A, A2, { color: C.grey, w: 1.2, dash: '4 4' }) + dot(A, { color: C.orange, r: 6 }) + dot(A2, { color: C.grey, r: 6 }) +
    text([A[0], A[1] + 26], 'A (objet)', { size: 14, color: C.orange }) + text([A2[0], A2[1] + 26], 'A′ (image)', { size: 14, color: C.grey }) +
    text([185, 222], 'd', { size: 14, italic: true }) + text([335, 222], 'd', { size: 14, italic: true }) + text([mx, 285], 'miroir', { size: 12, color: C.grey })
  return svg(470, 300, s)
})()

// ═══ Chimie ═════════════════════════════════════════════════════════════════
FIGURES['echelle-ph'] = (() => {
  const x0 = 30, w = 560, y = 60, step = w / 14
  let s = ''
  const col = (i) => i < 7 ? `hsl(${i * 8}, 85%, ${55 + i * 2}%)` : i === 7 ? '#22c55e' : `hsl(${200 + (i - 7) * 8}, 75%, ${60 - (i - 7) * 3}%)`
  for (let i = 0; i < 14; i++) s += `<rect x="${x0 + i * step}" y="${y}" width="${step}" height="34" fill="${col(i)}"/>`
  s += rect(x0, y, w, 34, { fill: 'none', color: C.ink, sw: 1.5 })
  for (let i = 0; i <= 14; i++) s += line([x0 + i * step, y + 34], [x0 + i * step, y + 42], { w: 1.4 }) + text([x0 + i * step, y + 58], String(i), { size: 13 })
  s += text([x0 + 3.5 * step, y - 14], 'ACIDE', { size: 15, color: C.red, weight: 700 }) + text([x0 + 7 * step, y - 14], 'NEUTRE', { size: 15, color: C.green, weight: 700 }) + text([x0 + 10.5 * step, y - 14], 'BASIQUE', { size: 15, color: C.blue, weight: 700 })
  s += arrow([x0 + 6.5 * step, y + 78], [x0 + 0.5 * step, y + 78], { color: C.red, w: 2 }) + text([x0 + 3.5 * step, y + 98], 'de plus en plus acide', { size: 12, color: C.red })
  s += arrow([x0 + 7.5 * step, y + 78], [x0 + 13.5 * step, y + 78], { color: C.blue, w: 2 }) + text([x0 + 10.5 * step, y + 98], 'de plus en plus basique', { size: 12, color: C.blue })
  return svg(620, 170, s)
})()

FIGURES['electrolyse'] = (() => {
  let s = rect(120, 120, 220, 120, { fill: 'rgba(56,189,248,0.18)', color: C.ink, rx: 6 })
  const tube = (x, h, label, color) => rect(x - 18, 70, 36, 130, { fill: 'rgba(255,255,255,0.6)', color: C.ink }) + `<rect x="${x - 16}" y="72" width="32" height="${h}" fill="${color}" opacity="0.35"/>` +
    line([x, 240], [x, 205], { w: 4 }) + text([x, 60], label, { size: 13, weight: 700, color })
  s += tube(180, 80, 'H₂ (2 V)', C.blue) + tube(280, 40, 'O₂ (V)', C.red)
  for (const [x, y] of [[176, 190], [184, 176], [178, 160], [282, 186], [278, 170]]) s += circle([x, y], 3, { w: 1.2, color: C.grey })
  s += line([180, 240], [180, 270]) + line([280, 240], [280, 270]) + wire([[180, 270], [200, 270]]) + wire([[260, 270], [280, 270]]) + wire([[200, 270], [260, 270]]) + battery([230, 270])
  s += text([150, 292], 'cathode (−)', { size: 12, color: C.blue }) + text([310, 292], 'anode (+)', { size: 12, color: C.red }) + text([230, 232], 'eau + soude', { size: 12, color: C.grey })
  return svg(460, 305, s)
})()

FIGURES['molecule-eau'] = (() => {
  const O = [200, 80], a = (104.5 / 2) * Math.PI / 180, L = 95
  const H1 = [O[0] - L * Math.sin(a), O[1] + L * Math.cos(a)], H2 = [O[0] + L * Math.sin(a), O[1] + L * Math.cos(a)]
  return svg(400, 200, line(O, H1, { w: 4, color: C.grey }) + line(O, H2, { w: 4, color: C.grey }) +
    circle(O, 30, { fill: '#ef4444', color: '#991b1b' }) + text([O[0], O[1] + 7], 'O', { size: 20, color: '#fff', weight: 700 }) +
    circle(H1, 20, { fill: '#f8fafc', color: C.ink }) + text([H1[0], H1[1] + 6], 'H', { size: 17, weight: 700 }) +
    circle(H2, 20, { fill: '#f8fafc', color: C.ink }) + text([H2[0], H2[1] + 6], 'H', { size: 17, weight: 700 }) +
    path(`M${O[0] - 38 * Math.sin(a) - 4},${O[1] + 38 * Math.cos(a)} Q${O[0]},${O[1] + 52} ${O[0] + 38 * Math.sin(a) + 4},${O[1] + 38 * Math.cos(a)}`, { color: C.purple, w: 1.8 }) +
    text([O[0], O[1] + 70], '≈ 105°', { size: 13, color: C.purple }) + text([O[0] + 85, O[1] + 25], 'd(O–H) = 0,096 nm', { size: 12, color: C.grey, anchor: 'start' }))
})()

FIGURES['mailles-cubiques'] = (() => {
  const cube = (ox, title, extra) => {
    const a = 90, d = 36, P = (x, y, z) => [ox + x * a + z * d, 190 - y * a - z * d]
    const v = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]
    const edges = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]
    let s = edges.map(([i, j]) => line(P(...v[i]), P(...v[j]), { w: 1.6, color: (i === 0 && j === 4) || (i === 3 && j === 0 && false) ? C.grey : C.ink })).join('')
    for (const p of v) s += circle(P(...p), 9, { fill: '#93c5fd', color: C.blue, w: 1.5 })
    for (const p of extra) s += circle(P(...p), 9, { fill: '#fca5a5', color: C.red, w: 1.5 })
    return s + text([ox + 63, 240], title, { size: 13, weight: 700 })
  }
  const faces = [[0.5, 0.5, 0], [0.5, 0.5, 1], [0.5, 0, 0.5], [0.5, 1, 0.5], [0, 0.5, 0.5], [1, 0.5, 0.5]]
  return svg(560, 255, cube(30, 'cubique simple', []) + cube(210, 'cubique centrée', [[0.5, 0.5, 0.5]]) + cube(390, 'cubique à faces centrées', faces))
})()

FIGURES['benzene'] = (() => {
  const c = [150, 110], r = 55
  const pts = Array.from({ length: 6 }, (_, i) => [c[0] + r * Math.cos(Math.PI / 6 + i * Math.PI / 3), c[1] + r * Math.sin(Math.PI / 6 + i * Math.PI / 3)])
  let s = poly(pts, { close: true, w: 2.4 })
  for (const i of [0, 2, 4]) { const a = pts[i], b = pts[(i + 1) % 6]; const m = (t) => [a[0] + (b[0] - a[0]) * t + (c[0] - (a[0] + b[0]) / 2) * 0.18, a[1] + (b[1] - a[1]) * t + (c[1] - (a[1] + b[1]) / 2) * 0.18]; s += line(m(0.18), m(0.82), { w: 2.2 }) }
  for (const p of pts) { const u = unit(sub(p, c)); const q = [p[0] + u[0] * 32, p[1] + u[1] * 32]; s += line([p[0] + u[0] * 4, p[1] + u[1] * 4], [q[0] - u[0] * 10, q[1] - u[1] * 10], { w: 1.8 }) + text([q[0], q[1] + 6], 'H', { size: 15 }) + text([p[0] - u[0] * 0, p[1] + 5], '', {}) }
  const c2 = [400, 110]
  const p2 = Array.from({ length: 6 }, (_, i) => [c2[0] + r * Math.cos(Math.PI / 6 + i * Math.PI / 3), c2[1] + r * Math.sin(Math.PI / 6 + i * Math.PI / 3)])
  s += poly(p2, { close: true, w: 2.4 }) + circle(c2, 32, { w: 2.2 })
  return svg(520, 230, s + text([150, 222], 'formule développée (C₆H₆)', { size: 12, color: C.grey }) + text([400, 222], 'notation simplifiée', { size: 12, color: C.grey }))
})()

FIGURES['tour-distillation'] = (() => {
  let s = rect(170, 30, 90, 330, { fill: '#f1f5f9', color: C.ink, rx: 10 })
  const fr = [['Gaz : butane, propane', '< 40 °C'], ['Essence', '40 – 180 °C'], ['Kérosène (pétrole lampant)', '180 – 250 °C'], ['Gazole', '250 – 350 °C'], ['Fioul (mazout)', '> 350 °C']]
  fr.forEach(([n, t], i) => { const y = 60 + i * 55; s += line([170, y + 18], [260, y + 18], { color: C.grey, w: 1.2, dash: '5 4' }) + arrow([260, y], [320, y], { color: C.blue, w: 2 }) + text([328, y + 5], n, { size: 13, anchor: 'start' }) + text([160, y + 5], t, { size: 11, color: C.grey, anchor: 'end' }) })
  s += arrow([260, 345], [320, 345], { color: C.ink, w: 2 }) + text([328, 350], 'Résidus : bitumes, paraffines', { size: 13, anchor: 'start' })
  s += arrow([60, 330], [170, 330], { color: C.red, w: 3 }) + text([60, 318], 'pétrole brut', { size: 12, color: C.red, anchor: 'start' }) + text([60, 352], 'chauffé à 370 °C', { size: 11, color: C.grey, anchor: 'start' })
  s += arrow([215, 330], [215, 50], { color: C.orange, w: 1.6, dash: '4 4', head: 8 }) + text([30, 30], 'haut : les plus légers', { size: 11, color: C.grey, anchor: 'start' })
  return svg(560, 380, s)
})()

export { FIGURES }

// ─── Écriture sur disque pour relecture ─────────────────────────────────────
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const dir = join(dirname(fileURLToPath(import.meta.url)), 'figures')
  mkdirSync(dir, { recursive: true })
  for (const [name, s] of Object.entries(FIGURES)) writeFileSync(join(dir, `${name}.svg`), s)
  console.log(`${Object.keys(FIGURES).length} figures écrites dans ${dir}`)
  const pngDir = process.argv.find((a) => a.startsWith('--png='))?.slice(6)
  if (pngDir) {
    const require = createRequire(import.meta.url)
    const sharp = require(require.resolve('sharp', { paths: [join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'apps', 'web', 'node_modules')] }))
    mkdirSync(pngDir, { recursive: true })
    for (const [name, s] of Object.entries(FIGURES)) await sharp(Buffer.from(s)).png().toFile(join(pngDir, `${name}.png`))
    console.log(`PNG dans ${pngDir}`)
  }
}
