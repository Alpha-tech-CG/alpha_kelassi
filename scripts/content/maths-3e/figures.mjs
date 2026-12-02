/**
 * Figures de géométrie dessinées en SVG pour les cours de Maths 3e.
 * Chaque figure est autoportante (fond blanc, traits sombres) pour rester
 * lisible en thème clair comme en thème sombre. Aucun logo, aucune source.
 *
 * `FIGURES` associe un nom (clé du placeholder {{fig:nom}}) à une chaîne SVG.
 * `node scripts/content/maths-3e/figures.mjs` écrit chaque figure dans
 * figures/<nom>.svg pour relecture / aperçu.
 */
import { writeFileSync, mkdirSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

// ─── Palette ───────────────────────────────────────────────────────────────
const C = {
  side: '#1e293b',       // traits principaux
  hyp: '#2563eb',        // côté mis en valeur (hypoténuse, droite étudiée)
  aux: '#16a34a',        // traits auxiliaires (hauteur, médiane)…
  dash: '#16a34a',
  mark: '#334155',       // marques d'angle droit
  arc: '#9333ea',        // arcs d'angles
  pt: '#0f172a',         // points
  lbl: '#0f172a',        // étiquettes de points
  len: '#475569',        // longueurs / mesures
  fillA: 'rgba(37,99,235,0.08)',
  fillB: 'rgba(22,163,74,0.10)',
  grid: '#e2e8f0',
  axis: '#64748b',
}
const FONT = "font-family='Segoe UI, system-ui, -apple-system, sans-serif'"

// ─── Primitives ──────────────────────────────────────────────────────────────
const n = (x) => Math.round(x * 100) / 100
export const svg = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img">` +
  `<rect x="0" y="0" width="${w}" height="${h}" fill="#ffffff"/>` + body + `</svg>`

export const line = (a, b, { color = C.side, w = 2.5, dash = '' } = {}) =>
  `<line x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}" stroke="${color}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''} stroke-linecap="round"/>`

export const polygon = (pts, { color = C.side, w = 2.5, fill = 'none' } = {}) =>
  `<polygon points="${pts.map((p) => `${n(p[0])},${n(p[1])}`).join(' ')}" fill="${fill}" stroke="${color}" stroke-width="${w}" stroke-linejoin="round"/>`

export const polyline = (pts, { color = C.side, w = 2.5, dash = '' } = {}) =>
  `<polyline points="${pts.map((p) => `${n(p[0])},${n(p[1])}`).join(' ')}" fill="none" stroke="${color}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''} stroke-linejoin="round" stroke-linecap="round"/>`

export const circle = (c, r, { color = C.side, w = 2.5, fill = 'none' } = {}) =>
  `<circle cx="${n(c[0])}" cy="${n(c[1])}" r="${n(r)}" fill="${fill}" stroke="${color}" stroke-width="${w}"/>`

export const dot = (p, { color = C.pt, r = 3.5 } = {}) =>
  `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${r}" fill="${color}"/>`

export const text = (p, s, { size = 16, color = C.lbl, weight = 600, anchor = 'middle', italic = false } = {}) =>
  `<text x="${n(p[0])}" y="${n(p[1])}" ${FONT} font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}"${italic ? ' font-style="italic"' : ''}>${s}</text>`

/** Point + étiquette décalée (dx,dy). */
export const labelPt = (p, label, dx = 0, dy = 0, opts = {}) =>
  dot(p, opts) + text([p[0] + dx, p[1] + dy], label, { size: 17, ...opts })

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]]
const len = (v) => Math.hypot(v[0], v[1])
const unit = (v) => { const l = len(v) || 1; return [v[0] / l, v[1] / l] }

