/**
 * Petits outils pour dessiner les figures des cours de 5e/4e en SVG (puis PNG via sharp).
 * Couleurs de Cognix : vert #0F8F4F, bleu #2563eb… ; texte en Arial, fond blanc.
 */
export const F = 'Arial, Helvetica, sans-serif'
export const C = {
  ink: '#111827', grey: '#6b7280', light: '#e5e7eb', green: '#0F8F4F', blue: '#2563eb', red: '#dc2626',
  orange: '#ea7a1f', purple: '#7c3aed', yellow: '#facc15', teal: '#0d9488', brown: '#92400e',
  greenL: '#dcfce7', blueL: '#dbeafe', redL: '#fee2e2', orangeL: '#ffedd5', purpleL: '#ede9fe', yellowL: '#fef9c3', greyL: '#f3f4f6',
}

export const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs>
${Object.entries(C).map(([n, c]) => `<marker id="a-${n}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${c}"/></marker>`).join('\n')}
<linearGradient id="rainbow" x1="0" x2="1" y1="0" y2="0">
<stop offset="0" stop-color="#b91c1c"/><stop offset="0.17" stop-color="#f97316"/><stop offset="0.33" stop-color="#facc15"/>
<stop offset="0.5" stop-color="#16a34a"/><stop offset="0.67" stop-color="#2563eb"/><stop offset="0.83" stop-color="#3a0ca3"/><stop offset="1" stop-color="#7b2cbf"/>
</linearGradient>
<linearGradient id="ph" x1="0" x2="1" y1="0" y2="0">
<stop offset="0" stop-color="#dc2626"/><stop offset="0.25" stop-color="#f97316"/><stop offset="0.42" stop-color="#facc15"/>
<stop offset="0.5" stop-color="#16a34a"/><stop offset="0.65" stop-color="#0d9488"/><stop offset="0.82" stop-color="#2563eb"/><stop offset="1" stop-color="#6d28d9"/>
</linearGradient>
<pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="#9ca3af" stroke-width="2"/></pattern>
</defs>
<rect width="100%" height="100%" fill="#ffffff"/>
${body}
</svg>`

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')

/** Texte ; « _x », « ^x », « _{..} », « ^{..} » donnent indices et exposants. */
export function t(x, y, s0, { size = 20, color = C.ink, anchor = 'start', weight = 'normal', style = 'normal' } = {}) {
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
/** Plusieurs lignes de texte centrées sur (x, y). */
export function tl(x, y, lines, o = {}) {
  const size = o.size ?? 18, lh = o.lh ?? size * 1.25
  const y0 = y - ((lines.length - 1) * lh) / 2 + size * 0.35
  return lines.map((l, i) => t(x, y0 + i * lh, l, { anchor: 'middle', ...o })).join('')
}
export const line = (x1, y1, x2, y2, { color = C.ink, w = 2, dash = '', arrow = '', start = '' } = {}) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ''}${arrow ? ` marker-end="url(#a-${arrow})"` : ''}${start ? ` marker-start="url(#a-${start})"` : ''}/>`
export const path = (d, { color = C.ink, w = 2, fill = 'none', dash = '', arrow = '', opacity = 1 } = {}) =>
  `<path d="${d}" stroke="${color}" stroke-width="${w}" fill="${fill}" fill-opacity="${opacity}" stroke-linejoin="round" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ''}${arrow ? ` marker-end="url(#a-${arrow})"` : ''}/>`