/** Marque d'angle droit au sommet v, entre les directions de p1 et p2. */
export const rightAngle = (v, p1, p2, size = 14, { color = C.mark } = {}) => {
  const u1 = unit(sub(p1, v)), u2 = unit(sub(p2, v))
  const a = [v[0] + u1[0] * size, v[1] + u1[1] * size]
  const b = [v[0] + (u1[0] + u2[0]) * size, v[1] + (u1[1] + u2[1]) * size]
  const c = [v[0] + u2[0] * size, v[1] + u2[1] * size]
  return `<path d="M${n(a[0])},${n(a[1])} L${n(b[0])},${n(b[1])} L${n(c[0])},${n(c[1])}" fill="none" stroke="${color}" stroke-width="1.6"/>`
}

/** Arc d'angle au sommet v (de p1 vers p2), avec étiquette optionnelle. */
export const angleArc = (v, p1, p2, radius = 24, label = '', { color = C.arc } = {}) => {
  const a1 = Math.atan2(p1[1] - v[1], p1[0] - v[0])
  const a2 = Math.atan2(p2[1] - v[1], p2[0] - v[0])
  const s = [v[0] + radius * Math.cos(a1), v[1] + radius * Math.sin(a1)]
  const e = [v[0] + radius * Math.cos(a2), v[1] + radius * Math.sin(a2)]
  let d = a2 - a1; while (d <= -Math.PI) d += 2 * Math.PI; while (d > Math.PI) d -= 2 * Math.PI
  const large = Math.abs(d) > Math.PI ? 1 : 0
  const sweep = d > 0 ? 1 : 0
  const mid = a1 + d / 2
  const arc = `<path d="M${n(s[0])},${n(s[1])} A${radius},${radius} 0 ${large} ${sweep} ${n(e[0])},${n(e[1])}" fill="none" stroke="${color}" stroke-width="1.8"/>`
  const lab = label ? text([v[0] + (radius + 12) * Math.cos(mid), v[1] + (radius + 12) * Math.sin(mid) + 5], label, { size: 14, color }) : ''
  return arc + lab
}

/** Flèche de a vers b (pour les vecteurs). */
export const arrow = (a, b, { color = C.hyp, w = 2.5, dash = '' } = {}) => {
  const u = unit(sub(b, a)); const p = [-u[1], u[0]]; const s = 9
  const tip = b, L = [b[0] - u[0] * s + p[0] * s * 0.55, b[1] - u[1] * s + p[1] * s * 0.55]
  const R = [b[0] - u[0] * s - p[0] * s * 0.55, b[1] - u[1] * s - p[1] * s * 0.55]
  return `<line x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}" stroke="${color}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>` +
    `<path d="M${n(L[0])},${n(L[1])} L${n(tip[0])},${n(tip[1])} L${n(R[0])},${n(R[1])}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`
}

/** Ellipse (base en perspective). `back` = demi-arrière en pointillés. */
export const ellipse = (c, rx, ry, { color = C.side, w = 2.5, fill = 'none' } = {}) =>
  `<ellipse cx="${n(c[0])}" cy="${n(c[1])}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${color}" stroke-width="${w}"/>`

/** Petit segment de mesure au milieu de [a,b], décalé perpendiculairement. */
export const lenLabel = (a, b, s, off = 16) => {
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const u = unit(sub(b, a)); const p = [-u[1], u[0]]
  return text([m[0] + p[0] * off, m[1] + p[1] * off + 4], s, { size: 14, color: C.len, weight: 500 })
}

// ─── Catalogue des figures ────────────────────────────────────────────────────
export const FIGURES = {}

// Pythagore : triangle rectangle + hauteur issue de l'angle droit
FIGURES['py-hauteur'] = (() => {
  const A = [132, 100], B = [40, 250], Cp = [360, 250], H = [132, 250]
  return svg(400, 290,
    polygon([A, B, Cp], { fill: C.fillA }) +
    line(A, H, { color: C.aux, w: 2, dash: '6 5' }) +
    rightAngle(A, B, Cp) +
    rightAngle(H, A, Cp) +
    labelPt(A, 'A', 0, -10) + labelPt(B, 'B', -12, 6) + labelPt(Cp, 'C', 12, 6) +
    text([H[0], 268], 'H', { size: 17 }))
})()

// Pythagore : triangle rectangle « configuration du théorème »
FIGURES['py-triangle'] = (() => {
  const A = [90, 230], B = [90, 70], Cp = [330, 230]
  return svg(400, 280,
    polygon([A, B, Cp], { fill: C.fillA }) +
    line(B, Cp, { color: C.hyp, w: 3 }) +
    rightAngle(A, B, Cp) +
    labelPt(A, 'A', -14, 6) + labelPt(B, 'B', -14, 0) + labelPt(Cp, 'C', 14, 6) +
    lenLabel(A, B, 'c') + lenLabel(A, Cp, 'b', -16) + lenLabel(B, Cp, 'a', -16))
})()

// Diagonale d'un carré
FIGURES['py-carre'] = (() => {
  const A = [110, 70], B = [290, 70], Cp = [290, 250], D = [110, 250]
  return svg(400, 290,
    polygon([A, B, Cp, D], { fill: C.fillA }) +
    line(A, Cp, { color: C.hyp, w: 3 }) +
    rightAngle(B, A, Cp) +
    labelPt(A, 'A', -12, -6) + labelPt(B, 'B', 12, -6) + labelPt(Cp, 'C', 12, 16) + labelPt(D, 'D', -12, 16) +
    lenLabel(A, B, 'a', -16) + text([205, 150], 'd', { size: 15, color: C.hyp, italic: true }))
})()

// Hauteur d'un triangle équilatéral
FIGURES['py-equilateral'] = (() => {
  const B = [70, 250], Cp = [330, 250], A = [200, 250 - Math.sqrt(3) / 2 * 260], H = [200, 250]
  return svg(400, 290,
    polygon([A, B, Cp], { fill: C.fillB }) +
    line(A, H, { color: C.aux, w: 2, dash: '6 5' }) +
    rightAngle(H, A, Cp) +
    labelPt(A, 'A', 0, -10) + labelPt(B, 'B', -12, 6) + labelPt(Cp, 'C', 12, 6) +
    text([H[0], 268], 'H', { size: 17 }) +
    lenLabel(B, A, 'a', 16) + text([212, 170], 'h', { size: 15, color: C.aux, italic: true }))
})()

// Distance d'un point à une droite
FIGURES['py-distance'] = (() => {
  const P1 = [30, 210], P2 = [370, 210], M = [200, 60], H = [200, 210], E = [90, 210], G = [300, 210]
  return svg(400, 250,
    line(P1, P2, { color: C.side, w: 2.5 }) +
    line(M, H, { color: C.hyp, w: 2.5, dash: '6 5' }) +
    line(M, E, { color: C.len, w: 1.6 }) + line(M, G, { color: C.len, w: 1.6 }) +
    rightAngle(H, M, P2) +
    labelPt(M, 'M', 0, -10) + text([H[0], 230], 'H', { size: 17 }) +
    text([E[0], 230], 'E', { size: 15, color: C.len }) + text([G[0], 230], 'G', { size: 15, color: C.len }) +
    text([360, 200], '(D)', { size: 15, color: C.side }))
})()

// Thalès : configuration triangle, (MN) // (BC)
FIGURES['th-triangle'] = (() => {
  const A = [200, 40], B = [50, 250], Cp = [350, 250]
  const t = 0.45
  const M = [A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1])]
  const N = [A[0] + t * (Cp[0] - A[0]), A[1] + t * (Cp[1] - A[1])]
  return svg(400, 290,
    polygon([A, B, Cp], { fill: C.fillA }) +
    line(M, N, { color: C.hyp, w: 3 }) +
    labelPt(A, 'A', 0, -10) + labelPt(B, 'B', -12, 8) + labelPt(Cp, 'C', 12, 8) +
    labelPt(M, 'M', -14, 2) + labelPt(N, 'N', 14, 2))
})()