export const circle = (cx, cy, r, { color = C.ink, w = 2, fill = 'none', dash = '' } = {}) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" stroke="${color}" stroke-width="${w}" fill="${fill}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`
export const rect = (x, y, w, h, { color = C.ink, sw = 2, fill = 'none', r = 0, dash = '' } = {}) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" stroke="${color}" stroke-width="${sw}" fill="${fill}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`
export const dot = (x, y, { color = C.ink, r = 4 } = {}) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`
export const poly = (pts, o = {}) => path(`M${pts.map((p) => p.join(',')).join(' L')} Z`, o)
export const fmt = (v) => String(v).replace('.', ',')

/** Boîte arrondie avec un texte centré (une ou plusieurs lignes). */
export function box(x, y, w, h, lines, { fill = C.greenL, color = C.green, size = 18, weight = 'normal', textColor = C.ink, r = 10 } = {}) {
  return rect(x, y, w, h, { fill, color, r }) + tl(x + w / 2, y + h / 2, [].concat(lines), { size, weight, color: textColor })
}

// ---------- géométrie ----------
export const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1]]
export const add = (a, b) => [a[0] + b[0], a[1] + b[1]]
export const mul = (a, k) => [a[0] * k, a[1] * k]
export const len = (a) => Math.hypot(a[0], a[1])
export const unit = (a) => mul(a, 1 / len(a))
export const seg = (a, b, o) => line(a[0], a[1], b[0], b[1], o)
/** Étiquette d'un point placée à l'extérieur, dans la direction `dir` (vecteur). */
export function label(p, txt, dir = [0, -1], o = {}) {
  const d = unit(dir), off = o.off ?? 22
  return t(p[0] + d[0] * off, p[1] + d[1] * off + 7, txt, { anchor: 'middle', size: o.size ?? 22, weight: 'bold', color: o.color ?? C.ink, style: o.style ?? 'normal' })
}
/** Point marqué d'une croix. */
export const cross = (p, { color = C.ink, s = 6 } = {}) => line(p[0] - s, p[1] - s, p[0] + s, p[1] + s, { color, w: 2.5 }) + line(p[0] - s, p[1] + s, p[0] + s, p[1] - s, { color, w: 2.5 })
/** Petit carré d'angle droit au sommet `o`, entre les directions vers a et b. */
export function rightAngle(o, a, b, s = 16, color = C.ink) {
  const u = mul(unit(sub(a, o)), s), v = mul(unit(sub(b, o)), s)
  const p1 = add(o, u), p2 = add(add(o, u), v), p3 = add(o, v)
  return path(`M${p1} L${p2} L${p3}`, { color, w: 1.8 })
}
/** Arc d'angle au sommet `o` entre a et b (sens le plus court). */
export function angleArc(o, a, b, r = 34, { color = C.orange, w = 2.5, fill = 'none', txt = '', tr = r + 22, size = 18 } = {}) {
  const a1 = Math.atan2(a[1] - o[1], a[0] - o[0]), a2 = Math.atan2(b[1] - o[1], b[0] - o[0])
  let d = a2 - a1
  while (d > Math.PI) d -= 2 * Math.PI
  while (d < -Math.PI) d += 2 * Math.PI
  const p1 = [o[0] + r * Math.cos(a1), o[1] + r * Math.sin(a1)], p2 = [o[0] + r * Math.cos(a1 + d), o[1] + r * Math.sin(a1 + d)]
  const sweep = d > 0 ? 1 : 0
  const am = a1 + d / 2
  const arc = fill === 'none'
    ? path(`M${p1} A${r},${r} 0 0 ${sweep} ${p2}`, { color, w })
    : path(`M${o} L${p1} A${r},${r} 0 0 ${sweep} ${p2} Z`, { color, w, fill, opacity: 0.35 })
  return arc + (txt ? t(o[0] + tr * Math.cos(am), o[1] + tr * Math.sin(am) + 6, txt, { anchor: 'middle', size, color, weight: 'bold' }) : '')
}
/** Codage de longueur : n petits traits au milieu de [a b]. */
export function ticks(a, b, n = 1, { color = C.red, s = 9 } = {}) {
  const m = mid(a, b), u = unit(sub(b, a)), v = [-u[1], u[0]]
  let out = ''
  for (let i = 0; i < n; i++) {
    const c = add(m, mul(u, (i - (n - 1) / 2) * 7))
    out += seg(add(c, mul(v, s)), add(c, mul(v, -s)), { color, w: 2.5 })
  }
  return out
}
/** Flèche de parallélisme (chevron) au milieu de [a b]. */
export function parMark(a, b, n = 1, { color = C.blue } = {}) {
  const m = mid(a, b), u = unit(sub(b, a)), v = [-u[1], u[0]]
  let out = ''
  for (let i = 0; i < n; i++) {
    const c = add(m, mul(u, i * 9 - ((n - 1) * 9) / 2 + 4))
    out += path(`M${add(add(c, mul(u, -9)), mul(v, 7))} L${c} L${add(add(c, mul(u, -9)), mul(v, -7))}`, { color, w: 2.5 })
  }
  return out
}
/** Longueur écrite le long de [a b], décalée du côté `side` (+1 / -1). */
export function segLabel(a, b, txt, side = 1, o = {}) {
  const m = mid(a, b), u = unit(sub(b, a)), v = mul([-u[1], u[0]], side * (o.off ?? 20))
  return t(m[0] + v[0], m[1] + v[1] + 7, txt, { anchor: 'middle', size: o.size ?? 19, color: o.color ?? C.ink, weight: o.weight ?? 'normal', style: o.style ?? 'normal' })
}

// ---------- électricité (symboles normalisés, fil horizontal ou vertical) ----------
/** Symboles centrés en (x, y) ; `vertical` tourne le symbole d'un quart de tour. */
export const ELEC = {
  lampe: (x, y) => circle(x, y, 18, { fill: '#fff' }) + line(x - 12.7, y - 12.7, x + 12.7, y + 12.7) + line(x - 12.7, y + 12.7, x + 12.7, y - 12.7),
  moteur: (x, y) => circle(x, y, 18, { fill: '#fff' }) + t(x, y + 7, 'M', { anchor: 'middle', size: 20, weight: 'bold' }),
  ampere: (x, y) => circle(x, y, 18, { fill: '#fff' }) + t(x, y + 7, 'A', { anchor: 'middle', size: 20, weight: 'bold', color: C.red }),
  volt: (x, y) => circle(x, y, 18, { fill: '#fff' }) + t(x, y + 7, 'V', { anchor: 'middle', size: 20, weight: 'bold', color: C.blue }),
  ohm: (x, y) => circle(x, y, 18, { fill: '#fff' }) + t(x, y + 7, 'Ω', { anchor: 'middle', size: 20, weight: 'bold', color: C.purple }),
  resistance: (x, y) => rect(x - 26, y - 10, 52, 20, { fill: '#fff' }),
  pile: (x, y) => rect(x - 12, y - 30, 24, 60, { color: '#fff', fill: '#fff', sw: 0 }) + line(x - 6, y - 28, x - 6, y + 28, { w: 3 }) + line(x + 6, y - 14, x + 6, y + 14, { w: 6 }) + t(x - 18, y - 22, '+', { anchor: 'middle', size: 18, color: C.red, weight: 'bold' }) + t(x + 20, y - 18, '–', { anchor: 'middle', size: 18, weight: 'bold' }),
  interO: (x, y) => rect(x - 22, y - 26, 44, 30, { color: '#fff', fill: '#fff', sw: 0 }) + dot(x - 20, y, { r: 3.5 }) + dot(x + 20, y, { r: 3.5 }) + line(x - 20, y, x + 16, y - 20, { w: 2.5 }),
  interF: (x, y) => dot(x - 20, y, { r: 3.5 }) + dot(x + 20, y, { r: 3.5 }) + line(x - 20, y, x + 20, y - 3, { w: 2.5 }),
  del: (x, y) => circle(x, y, 0) + path(`M${x - 12},${y - 14} L${x - 12},${y + 14} L${x + 12},${y} Z`, { fill: '#fff' }) + line(x + 12, y - 14, x + 12, y + 14, { w: 2.5 }) + line(x + 2, y - 18, x + 12, y - 30, { arrow: 'ink', w: 1.8 }) + line(x + 10, y - 14, x + 20, y - 26, { arrow: 'ink', w: 1.8 }),
}
/** Place un symbole sur un fil : `vertical` = fil vertical. Le fil sous le symbole est masqué. */
export function comp(kind, x, y, { vertical = false, name = '', nameSide = 1 } = {}) {
  const mask = vertical ? rect(x - 4, y - 26, 8, 52, { color: '#fff', fill: '#fff', sw: 0 }) : rect(x - 26, y - 4, 52, 8, { color: '#fff', fill: '#fff', sw: 0 })
  let g = ELEC[kind](0, 0)
  if (vertical && ['pile', 'interO', 'interF', 'resistance', 'del'].includes(kind)) g = `<g transform="rotate(90)">${g}</g>`
  const lab = name ? t(vertical ? x + 34 * nameSide : x, vertical ? y + 7 : y - 30 * nameSide + (nameSide > 0 ? 0 : 12), name, { anchor: vertical ? (nameSide > 0 ? 'start' : 'end') : 'middle', size: 18, weight: 'bold', color: C.green }) : ''
  return mask + `<g transform="translate(${x},${y})">${g}</g>` + lab
}
export const wire = (pts, o = {}) => path(`M${pts.map((p) => p.join(',')).join(' L')}`, { w: 2.5, ...o })

// ---------- graphiques ----------
export function axes(x0, y0, x1, y1, { xl = '', yl = '', color = C.ink } = {}) {
  return line(x0, y0, x1, y0, { arrow: 'ink', color }) + line(x0, y0, x0, y1, { arrow: 'ink', color }) +
    (xl ? t(x1, y0 + 30, xl, { anchor: 'end', size: 17, style: 'italic' }) : '') + (yl ? t(x0 + 10, y1 + 4, yl, { size: 17, style: 'italic' }) : '')
}
/** Diagramme circulaire. parts = [[libellé, valeur, couleur]]. */
export function pie(cx, cy, r, parts, { labels = true, size = 17, pct = true } = {}) {
  const total = parts.reduce((s, p) => s + p[1], 0)
  let a = -Math.PI / 2, out = ''
  for (const [lab, v, col] of parts) {
    const da = (v / total) * 2 * Math.PI
    const p1 = [cx + r * Math.cos(a), cy + r * Math.sin(a)], p2 = [cx + r * Math.cos(a + da), cy + r * Math.sin(a + da)]
    out += path(`M${cx},${cy} L${p1} A${r},${r} 0 ${da > Math.PI ? 1 : 0} 1 ${p2} Z`, { fill: col, color: '#fff', w: 2 })
    if (labels && v / total >= 0.05) {
      const am = a + da / 2, rr = r * 0.62
      out += t(cx + rr * Math.cos(am), cy + rr * Math.sin(am) + 6, pct ? `${Math.round((v / total) * 100)} %` : lab, { anchor: 'middle', size, color: '#fff', weight: 'bold' })
    }
    a += da
  }
  return out
}
/** Légende : carrés de couleur + libellés, verticalement. */
export const legend = (x, y, items, { size = 17, gap = 30 } = {}) =>
  items.map(([lab, col], i) => rect(x, y + i * gap - 13, 18, 18, { fill: col, color: col, r: 3 }) + t(x + 28, y + i * gap + 2, lab, { size })).join('')