// Thalès : configuration « papillon » (AB) // (CD)
FIGURES['th-papillon'] = (() => {
  const A = [90, 55], B = [310, 55], O = [200, 145], Cp = [299, 226], D = [101, 226]
  return svg(400, 270,
    line(A, Cp, { color: C.side }) + line(B, D, { color: C.side }) +
    line(A, B, { color: C.hyp, w: 3 }) + line(D, Cp, { color: C.hyp, w: 3 }) +
    labelPt(A, 'A', -12, -2) + labelPt(B, 'B', 12, -2) +
    labelPt(Cp, 'C', 12, 12) + labelPt(D, 'D', -12, 12) + labelPt(O, 'O', 0, -10))
})()

// Théorème des milieux : I, J milieux de [AB], [AC]
FIGURES['tm-milieux'] = (() => {
  const A = [200, 40], B = [60, 250], Cp = [340, 250]
  const I = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], J = [(A[0] + Cp[0]) / 2, (A[1] + Cp[1]) / 2]
  return svg(400, 290,
    polygon([A, B, Cp], { fill: C.fillB }) +
    line(I, J, { color: C.hyp, w: 3 }) +
    labelPt(A, 'A', 0, -10) + labelPt(B, 'B', -12, 8) + labelPt(Cp, 'C', 12, 8) +
    labelPt(I, 'I', -14, 2) + labelPt(J, 'J', 14, 2))
})()

// Projection parallèle d'une droite sur une autre
FIGURES['proj-base'] = (() => {
  const A = [110, 70], B = [250, 70]
  const dir = [40, 150]
  const A2 = [A[0] + dir[0], A[1] + dir[1]], B2 = [B[0] + dir[0], B[1] + dir[1]]
  return svg(400, 250,
    line([60, 70], [330, 70], { color: C.side, w: 2.5 }) +
    line([110, 220], [360, 220], { color: C.side, w: 2.5 }) +
    line(A, A2, { color: C.aux, w: 1.8, dash: '6 5' }) + line(B, B2, { color: C.aux, w: 1.8, dash: '6 5' }) +
    labelPt(A, 'A', -4, -10) + labelPt(B, 'B', -4, -10) +
    labelPt(A2, "A'", -4, 20) + labelPt(B2, "B'", -4, 20) +
    text([340, 64], '(D)', { size: 14, color: C.len }) + text([368, 214], "(D')", { size: 14, color: C.len }))
})()

// Repère orthonormé et point M(3 ; 2)
FIGURES['rep-repere'] = (() => {
  const O = [60, 230], ux = 55, uy = 50
  const X = (k) => O[0] + k * ux, Y = (k) => O[1] - k * uy
  const M = [X(3), Y(2)]
  let ticks = ''
  for (let k = 1; k <= 5; k++) ticks += line([X(k), O[1] - 4], [X(k), O[1] + 4], { color: C.axis, w: 1.4 }) + text([X(k), O[1] + 20], String(k), { size: 12, color: C.len })
  for (let k = 1; k <= 3; k++) ticks += line([O[0] - 4, Y(k)], [O[0] + 4, Y(k)], { color: C.axis, w: 1.4 }) + text([O[0] - 16, Y(k) + 4], String(k), { size: 12, color: C.len })
  return svg(400, 270,
    ticks +
    arrow(O, [X(5.4), O[1]], { color: C.axis, w: 2 }) + arrow(O, [O[0], Y(4)], { color: C.axis, w: 2 }) +
    line(M, [M[0], O[1]], { color: C.aux, w: 1.6, dash: '5 4' }) + line(M, [O[0], M[1]], { color: C.aux, w: 1.6, dash: '5 4' }) +
    labelPt(M, '', 0, 0, { color: C.hyp }) + dot(M, { color: C.hyp, r: 4 }) +
    text([M[0] + 18, M[1] - 8], 'M(3 ; 2)', { size: 14, color: C.hyp }) +
    text([O[0] - 12, O[1] + 20], 'O', { size: 14, color: C.len }))
})()

// Droite y = ax + b dans un repère
FIGURES['dr-droite'] = (() => {
  const O = [50, 250], ux = 48, uy = 44
  const X = (k) => O[0] + k * ux, Y = (k) => O[1] - k * uy
  // y = 0.5 x + 1
  const f = (x) => 0.5 * x + 1
  const P1 = [X(0), Y(f(0))], P2 = [X(6), Y(f(6))]
  return svg(400, 280,
    arrow(O, [X(6.5), O[1]], { color: C.axis, w: 2 }) + arrow(O, [O[0], Y(5)], { color: C.axis, w: 2 }) +
    line(P1, P2, { color: C.hyp, w: 3 }) +
    dot(P1, { color: C.hyp, r: 4 }) + text([P1[0] - 16, P1[1] - 6], 'b', { size: 15, color: C.hyp, }) +
    text([O[0] - 12, O[1] + 18], 'O', { size: 13, color: C.len }) +
    text([X(5.4), Y(f(5.4)) - 12], 'y = ax + b', { size: 14, color: C.hyp }))
})()

// Angles inscrits : angle au centre AOB et angle inscrit AMB
FIGURES['ang-inscrit'] = (() => {
  const O = [200, 170], r = 120
  const M = [200, 50], A = [100, 236], B = [300, 236]
  return svg(400, 300,
    circle(O, r, { color: C.side, w: 2.2 }) +
    line(O, A, { color: C.arc, w: 2.4 }) + line(O, B, { color: C.arc, w: 2.4 }) +
    line(M, A, { color: C.hyp, w: 2.4 }) + line(M, B, { color: C.hyp, w: 2.4 }) +
    dot(O) + labelPt(M, 'M', 0, -10) + labelPt(A, 'A', -12, 8) + labelPt(B, 'B', 12, 8) +
    text([O[0] + 10, O[1] - 6], 'O', { size: 14 }))
})()

// Positions d'une droite et d'un cercle
FIGURES['pos-cercle'] = (() => {
  const O = [160, 150], r = 95
  return svg(400, 300,
    circle(O, r, { color: C.side, w: 2.4 }) + dot(O) + text([O[0] + 8, O[1] - 6], 'O', { size: 13 }) +
    line([30, 40], [370, 40], { color: C.len, w: 2.2 }) + text([332, 30], 'd > r', { size: 13, color: C.len }) +
    line([30, O[1] - r], [370, O[1] - r], { color: C.aux, w: 2.4 }) + text([322, O[1] - r - 8], 'd = r', { size: 13, color: C.aux }) +
    line([30, 200], [370, 200], { color: C.hyp, w: 2.4 }) + text([332, 222], 'd < r', { size: 13, color: C.hyp }))
})()

// Trigonométrie : triangle rectangle, angle en B
FIGURES['trig-triangle'] = (() => {
  const A = [95, 235], B = [95, 65], Cp = [335, 235]
  return svg(400, 285,
    polygon([A, B, Cp], { fill: C.fillA }) +
    line(B, Cp, { color: C.hyp, w: 3 }) +
    rightAngle(A, B, Cp) + angleArc(B, A, Cp, 34, '') +
    labelPt(A, 'A', -14, 6) + labelPt(B, 'B', -14, 0) + labelPt(Cp, 'C', 14, 6) +
    lenLabel(A, Cp, 'opposé', -18) + lenLabel(A, B, 'adjacent') + lenLabel(B, Cp, 'hypoténuse', -16))
})()

// Translation d'un triangle par un vecteur u
FIGURES['tr-translation'] = (() => {
  const A = [70, 205], B = [120, 110], Cp = [165, 215]
  const t = [160, -15]
  const A2 = [A[0] + t[0], A[1] + t[1]], B2 = [B[0] + t[0], B[1] + t[1]], C2 = [Cp[0] + t[0], Cp[1] + t[1]]
  return svg(400, 270,
    polygon([A, B, Cp], { fill: C.fillA }) +
    polygon([A2, B2, C2], { fill: C.fillB, color: C.aux }) +
    arrow(A, A2, { color: C.hyp, w: 2.2, dash: '6 5' }) +
    labelPt(A, 'A', -12, 6) + labelPt(B, 'B', -10, -6) + labelPt(Cp, 'C', 0, 20) +
    labelPt(A2, "A'", -12, 6) + labelPt(B2, "B'", -8, -6) + labelPt(C2, "C'", 6, 20) +
    text([(A[0] + A2[0]) / 2, (A[1] + A2[1]) / 2 - 10], 'u', { size: 15, color: C.hyp, italic: true }))
})()

// Pyramide à base carrée
FIGURES['sol-pyramide'] = (() => {
  const Fl = [110, 250], Fr = [250, 250], Br = [315, 205], Bl = [175, 205]
  const S = [205, 55], ctr = [(Fl[0] + Fr[0] + Br[0] + Bl[0]) / 4, (Fl[1] + Fr[1] + Br[1] + Bl[1]) / 4]
  return svg(400, 290,
    polyline([Bl, Br, Fr], { color: C.side, w: 1.6, dash: '5 4' }) +  // arêtes cachées
    line(S, Bl, { color: C.side, w: 1.6, dash: '5 4' }) +
    polyline([Fl, Fr], { color: C.side }) + line(Fl, Bl, { color: C.side }) +
    line(S, Fl, { color: C.side }) + line(S, Fr, { color: C.side }) + line(S, Br, { color: C.side }) +
    line(S, ctr, { color: C.aux, w: 1.8, dash: '6 5' }) + rightAngle(ctr, S, Fr, 10) +
    labelPt(S, 'S', 0, -10) + text([S[0] + 14, (S[1] + ctr[1]) / 2], 'h', { size: 15, color: C.aux, italic: true }))
})()

// Cône de révolution
FIGURES['sol-cone'] = (() => {
  const ctr = [200, 240], rx = 100, ry = 26, S = [200, 55]
  const L = [ctr[0] - rx, ctr[1]], R = [ctr[0] + rx, ctr[1]]
  return svg(400, 290,
    `<path d="M${ctr[0] - rx},${ctr[1]} A${rx},${ry} 0 0 0 ${ctr[0] + rx},${ctr[1]}" fill="none" stroke="${C.side}" stroke-width="1.6" stroke-dasharray="5 4"/>` +
    `<path d="M${ctr[0] - rx},${ctr[1]} A${rx},${ry} 0 0 1 ${ctr[0] + rx},${ctr[1]}" fill="none" stroke="${C.side}" stroke-width="2.4"/>` +
    line(S, L, { color: C.side }) + line(S, R, { color: C.side }) +
    line(S, ctr, { color: C.aux, w: 1.8, dash: '6 5' }) + line(ctr, R, { color: C.len, w: 1.6 }) +
    rightAngle(ctr, S, R, 10) + dot(ctr) +
    labelPt(S, 'S', 0, -10) + text([S[0] + 14, (S[1] + ctr[1]) / 2], 'h', { size: 15, color: C.aux, italic: true }) +
    text([(ctr[0] + R[0]) / 2, ctr[1] + 18], 'r', { size: 14, color: C.len, italic: true }))
})()

// Vecteurs : relation de Chasles
FIGURES['vec-somme'] = (() => {
  const A = [60, 220], B = [200, 70], Cp = [345, 205]
  const mAB = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], mBC = [(B[0] + Cp[0]) / 2, (B[1] + Cp[1]) / 2], mAC = [(A[0] + Cp[0]) / 2, (A[1] + Cp[1]) / 2]
  return svg(400, 260,
    arrow(A, B, { color: C.side }) + arrow(B, Cp, { color: C.side }) + arrow(A, Cp, { color: C.hyp, w: 3 }) +
    labelPt(A, 'A', -14, 4) + labelPt(B, 'B', 0, -12) + labelPt(Cp, 'C', 14, 4) +
    text([mAB[0] - 20, mAB[1]], 'AB', { size: 13, color: C.side, italic: true }) +
    text([mBC[0] + 22, mBC[1]], 'BC', { size: 13, color: C.side, italic: true }) +
    text([mAC[0], mAC[1] + 22], 'AC', { size: 13, color: C.hyp, italic: true }))
})()

// Coordonnées d'un vecteur dans un repère
FIGURES['vec-coord'] = (() => {
  const O = [50, 240], u = 38
  const X = (k) => O[0] + k * u, Y = (k) => O[1] - k * u
  const A = [X(1), Y(2)], B = [X(5), Y(4)], corner = [X(5), Y(2)]
  return svg(400, 270,
    arrow(O, [X(8), O[1]], { color: C.axis, w: 1.8 }) + arrow(O, [O[0], Y(5.4)], { color: C.axis, w: 1.8 }) +
    line(A, corner, { color: C.aux, w: 1.6, dash: '5 4' }) + line(corner, B, { color: C.aux, w: 1.6, dash: '5 4' }) +
    arrow(A, B, { color: C.hyp, w: 2.6 }) +
    labelPt(A, 'A', -12, 4) + labelPt(B, 'B', 12, -4) +
    text([(A[0] + corner[0]) / 2, A[1] + 18], '4', { size: 13, color: C.len }) +
    text([corner[0] + 14, (corner[1] + B[1]) / 2], '2', { size: 13, color: C.len }) +
    text([O[0] - 12, O[1] + 16], 'O', { size: 12, color: C.len }))
})()

// Système d'équations : intersection de deux droites
FIGURES['sys-graph'] = (() => {
  const O = [50, 250], u = 40
  const X = (k) => O[0] + k * u, Y = (k) => O[1] - k * u
  const P = [X(2), Y(3)]
  return svg(400, 290,
    arrow(O, [X(6.5), O[1]], { color: C.axis, w: 1.8 }) + arrow(O, [O[0], Y(5.6)], { color: C.axis, w: 1.8 }) +
    line([X(0.5), Y(0)], [X(3.6), Y(6.2)], { color: C.side, w: 2.4 }) +
    line([X(0), Y(5)], [X(5), Y(0)], { color: C.aux, w: 2.4 }) +
    line(P, [P[0], O[1]], { color: C.hyp, w: 1.4, dash: '5 4' }) + line(P, [O[0], P[1]], { color: C.hyp, w: 1.4, dash: '5 4' }) +
    dot(P, { color: C.hyp, r: 4.5 }) + text([P[0] + 42, P[1] - 8], '(2 ; 3)', { size: 13, color: C.hyp }) +
    text([O[0] - 12, O[1] + 16], 'O', { size: 12, color: C.len }))
})()

// Fonction affine et fonction linéaire
FIGURES['aff-graph'] = (() => {
  const O = [60, 160], u = 36
  const X = (k) => O[0] + k * u, Y = (k) => O[1] - k * u
  return svg(400, 250,
    arrow([O[0], O[1]], [X(7), O[1]], { color: C.axis, w: 1.8 }) + arrow([O[0], Y(2.3)], [O[0], Y(-2.3)], { color: C.axis, w: 1.8 }) +
    line([X(-0.6), Y(-0.6)], [X(2.3), Y(2.3)], { color: C.hyp, w: 2.6 }) +
    line([X(0), Y(2)], [X(6), Y(-1)], { color: C.aux, w: 2.6 }) +
    dot([X(0), Y(2)], { color: C.aux, r: 4 }) + text([X(0) - 16, Y(2) - 4], 'b', { size: 14, color: C.aux, italic: true }) +
    text([X(2.4), Y(2.4) - 2], 'y = ax', { size: 13, color: C.hyp }) +
    text([X(6), Y(-1) + 18], 'y = ax + b', { size: 13, color: C.aux }) +
    text([O[0] - 12, O[1] + 16], 'O', { size: 12, color: C.len }))
})()

// Diagramme en bâtons
FIGURES['stat-bar'] = (() => {
  const base = 240, x0 = 70, bw = 40, gap = 16, data = [3, 7, 10, 5, 5], sc = 16
  let bars = '', axis = line([x0 - 14, base], [x0 + 5 * (bw + gap), base], { color: C.axis, w: 1.8 }) + line([x0 - 14, base], [x0 - 14, 50], { color: C.axis, w: 1.8 })
  data.forEach((v, i) => {
    const x = x0 + i * (bw + gap), h = v * sc, y = base - h
    bars += `<rect x="${x}" y="${y}" width="${bw}" height="${h}" fill="${C.fillA}" stroke="${C.hyp}" stroke-width="2"/>`
    bars += text([x + bw / 2, y - 7], String(v), { size: 13, color: C.hyp })
    bars += text([x + bw / 2, base + 20], String(i), { size: 13, color: C.len, weight: 500 })
  })
  return svg(400, 275, axis + bars + text([x0 + 2.5 * (bw + gap), base + 44], 'valeur', { size: 12, color: C.len }))
})()

// Région solution d'un système d'inéquations
FIGURES['sys-region'] = (() => {
  const O = [60, 250], u = 36
  const X = (k) => O[0] + k * u, Y = (k) => O[1] - k * u
  const A = [X(0), Y(0)], B = [X(5), Y(0)], D = [X(0), Y(5)]
  return svg(400, 290,
    polygon([A, B, D], { fill: C.fillA, color: 'none' }) +
    arrow(O, [X(6.5), O[1]], { color: C.axis, w: 1.8 }) + arrow(O, [O[0], Y(6.3)], { color: C.axis, w: 1.8 }) +
    line(B, D, { color: C.hyp, w: 2.6 }) +
    text([X(3.3), Y(3)], 'x + y = 5', { size: 12, color: C.hyp }) +
    text([X(1.1), Y(1.1)], 'région', { size: 13, color: C.len }) +
    text([O[0] - 12, O[1] + 16], 'O', { size: 12, color: C.len }) +
    text([X(5), O[1] + 18], '5', { size: 12, color: C.len }) + text([O[0] - 14, Y(5) + 4], '5', { size: 12, color: C.len }))
})()

// Intervalle fermé [a ; b] sur la droite graduée
FIGURES['nl-intervalle'] = (() => {
  const y = 110, a = [130, y], b = [290, y]
  return svg(400, 160,
    arrow([40, y], [370, y], { color: C.side, w: 2 }) +
    line(a, b, { color: C.hyp, w: 5 }) +
    dot(a, { color: C.hyp, r: 6 }) + dot(b, { color: C.hyp, r: 6 }) +
    text([a[0], y + 28], 'a', { size: 16, color: C.lbl }) + text([b[0], y + 28], 'b', { size: 16, color: C.lbl }) +
    text([(a[0] + b[0]) / 2, y - 16], '[a ; b]', { size: 14, color: C.hyp }))
})()

// ─── Écriture sur disque pour relecture ────────────────────────────────────────
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const dir = join(dirname(fileURLToPath(import.meta.url)), 'figures')
  mkdirSync(dir, { recursive: true })
  for (const [name, s] of Object.entries(FIGURES)) writeFileSync(join(dir, `${name}.svg`), s)
  console.log(`${Object.keys(FIGURES).length} figures écrites dans ${dir}`)
}
