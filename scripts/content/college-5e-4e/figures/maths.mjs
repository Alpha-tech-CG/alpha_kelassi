// Figures de mathématiques 5e et 4e.
import {
  C, svg, t, tl, line, path, circle, rect, dot, poly, box, mid, sub, add, mul, unit, seg, label, cross,
  rightAngle, angleArc, ticks, parMark, segLabel, axes, pie, legend, fmt,
} from './lib.mjs'

export const FIG = {}
const fig = (key, caption, s) => { FIG[key] = { caption, svg: s } }

// ---------------- 5e ----------------
{ // droite graduée
  const x0 = 70, u = 70, y = 120, X = (v) => x0 + (v + 5) * u
  let b = line(40, y, 860, y, { arrow: 'ink', w: 2.5 })
  for (let v = -5; v <= 5; v++) b += line(X(v), y - 8, X(v), y + 8) + t(X(v), y + 36, v > 0 ? `+${v}` : v < 0 ? `–${-v}` : '0', { anchor: 'middle', size: 18, weight: v === 0 ? 'bold' : 'normal' })
  b += rect(X(-5) - 10, y - 70, X(0) - X(-5) + 10, 28, { fill: C.redL, color: C.redL, r: 6 }) + t((X(-5) + X(0)) / 2, y - 50, 'nombres négatifs', { anchor: 'middle', size: 17, color: C.red, weight: 'bold' })
  b += rect(X(0), y - 70, X(5) - X(0) + 10, 28, { fill: C.greenL, color: C.greenL, r: 6 }) + t((X(0) + X(5)) / 2, y - 50, 'nombres positifs', { anchor: 'middle', size: 17, color: C.green, weight: 'bold' })
  b += dot(X(-2), y, { color: C.blue, r: 7 }) + t(X(-2), y - 16, 'A(–2)', { anchor: 'middle', size: 19, weight: 'bold', color: C.blue })
  b += dot(X(3.5), y, { color: C.orange, r: 7 }) + t(X(3.5), y - 16, 'B(+3,5)', { anchor: 'middle', size: 19, weight: 'bold', color: C.orange })
  b += dot(X(-3.5), y, { color: C.orange, r: 7 }) + t(X(-3.5), y - 16, 'C(–3,5)', { anchor: 'middle', size: 19, weight: 'bold', color: C.orange })
  b += path(`M${X(-3.5)},${y + 50} Q${X(-1.75)},${y + 85} ${X(0)},${y + 50}`, { color: C.orange, dash: '6 5' }) + path(`M${X(0)},${y + 50} Q${X(1.75)},${y + 85} ${X(3.5)},${y + 50}`, { color: C.orange, dash: '6 5' })
  b += t(X(0), y + 100, '+3,5 et –3,5 sont opposés : même distance à zéro (3,5)', { anchor: 'middle', size: 18, color: C.orange })
  fig('m5-droite-graduee', 'Sur une droite graduée, chaque point a une abscisse : A a pour abscisse –2 ; B et C ont des abscisses opposées', svg(900, 240, b))
}
{ // repère
  const O = [330, 230], u = 50, P = (x, y) => [O[0] + x * u, O[1] - y * u]
  let b = ''
  for (let i = -5; i <= 6; i++) b += line(P(i, -4)[0], P(i, -4)[1], P(i, 4)[0], P(i, 4)[1], { color: C.light, w: 1 })
  for (let j = -4; j <= 4; j++) b += line(P(-5, j)[0], P(-5, j)[1], P(6, j)[0], P(6, j)[1], { color: C.light, w: 1 })
  b += line(P(-5, 0)[0], O[1], P(6.4, 0)[0], O[1], { arrow: 'ink' }) + line(O[0], P(0, -4)[1], O[0], P(0, 4.4)[1], { arrow: 'ink' })
  b += t(P(6.3, 0)[0], O[1] + 28, 'abscisses', { anchor: 'end', size: 16, style: 'italic' }) + t(O[0] + 10, P(0, 4.3)[1] + 6, 'ordonnées', { size: 16, style: 'italic' })
  b += t(O[0] - 12, O[1] + 22, 'O', { anchor: 'end', size: 19, weight: 'bold' }) + t(P(1, 0)[0], O[1] + 22, '1', { anchor: 'middle', size: 16 }) + t(O[0] - 10, P(0, 1)[1] + 6, '1', { anchor: 'end', size: 16 })
  const B = P(3, -1), A = P(-2, 2)
  b += line(B[0], O[1], B[0], B[1], { color: C.orange, dash: '6 5' }) + line(O[0], B[1], B[0], B[1], { color: C.orange, dash: '6 5' }) + dot(...B, { color: C.orange, r: 7 }) + t(B[0] + 12, B[1] + 26, 'B(3 ; –1)', { size: 20, weight: 'bold', color: C.orange })
  b += line(A[0], O[1], A[0], A[1], { color: C.blue, dash: '6 5' }) + line(O[0], A[1], A[0], A[1], { color: C.blue, dash: '6 5' }) + dot(...A, { color: C.blue, r: 7 }) + t(A[0] - 12, A[1] - 12, 'A(–2 ; 2)', { anchor: 'end', size: 20, weight: 'bold', color: C.blue })
  b += box(660, 120, 220, 110, ['On lit d\'abord', "l'abscisse (→),", "puis l'ordonnée (↑)"], { size: 18 })
  fig('m5-repere', 'Dans un repère, un point a deux coordonnées : son abscisse puis son ordonnée', svg(900, 450, b))
}
{ // addition sur la droite
  const x0 = 60, u = 75, y = 150, X = (v) => x0 + (v + 8) * u
  let b = line(40, y, 860, y, { arrow: 'ink', w: 2.5 })
  for (let v = -8; v <= 2; v++) b += line(X(v), y - 8, X(v), y + 8) + t(X(v), y + 34, v > 0 ? `+${v}` : v < 0 ? `–${-v}` : '0', { anchor: 'middle', size: 18 })
  b += path(`M${X(0)},${y - 12} Q${X(-3.5)},${y - 100} ${X(-7)},${y - 12}`, { color: C.red, w: 3, arrow: 'red' }) + t(X(-3.5), y - 66, '–7 : on recule de 7', { anchor: 'middle', size: 18, color: C.red, weight: 'bold' })
  b += path(`M${X(-7)},${y + 50} Q${X(-5)},${y + 110} ${X(-3)},${y + 50}`, { color: C.green, w: 3, arrow: 'green' }) + t(X(-5), y + 118, '+4 : on avance de 4', { anchor: 'middle', size: 18, color: C.green, weight: 'bold' })
  b += dot(X(-3), y, { color: C.blue, r: 8 }) + box(X(-1.6), y + 55, 250, 48, '(–7) + (+4) = –3', { size: 21, weight: 'bold', fill: C.blueL, color: C.blue })
  fig('m5-addition-relatifs', 'Additionner sur la droite graduée : partir de 0, reculer de 7, puis avancer de 4 : on arrive à –3', svg(900, 300, b))
}
// barres de fractions
function bar(x, y, w, h, n, k, color, txt) {
  let b = ''
  for (let i = 0; i < n; i++) b += rect(x + (i * w) / n, y, w / n, h, { fill: i < k ? color : '#fff', color: C.ink, sw: 2 })
  return b + t(x + w + 18, y + h / 2 + 8, txt, { size: 24, weight: 'bold' })
}
fig('m5-fractions-egales', 'Fractions égales : 3/4 et 6/8 représentent la même part de la bande',
  svg(900, 270, bar(60, 40, 640, 60, 4, 3, C.green, '3/4') + bar(60, 150, 640, 60, 8, 6, C.blue, '6/8') +
    line(540, 20, 540, 230, { color: C.red, dash: '8 6', w: 2.5 }) + t(60, 255, 'On multiplie le numérateur et le dénominateur par 2 : 3/4 = (3 × 2)/(4 × 2) = 6/8', { size: 18, color: C.grey })))
fig('m5-fractions-somme', 'Même dénominateur : on ajoute les numérateurs. Sinon, on réduit d\'abord au même dénominateur',
  svg(900, 330, bar(60, 30, 560, 50, 7, 3, C.green, '3/7') + t(60, 115, '+', { size: 26, weight: 'bold' }) +
    (() => { let b = ''; for (let i = 0; i < 7; i++) b += rect(60 + (i * 560) / 7, 130, 80, 50, { fill: i >= 3 && i < 5 ? C.orange : '#fff' }); return b + t(640, 163, '2/7', { size: 24, weight: 'bold' }) })() +
    t(60, 215, '=', { size: 26, weight: 'bold' }) +
    (() => { let b = ''; for (let i = 0; i < 7; i++) b += rect(60 + (i * 560) / 7, 230, 80, 50, { fill: i < 3 ? C.green : i < 5 ? C.orange : '#fff' }); return b + t(640, 263, '5/7', { size: 24, weight: 'bold', color: C.blue }) })() +
    t(60, 315, '3/7 + 2/7 = (3 + 2)/7 = 5/7 : le dénominateur ne change pas', { size: 18, color: C.grey })))
{ // produit de fractions : 2/5 × 3/4
  const x = 80, y = 40, W = 500, H = 320
  let b = ''
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
    const inA = i < 2, inB = j < 3
    b += rect(x + (i * W) / 5, y + (j * H) / 4, W / 5, H / 4, { fill: inA && inB ? C.purple : inA ? C.blueL : inB ? C.orangeL : '#fff', color: C.ink, sw: 2 })
  }
  b += t(x + W / 5, y - 12, '2/5 de la largeur', { anchor: 'middle', size: 17, color: C.blue, weight: 'bold' })
  b += t(x - 14, y + (3 * H) / 8, '3/4', { anchor: 'end', size: 20, color: C.orange, weight: 'bold' })
  b += box(620, 120, 260, 150, ['2/5 × 3/4', '= (2 × 3)/(5 × 4)', '= 6/20 = 3/10'], { size: 22, fill: C.purpleL, color: C.purple, weight: 'bold' })
  b += t(620, 310, '6 cases violettes sur 20', { size: 18, color: C.purple })
  fig('m5-fraction-produit', 'Les 2/5 des 3/4 du rectangle : 6 cases sur 20, soit 2/5 × 3/4 = 6/20 = 3/10', svg(900, 390, b))
}
{ // distributivité
  const x = 80, y = 50, k = 150, a = 330, bb = 220
  let b = rect(x, y, a, k, { fill: C.greenL, color: C.green, sw: 2.5 }) + rect(x + a, y, bb, k, { fill: C.blueL, color: C.blue, sw: 2.5 })
  b += tl(x + a / 2, y + k / 2, ['k × a'], { size: 26, weight: 'bold', color: C.green }) + tl(x + a + bb / 2, y + k / 2, ['k × b'], { size: 26, weight: 'bold', color: C.blue })
  b += line(x, y + k + 25, x + a, y + k + 25, { arrow: 'green', start: 'green', color: C.green }) + t(x + a / 2, y + k + 52, 'a', { anchor: 'middle', size: 22, style: 'italic', weight: 'bold' })
  b += line(x + a, y + k + 25, x + a + bb, y + k + 25, { arrow: 'blue', start: 'blue', color: C.blue }) + t(x + a + bb / 2, y + k + 52, 'b', { anchor: 'middle', size: 22, style: 'italic', weight: 'bold' })
  b += line(x - 25, y, x - 25, y + k, { arrow: 'ink', start: 'ink' }) + t(x - 40, y + k / 2 + 8, 'k', { anchor: 'end', size: 22, style: 'italic', weight: 'bold' })
  b += t(x + (a + bb) / 2, y + k + 100, 'Aire du grand rectangle :  k(a + b) = ka + kb', { anchor: 'middle', size: 24, weight: 'bold' })
  b += t(x + (a + bb) / 2, y + k + 132, 'développer →        ← factoriser', { anchor: 'middle', size: 18, color: C.grey })
  fig('m5-distributivite', "La distributivité vue avec des aires : l'aire k(a + b) est la somme des aires ka et kb", svg(720, 350, b))
}
{ // proportionnalité : graphique
  const O = [90, 330], sx = 80, sy = 0.055, P = (m, p) => [O[0] + m * sx, O[1] - p * sy]
  let b = axes(O[0], O[1], 860, 30, { xl: 'masse (kg)', yl: 'prix (F)' })
  for (let m = 1; m <= 9; m++) b += line(P(m, 0)[0], O[1] - 5, P(m, 0)[0], O[1] + 5) + t(P(m, 0)[0], O[1] + 26, m, { anchor: 'middle', size: 16 })
  for (let p = 1000; p <= 5000; p += 1000) b += line(O[0] - 5, P(0, p)[1], O[0] + 5, P(0, p)[1]) + t(O[0] - 10, P(0, p)[1] + 6, p.toLocaleString('fr-FR').replace(/ /g, ' '), { anchor: 'end', size: 15 })
  b += line(...O, ...P(9.2, 9.2 * 600), { color: C.green, w: 2.5, dash: '8 6' })
  for (const [m, p] of [[1, 600], [3, 1800], [8, 4800]]) b += line(P(m, 0)[0], O[1], ...P(m, p), { color: C.grey, dash: '4 5', w: 1.5 }) + line(O[0], P(m, p)[1], ...P(m, p), { color: C.grey, dash: '4 5', w: 1.5 }) + dot(...P(m, p), { color: C.red, r: 7 })
  b += box(470, 210, 380, 70, ['Points alignés avec l\'origine :', 'prix = 600 × masse'], { size: 18, fill: C.greenL })
  fig('m5-proportionnalite', "Les points d'une situation de proportionnalité sont alignés avec l'origine du repère (prix du kilo : 600 F)", svg(900, 380, b))
}
{ // symétrie centrale
  const O = [450, 220], A = [190, 120], B = [300, 70], Cc = [280, 200]
  const s = (p) => [2 * O[0] - p[0], 2 * O[1] - p[1]]
  let b = poly([A, B, Cc], { fill: C.blueL, color: C.blue, w: 3 }) + poly([s(A), s(B), s(Cc)], { fill: C.orangeL, color: C.orange, w: 3 })
  for (const [p, n] of [[A, 'A'], [B, 'B'], [Cc, 'C']]) {
    b += seg(p, s(p), { color: C.grey, dash: '6 6', w: 1.5 }) + ticks(p, O, 1, { color: C.green }) + ticks(O, s(p), 1, { color: C.green })
    b += label(p, n, sub(p, O), { color: C.blue }) + label(s(p), n + "'", sub(s(p), O), { color: C.orange })
  }
  b += cross(O, { color: C.red }) + t(O[0] + 14, O[1] + 28, 'O', { size: 22, weight: 'bold', color: C.red })
  b += t(450, 420, 'O est le milieu de [AA\'], de [BB\'] et de [CC\'] : un demi-tour autour de O', { anchor: 'middle', size: 18, color: C.grey })
  fig('m5-symetrie-centrale', "Le triangle A'B'C' est le symétrique du triangle ABC par rapport au point O", svg(900, 440, b))
}
{ // parallélogramme
  const A = [120, 300], B = [520, 300], D = [260, 80], Cc = add(D, sub(B, A)), O = mid(A, Cc)
  let b = poly([A, B, Cc, D], { fill: C.greenL, color: C.green, w: 3 })
  b += seg(A, Cc, { color: C.blue, w: 2 }) + seg(B, D, { color: C.blue, w: 2 })
  b += parMark(A, B, 1) + parMark(D, Cc, 1) + parMark(A, D, 2) + parMark(B, Cc, 2)
  b += ticks(A, O, 1, { color: C.red }) + ticks(O, Cc, 1, { color: C.red }) + ticks(B, O, 2, { color: C.orange }) + ticks(O, D, 2, { color: C.orange })
  b += label(A, 'A', [-1, 1]) + label(B, 'B', [1, 1]) + label(Cc, 'C', [1, -1]) + label(D, 'D', [-1, -1]) + dot(...O, { r: 5 }) + t(O[0], O[1] + 30, 'O', { anchor: 'middle', size: 20, weight: 'bold' })
  b += box(700, 70, 190, 270, ['Côtés opposés', 'parallèles', 'et de même', 'longueur.', '', 'Diagonales :', 'même milieu O.'], { size: 17, fill: '#fff', color: C.green })
  fig('m5-parallelogramme', 'Le parallélogramme ABCD : côtés opposés parallèles (flèches) et de même longueur ; ses diagonales se coupent en leur milieu O', svg(900, 380, b))
}
{ // parallélogrammes particuliers
  let b = ''
  const shape = (pts, x0, name, col, colL, diagMarks) => {
    const P = pts.map((p) => add(p, [x0, 0]))
    let s = poly(P, { fill: colL, color: col, w: 3 }) + seg(P[0], P[2], { color: C.grey, w: 1.5 }) + seg(P[1], P[3], { color: C.grey, w: 1.5 })
    s += diagMarks(P)
    return s + t(x0 + 130, 310, name, { anchor: 'middle', size: 22, weight: 'bold', color: col })
  }
  b += shape([[30, 70], [230, 70], [230, 220], [30, 220]], 0, 'Rectangle', C.blue, C.blueL, (P) => rightAngle(P[0], P[1], P[3], 14) + rightAngle(P[1], P[2], P[0], 14) + rightAngle(P[2], P[3], P[1], 14) + rightAngle(P[3], P[0], P[2], 14))
  b += t(130, 340, 'diagonales de même longueur', { anchor: 'middle', size: 16, color: C.grey })
  b += shape([[130, 40], [220, 145], [130, 250], [40, 145]], 300, 'Losange', C.orange, C.orangeL, (P) => ticks(P[0], P[1], 1) + ticks(P[1], P[2], 1) + ticks(P[2], P[3], 1) + ticks(P[3], P[0], 1) + rightAngle(mid(P[0], P[2]), P[0], P[1], 14, C.orange))
  b += t(430, 340, 'diagonales perpendiculaires', { anchor: 'middle', size: 16, color: C.grey })
  b += shape([[50, 60], [210, 60], [210, 220], [50, 220]], 600, 'Carré', C.purple, C.purpleL, (P) => ticks(P[0], P[1], 1) + ticks(P[1], P[2], 1) + ticks(P[2], P[3], 1) + ticks(P[3], P[0], 1) + rightAngle(P[0], P[1], P[3], 14) + rightAngle(mid(P[0], P[2]), P[0], P[1], 12, C.purple))
  b += t(730, 340, 'rectangle ET losange', { anchor: 'middle', size: 16, color: C.grey })
  fig('m5-quadrilateres', 'Les parallélogrammes particuliers : rectangle, losange et carré', svg(900, 360, b))
}
{ // construction EFGH (corrigé)
  const s = 80, E = [250, 300], Fp = [250 + 5 * s, 300], a = (120 * Math.PI) / 180
  const G = [Fp[0] + 3 * s * Math.cos(-Math.PI + Math.PI / 3), Fp[1] - 3 * s * Math.sin(Math.PI / 3)]
  const H = add(E, sub(G, Fp))
  let b = poly([E, Fp, G, H], { fill: C.greenL, color: C.green, w: 3 })
  b += angleArc(Fp, E, G, 40, { txt: '60°' }) + segLabel(E, Fp, 'EF = 5 cm', -1, { off: 24 }) + segLabel(Fp, G, 'FG = 3 cm', -1, { off: 50 })
  b += segLabel(H, E, '3 cm', 1, { color: C.grey, off: 40 }) + segLabel(G, H, '5 cm', 1, { color: C.grey })
  b += label(E, 'E', [-1, 1]) + label(Fp, 'F', [1, 1]) + label(G, 'G', [1, -1]) + label(H, 'H', [-1, -1])
  b += parMark(E, Fp) + parMark(H, G) + parMark(E, H, 2) + parMark(Fp, G, 2)
  void a
  fig('m5-construction-efgh', 'Le parallélogramme EFGH : EF = 5 cm, FG = 3 cm et l\'angle EFG = 60° (figure réduite)', svg(780, 360, b))
}
{ // somme des angles
  const A = [100, 360], B = [560, 360], Cc = [391.6, 68.4]
  let b = poly([A, B, Cc], { fill: C.greyL, color: C.ink, w: 3 })
  b += angleArc(A, B, Cc, 55, { color: C.blue, fill: C.blue, txt: '45°', tr: 80 }) + angleArc(B, Cc, A, 55, { color: C.green, fill: C.green, txt: '60°', tr: 80 }) + angleArc(Cc, A, B, 45, { color: C.orange, fill: C.orange, txt: '75°', tr: 70 })
  b += label(A, 'A', [-1, 0.6]) + label(B, 'B', [1, 0.6]) + label(Cc, 'C', [0, -1])
  b += box(660, 140, 220, 110, ['45° + 60° + 75°', '= 180°'], { size: 22, weight: 'bold', fill: C.yellowL, color: C.orange })
  fig('m5-triangle-angles', 'Dans tout triangle, la somme des trois angles vaut 180°', svg(900, 380, b))
}
{ // médiatrices + cercle circonscrit
  const A = [150, 360], B = [560, 380], Cc = [300, 110]
  const cc = (() => { // centre du cercle circonscrit
    const d = 2 * (A[0] * (B[1] - Cc[1]) + B[0] * (Cc[1] - A[1]) + Cc[0] * (A[1] - B[1]))
    const sq = (p) => p[0] ** 2 + p[1] ** 2
    return [(sq(A) * (B[1] - Cc[1]) + sq(B) * (Cc[1] - A[1]) + sq(Cc) * (A[1] - B[1])) / d, (sq(A) * (Cc[0] - B[0]) + sq(B) * (A[0] - Cc[0]) + sq(Cc) * (B[0] - A[0])) / d]
  })()
  const R = Math.hypot(A[0] - cc[0], A[1] - cc[1])
  let b = circle(...cc, R, { color: C.purple, w: 2.5, dash: '10 6' }) + poly([A, B, Cc], { fill: C.greyL, color: C.ink, w: 3 })
  for (const [p, q] of [[A, B], [B, Cc], [Cc, A]]) {
    const m = mid(p, q), u = unit(sub(q, p)), v = [-u[1], u[0]]
    b += seg(add(m, mul(v, -200)), add(m, mul(v, 200)), { color: C.blue, w: 2 }) + rightAngle(m, q, add(m, v), 12, C.blue) + ticks(p, m, 1, { color: C.red }) + ticks(m, q, 1, { color: C.red })
  }
  b += dot(...cc, { color: C.purple, r: 6 }) + t(cc[0] + 12, cc[1] - 10, 'O', { size: 22, weight: 'bold', color: C.purple })
  b += label(A, 'A', [-1, 0.5]) + label(B, 'B', [1, 0.5]) + label(Cc, 'C', [-0.4, -1])
  b += box(700, 150, 190, 170, ['Les 3 médiatrices', '(en bleu) se coupent', 'en O, centre du', 'cercle qui passe', 'par A, B et C.'], { size: 16, fill: '#fff', color: C.purple })
  fig('m5-mediatrices', 'Les trois médiatrices d\'un triangle se coupent au centre de son cercle circonscrit', svg(900, 520, b))
}
{ // aires
  let b = ''
  // parallélogramme
  const p = [[40, 220], [260, 220], [320, 90], [100, 90]]
  b += poly(p, { fill: C.greenL, color: C.green, w: 3 }) + line(100, 90, 100, 220, { color: C.red, dash: '6 5' }) + rightAngle([100, 220], [140, 220], [100, 180], 12, C.red)
  b += t(150, 250, 'b', { anchor: 'middle', size: 22, style: 'italic', weight: 'bold' }) + t(88, 162, 'h', { anchor: 'end', size: 22, style: 'italic', weight: 'bold', color: C.red })
  b += t(180, 300, 'Parallélogramme', { anchor: 'middle', size: 19, weight: 'bold', color: C.green }) + t(180, 328, 'A = b × h', { anchor: 'middle', size: 20 })
  // triangle
  const tr = [[380, 220], [600, 220], [460, 80]]
  b += poly(tr, { fill: C.blueL, color: C.blue, w: 3 }) + line(460, 80, 460, 220, { color: C.red, dash: '6 5' }) + rightAngle([460, 220], [500, 220], [460, 180], 12, C.red)
  b += t(490, 250, 'b', { anchor: 'middle', size: 22, style: 'italic', weight: 'bold' }) + t(448, 162, 'h', { anchor: 'end', size: 22, style: 'italic', weight: 'bold', color: C.red })
  b += t(490, 300, 'Triangle', { anchor: 'middle', size: 19, weight: 'bold', color: C.blue }) + t(490, 328, 'A = (b × h) ÷ 2', { anchor: 'middle', size: 20 })
  // disque
  b += circle(770, 150, 85, { fill: C.orangeL, color: C.orange, w: 3 }) + dot(770, 150, { r: 5 }) + line(770, 150, 855, 150, { color: C.red, w: 2.5 }) + t(812, 140, 'r', { anchor: 'middle', size: 22, style: 'italic', weight: 'bold', color: C.red })
  b += t(770, 300, 'Disque', { anchor: 'middle', size: 19, weight: 'bold', color: C.orange }) + t(770, 328, 'A = π × r × r', { anchor: 'middle', size: 20 })
  fig('m5-aires', 'Aires du parallélogramme, du triangle et du disque (h : hauteur relative à la base b ; r : rayon)', svg(900, 350, b))
}
{ // prisme droit et cylindre
  let b = ''
  const T = [[80, 300], [260, 300], [140, 240]], dy = -170
  const top = T.map((p) => add(p, [0, dy]))
  b += poly(top, { fill: C.greenL, color: C.green, w: 2.5 }) + poly(T, { fill: C.green, color: C.green, w: 2.5, opacity: 0.25 })
  b += seg(T[0], top[0], { color: C.green, w: 2.5 }) + seg(T[1], top[1], { color: C.green, w: 2.5 }) + seg(T[2], top[2], { color: C.green, w: 2, dash: '6 5' })
  b += line(290, 300, 290, 130, { arrow: 'red', start: 'red', color: C.red }) + t(302, 222, 'h', { size: 22, style: 'italic', weight: 'bold', color: C.red })
  b += t(170, 345, 'Prisme droit', { anchor: 'middle', size: 19, weight: 'bold', color: C.green }) + t(170, 372, 'V = aire de la base × h', { anchor: 'middle', size: 18 })
  // cylindre
  const cx = 600, rx = 110, ry = 30, yt = 110, yb = 300
  b += path(`M${cx - rx},${yt} L${cx - rx},${yb} A${rx},${ry} 0 0 0 ${cx + rx},${yb} L${cx + rx},${yt}`, { color: C.blue, w: 2.5, fill: C.blueL })
  b += `<ellipse cx="${cx}" cy="${yt}" rx="${rx}" ry="${ry}" stroke="${C.blue}" stroke-width="2.5" fill="#bfdbfe"/>`
  b += path(`M${cx - rx},${yb} A${rx},${ry} 0 0 1 ${cx + rx},${yb}`, { color: C.blue, w: 2, dash: '6 5' })
  b += dot(cx, yt, { r: 4 }) + line(cx, yt, cx + rx, yt, { color: C.red, w: 2.5 }) + t(cx + rx / 2, yt - 8, 'r', { anchor: 'middle', size: 22, style: 'italic', weight: 'bold', color: C.red })
  b += line(cx + rx + 30, yb, cx + rx + 30, yt, { arrow: 'red', start: 'red', color: C.red }) + t(cx + rx + 42, 212, 'h', { size: 22, style: 'italic', weight: 'bold', color: C.red })
  b += t(cx, 375, 'Cylindre', { anchor: 'middle', size: 19, weight: 'bold', color: C.blue }) + t(cx, 402, 'V = π × r × r × h', { anchor: 'middle', size: 18 })
  fig('m5-solides', 'Volumes du prisme droit et du cylindre : aire de la base multipliée par la hauteur', svg(900, 420, b))
}
{ // diagrammes
  const data = [['À pied', 12, C.green], ['Bus', 8, C.blue], ['Taxi', 6, C.orange], ['Vélo', 4, C.purple]]
  const O = [90, 330], sx = 110, sy = 20
  let b = axes(O[0], O[1], 560, 50, { yl: 'effectif' })
  for (let v = 2; v <= 12; v += 2) b += line(O[0] - 5, O[1] - v * sy, O[0] + 5, O[1] - v * sy) + t(O[0] - 10, O[1] - v * sy + 6, v, { anchor: 'end', size: 15 }) + line(O[0], O[1] - v * sy, 540, O[1] - v * sy, { color: C.light, w: 1 })
  data.forEach(([n, v, c], i) => { const x = O[0] + (i + 0.7) * sx; b += rect(x - 22, O[1] - v * sy, 44, v * sy, { fill: c, color: c }) + t(x, O[1] + 26, n, { anchor: 'middle', size: 16 }) + t(x, O[1] - v * sy - 8, v, { anchor: 'middle', size: 16, weight: 'bold' }) })
  b += t(310, 380, 'Diagramme en bâtons', { anchor: 'middle', size: 19, weight: 'bold' })
  b += pie(720, 180, 130, data) + legend(620, 345, data.slice(0, 2).map(([n, , c]) => [n, c]), { size: 15 }) + legend(740, 345, data.slice(2).map(([n, , c]) => [n, c]), { size: 15 })
  b += t(720, 30, 'Diagramme circulaire', { anchor: 'middle', size: 19, weight: 'bold' })
  fig('m5-diagrammes', 'Comment 30 élèves viennent au collège : le même relevé en diagramme en bâtons et en diagramme circulaire (À pied : 12/30 × 360° = 144°)', svg(900, 400, b))
}

// ---------------- 4e ----------------
{ // règle des signes
  let b = ''
  const cell = (x, y, txt, fill, color = C.ink) => rect(x, y, 110, 70, { fill, color: C.ink }) + t(x + 55, y + 47, txt, { anchor: 'middle', size: 34, weight: 'bold', color })
  b += cell(60, 40, '×', C.greyL) + cell(170, 40, '+', C.greyL) + cell(280, 40, '–', C.greyL)
  b += cell(60, 110, '+', C.greyL) + cell(170, 110, '+', C.greenL, C.green) + cell(280, 110, '–', C.redL, C.red)
  b += cell(60, 180, '–', C.greyL) + cell(170, 180, '–', C.redL, C.red) + cell(280, 180, '+', C.greenL, C.green)
  b += box(450, 50, 410, 90, ['Même signe → produit positif', '(–3) × (–4) = +12'], { size: 20, fill: C.greenL })
  b += box(450, 160, 410, 90, ['Signes contraires → produit négatif', '(–3) × (+4) = –12'], { size: 20, fill: C.redL, color: C.red })
  fig('m4-regle-signes', 'La règle des signes, valable pour le produit et pour le quotient de deux nombres relatifs', svg(900, 280, b))
}
{ // puissances de 10
  const rows = [['10⁻³', '0,001', 'un millième'], ['10⁻²', '0,01', 'un centième'], ['10⁻¹', '0,1', 'un dixième'], ['10⁰', '1', 'un'], ['10¹', '10', 'dix'], ['10²', '100', 'cent'], ['10³', '1 000', 'mille'], ['10⁶', '1 000 000', 'un million']]
  let b = ''
  rows.forEach(([p, v, n], i) => {
    const x = 30 + i * 108, neg = i < 3, z = i === 3
    b += rect(x, 60, 100, 170, { fill: neg ? C.blueL : z ? C.greyL : C.greenL, color: neg ? C.blue : z ? C.grey : C.green, r: 10 })
    b += t(x + 50, 108, p, { anchor: 'middle', size: 30, weight: 'bold', color: neg ? C.blue : z ? C.ink : C.green }) + t(x + 50, 160, v, { anchor: 'middle', size: v.length > 6 ? 14 : 19, weight: 'bold' }) + tl(x + 50, 200, n.split(' ').length > 1 && n.length > 8 ? [n.split(' ')[0], n.split(' ').slice(1).join(' ')] : [n], { size: 15, color: C.grey })
  })
  b += line(40, 265, 880, 265, { arrow: 'green', color: C.green, w: 3 }) + t(460, 295, '× 10 à chaque pas vers la droite', { anchor: 'middle', size: 18, color: C.green })
  b += t(40, 30, '10ⁿ = 1 suivi de n zéros          10⁻ⁿ = 1/10ⁿ (n chiffres après la virgule)', { size: 19, weight: 'bold' })
  fig('m4-puissances-10', 'Les puissances de 10 : chaque pas vers la droite multiplie par 10', svg(900, 320, b))
}
{ // double distributivité
  const x = 120, y = 60, a = 300, bb = 140, c = 200, d = 90
  let b = rect(x, y, a, c, { fill: C.greenL, color: C.green }) + rect(x + a, y, bb, c, { fill: C.blueL, color: C.blue }) + rect(x, y + c, a, d, { fill: C.orangeL, color: C.orange }) + rect(x + a, y + c, bb, d, { fill: C.purpleL, color: C.purple })
  b += tl(x + a / 2, y + c / 2, ['ac'], { size: 30, weight: 'bold', color: C.green }) + tl(x + a + bb / 2, y + c / 2, ['bc'], { size: 30, weight: 'bold', color: C.blue }) + tl(x + a / 2, y + c + d / 2, ['ad'], { size: 30, weight: 'bold', color: C.orange }) + tl(x + a + bb / 2, y + c + d / 2, ['bd'], { size: 30, weight: 'bold', color: C.purple })
  b += t(x + a / 2, y - 14, 'a', { anchor: 'middle', size: 24, style: 'italic', weight: 'bold' }) + t(x + a + bb / 2, y - 14, 'b', { anchor: 'middle', size: 24, style: 'italic', weight: 'bold' })
  b += t(x - 16, y + c / 2 + 8, 'c', { anchor: 'end', size: 24, style: 'italic', weight: 'bold' }) + t(x - 16, y + c + d / 2 + 8, 'd', { anchor: 'end', size: 24, style: 'italic', weight: 'bold' })
  b += t(450, y + c + d + 55, '(a + b)(c + d) = ac + ad + bc + bd', { anchor: 'middle', size: 26, weight: 'bold' })
  b += t(640, 160, 'Aire du grand', { size: 18, color: C.grey }) + t(640, 185, 'rectangle = somme', { size: 18, color: C.grey }) + t(640, 210, 'des 4 aires', { size: 18, color: C.grey })
  fig('m4-double-distributivite', 'La double distributivité vue avec des aires : chaque terme de la première parenthèse multiplie chaque terme de la seconde', svg(900, 420, b))
}
{ // balance
  let b = path('M450,330 L420,370 L480,370 Z', { fill: C.grey, color: C.grey }) + line(450, 120, 450, 330, { w: 6, color: C.grey }) + line(170, 120, 730, 120, { w: 6, color: C.ink })
  for (const x of [250, 650]) b += line(x - 90, 120, x - 110, 230, { w: 1.5 }) + line(x + 90, 120, x + 110, 230, { w: 1.5 }) + path(`M${x - 130},230 Q${x},275 ${x + 130},230 Z`, { fill: C.greyL })
  const xb = (x, y) => rect(x, y, 46, 46, { fill: C.blue, color: C.blue, r: 6 }) + t(x + 23, y + 31, 'x', { anchor: 'middle', size: 24, weight: 'bold', color: '#fff', style: 'italic' })
  const one = (x, y) => circle(x + 14, y + 14, 14, { fill: C.orange, color: C.orange }) + t(x + 14, y + 20, '1', { anchor: 'middle', size: 16, weight: 'bold', color: '#fff' })
  b += xb(140, 180) + xb(190, 180) + xb(240, 180) + one(300, 196) + one(330, 196)
  for (let i = 0; i < 14; i++) b += one(570 + (i % 5) * 32 - (i >= 10 ? -16 : 0), 196 - Math.floor(i / 5) * 30)
  b += t(250, 60, '3x + 2', { anchor: 'middle', size: 30, weight: 'bold', color: C.blue }) + t(450, 60, '=', { anchor: 'middle', size: 30, weight: 'bold' }) + t(650, 60, '14', { anchor: 'middle', size: 30, weight: 'bold', color: C.orange })
  b += t(450, 410, "On retire 2 de chaque côté : 3x = 12 ; on partage en 3 : x = 4. La balance reste équilibrée.", { anchor: 'middle', size: 18 })
  fig('m4-balance', "Une équation est comme une balance équilibrée : ce qu'on fait d'un côté, on le fait de l'autre", svg(900, 430, b))
}
{ // distance-temps
  const O = [90, 330], sx = 150, sy = 1.25, P = (h, d) => [O[0] + h * sx, O[1] - d * sy]
  let b = axes(O[0], O[1], 860, 30, { xl: 'durée (h)', yl: 'distance (km)' })
  for (let h = 0.5; h <= 4.5; h += 0.5) b += line(P(h, 0)[0], O[1] - 5, P(h, 0)[0], O[1] + 5) + (h % 1 === 0 ? t(P(h, 0)[0], O[1] + 26, h, { anchor: 'middle', size: 16 }) : '')
  for (let d = 50; d <= 250; d += 50) b += line(O[0] - 5, P(0, d)[1], O[0] + 5, P(0, d)[1]) + t(O[0] - 10, P(0, d)[1] + 6, d, { anchor: 'end', size: 15 })
  b += line(...O, ...P(4.4, 264), { color: C.green, w: 3 })
  b += line(P(2.5, 0)[0], O[1], ...P(2.5, 150), { color: C.grey, dash: '5 5' }) + line(O[0], P(2.5, 150)[1], ...P(2.5, 150), { color: C.grey, dash: '5 5' }) + dot(...P(2.5, 150), { color: C.red, r: 7 })
  b += box(470, 230, 380, 80, ['v = 60 km/h : en 2,5 h,', 'd = 60 × 2,5 = 150 km'], { size: 19 })
  fig('m4-distance-duree', 'À vitesse constante, la distance parcourue est proportionnelle à la durée (ici 60 km/h)', svg(900, 380, b))
}
{ // Pythagore 3-4-5
  const u = 48, A = [230, 330], B = [230 + 4 * u, 330], Cc = [230, 330 - 3 * u]
  let b = ''
  const sq = (p, q, col, colL, n) => { // carré construit vers l'extérieur sur [p q]
    const v = sub(q, p), w = [v[1], -v[0]]
    const r = add(q, w), s = add(p, w)
    let g = poly([p, q, r, s], { fill: colL, color: col, w: 2.5 })
    for (let i = 1; i < n; i++) g += seg(add(p, mul(v, i / n)), add(s, mul(v, i / n)), { color: col, w: 0.8 }) + seg(add(p, mul(w, i / n)), add(q, mul(w, i / n)), { color: col, w: 0.8 })
    return g
  }
  b += sq(B, A, C.blue, C.blueL, 4) + sq(A, Cc, C.green, C.greenL, 3) + sq(Cc, B, C.orange, C.orangeL, 5)
  b += poly([A, B, Cc], { fill: '#fff', color: C.ink, w: 3 }) + rightAngle(A, B, Cc, 16)
  b += label(A, 'A', [-1, 1]) + label(B, 'B', [1, 1]) + label(Cc, 'C', [-1, -1])
  b += t(330, 420, '16', { anchor: 'middle', size: 26, weight: 'bold', color: C.blue }) + t(150, 265, '9', { anchor: 'middle', size: 26, weight: 'bold', color: C.green }) + t(420, 160, '25', { anchor: 'middle', size: 26, weight: 'bold', color: C.orange })
  b += box(600, 150, 280, 160, ['BC² = AB² + AC²', '25 = 16 + 9', 'hypoténuse : BC'], { size: 21, weight: 'bold', fill: C.yellowL, color: C.orange })
  fig('m4-pythagore', 'Le triangle 3-4-5 est rectangle : le carré construit sur l\'hypoténuse (25 carreaux) vaut la somme des deux autres (16 + 9)', svg(900, 560, b))
}
{ // droite des milieux
  const A = [330, 50], B = [90, 360], Cc = [640, 360], I = mid(A, B), J = mid(A, Cc)
  let b = poly([A, B, Cc], { fill: C.greyL, color: C.ink, w: 3 }) + seg(I, J, { color: C.red, w: 3.5 })
  b += ticks(A, I, 1, { color: C.blue }) + ticks(I, B, 1, { color: C.blue }) + ticks(A, J, 2, { color: C.green }) + ticks(J, Cc, 2, { color: C.green })
  b += parMark(I, J, 1, { color: C.red }) + parMark(B, Cc, 1, { color: C.red })
  b += label(A, 'A', [0, -1]) + label(B, 'B', [-1, 0.5]) + label(Cc, 'C', [1, 0.5]) + label(I, 'I', [-1, -0.3]) + label(J, 'J', [1, -0.3])
  b += box(690, 110, 200, 170, ['I milieu de [AB]', 'J milieu de [AC]', 'donc (IJ) // (BC)', 'et IJ = BC ÷ 2'], { size: 17, fill: C.redL, color: C.red })
  fig('m4-droite-milieux', 'La droite des milieux : (IJ) est parallèle à (BC) et IJ vaut la moitié de BC', svg(900, 400, b))
}
{ // Thalès
  const A = [140, 60], B = [100, 380], Cc = [640, 380], k = 0.6, M = add(A, mul(sub(B, A), k)), N = add(A, mul(sub(Cc, A), k))
  let b = poly([A, B, Cc], { fill: C.blueL, color: C.blue, w: 2.5 }) + poly([A, M, N], { fill: C.orangeL, color: C.orange, w: 3 })
  b += parMark(M, N, 1, { color: C.red }) + parMark(B, Cc, 1, { color: C.red })
  b += label(A, 'A', [0, -1]) + label(B, 'B', [-1, 0.5]) + label(Cc, 'C', [1, 0.5]) + label(M, 'M', [-1, 0]) + label(N, 'N', [1, -0.4])
  b += segLabel(A, M, 'AM = 3', 1, { off: 46, color: C.orange }) + segLabel(B, Cc, 'BC = 10', -1, { off: 24 }) + segLabel(M, N, 'MN = ?', -1, { off: 18, color: C.red, weight: 'bold' })
  b += box(660, 90, 230, 200, ['(MN) // (BC)', 'AM/AB = AN/AC', '= MN/BC', '', 'AB = 5 :', 'MN = 10 × 3/5 = 6'], { size: 17, fill: '#fff', color: C.orange })
  fig('m4-thales', 'Proportionnalité dans le triangle : si (MN) // (BC), les longueurs de AMN sont proportionnelles à celles de ABC', svg(900, 420, b))
}
{ // cosinus
  const A = [150, 340], B = [650, 340], Cc = [150, 80]
  let b = poly([A, B, Cc], { fill: C.greyL, color: C.ink, w: 3 }) + rightAngle(A, B, Cc, 18)
  b += seg(A, B, { color: C.green, w: 6 }) + seg(B, Cc, { color: C.purple, w: 6 }) + seg(A, Cc, { color: C.grey, w: 4 })
  b += angleArc(B, A, Cc, 70, { color: C.orange, fill: C.orange, txt: '', w: 2 }) + t(545, 320, 'B̂', { size: 22, weight: 'bold', color: C.orange })
  b += label(A, 'A', [-1, 1]) + label(B, 'B', [1, 1]) + label(Cc, 'C', [-1, -1])
  b += segLabel(A, B, 'côté adjacent à B̂', -1, { off: 30, color: C.green, weight: 'bold' }) + segLabel(Cc, B, 'hypoténuse', -1, { off: 28, color: C.purple, weight: 'bold' })
  b += t(110, 215, 'côté', { anchor: 'end', size: 17, color: C.grey }) + t(110, 238, 'opposé', { anchor: 'end', size: 17, color: C.grey })
  b += box(680, 90, 210, 110, ['cos B̂ = AB / BC', 'adjacent ÷ hypoténuse'], { size: 18, weight: 'bold', fill: C.yellowL, color: C.orange })
  fig('m4-cosinus', "Dans le triangle ABC rectangle en A : cos B̂ = côté adjacent ÷ hypoténuse = AB / BC", svg(900, 400, b))
}
{ // triangle rectangle inscrit
  const O = [330, 220], R = 170, B = [O[0] - R, O[1]], Cc = [O[0] + R, O[1]], a = (-118 * Math.PI) / 180, A = [O[0] + R * Math.cos(a), O[1] + R * Math.sin(a)]
  let b = circle(...O, R, { color: C.blue, w: 2.5 }) + poly([A, B, Cc], { fill: C.greenL, color: C.green, w: 3 }) + rightAngle(A, B, Cc, 16) + seg(A, O, { color: C.orange, dash: '6 5', w: 2.5 })
  b += dot(...O, { r: 5 }) + t(O[0], O[1] + 30, 'O', { anchor: 'middle', size: 20, weight: 'bold' })
  b += ticks(B, O, 1) + ticks(O, Cc, 1) + ticks(O, A, 1)
  b += label(A, 'A', sub(A, O)) + label(B, 'B', [-1, 0]) + label(Cc, 'C', [1, 0])
  b += box(560, 90, 320, 230, ['[BC] est un diamètre', 'et A est sur le cercle :', 'ABC est rectangle en A.', '', 'La médiane [AO] mesure', 'la moitié de BC.'], { size: 18, fill: '#fff', color: C.green })
  fig('m4-cercle-rectangle', "Un triangle inscrit dans un cercle dont un côté est un diamètre est rectangle ; son cercle circonscrit a pour diamètre l'hypoténuse", svg(900, 420, b))
}
{ // distance à une droite + tangente
  let b = line(40, 300, 420, 300, { w: 2.5 }) + t(400, 290, '(d)', { size: 20, weight: 'bold' })
  const A = [200, 90], H = [200, 300]
  b += seg(A, H, { color: C.red, w: 3 }) + rightAngle(H, [260, 300], A, 16, C.red) + seg(A, [330, 300], { color: C.grey, dash: '6 5' }) + seg(A, [90, 300], { color: C.grey, dash: '6 5' })
  b += dot(...A, { r: 6 }) + label(A, 'A', [0, -1]) + label(H, 'H', [0, 1]) + t(212, 205, 'AH', { size: 19, weight: 'bold', color: C.red })
  b += t(230, 380, 'AH : la plus courte distance de A à (d)', { anchor: 'middle', size: 17, color: C.grey })
  const O = [650, 210], R = 120, M = [O[0] + R * Math.cos(-0.9), O[1] + R * Math.sin(-0.9)], u = unit(sub(M, O)), v = [-u[1], u[0]]
  b += circle(...O, R, { color: C.blue, w: 2.5 }) + seg(O, M, { color: C.orange, w: 3 }) + seg(add(M, mul(v, -170)), add(M, mul(v, 170)), { color: C.green, w: 3 }) + rightAngle(M, O, add(M, v), 16, C.green)
  b += dot(...O, { r: 5 }) + t(O[0] - 10, O[1] + 26, 'O', { size: 20, weight: 'bold' }) + dot(...M, { r: 5 }) + label(M, 'M', u)
  b += t(650, 380, 'La tangente en M est perpendiculaire au rayon [OM]', { anchor: 'middle', size: 17, color: C.grey })
  fig('m4-distance-tangente', "À gauche : la distance d'un point à une droite. À droite : la tangente à un cercle", svg(900, 400, b))
}
{ // pyramide et cône
  let b = ''
  const S = [210, 60], A = [70, 330], Bq = [280, 330], Cq = [360, 260], D = [150, 260], H = [215, 295]
  b += poly([A, Bq, Cq, D], { fill: C.greenL, color: C.green, w: 2 }) + poly([S, A, Bq], { fill: C.green, color: C.green, w: 2.5, opacity: 0.3 }) + poly([S, Bq, Cq], { fill: C.green, color: C.green, w: 2.5, opacity: 0.2 })
  b += seg(S, D, { color: C.green, dash: '6 5' }) + seg(D, A, { color: C.green, dash: '6 5' }) + seg(D, Cq, { color: C.green, dash: '6 5' }) + seg(S, H, { color: C.red, w: 2.5, dash: '6 5' }) + dot(...H, { r: 4, color: C.red })
  b += t(225, 200, 'h', { size: 22, style: 'italic', weight: 'bold', color: C.red }) + t(S[0], S[1] - 12, 'sommet', { anchor: 'middle', size: 17 })
  b += t(210, 380, 'Pyramide à base carrée', { anchor: 'middle', size: 19, weight: 'bold', color: C.green }) + t(210, 408, 'V = B × h ÷ 3', { anchor: 'middle', size: 18 })
  const cx = 660, top = 60, yb = 320, rx = 130, ry = 35
  b += path(`M${cx - rx},${yb} L${cx},${top} L${cx + rx},${yb} A${rx},${ry} 0 0 1 ${cx - rx},${yb}`, { color: C.blue, w: 2.5, fill: C.blueL })
  b += path(`M${cx - rx},${yb} A${rx},${ry} 0 0 1 ${cx + rx},${yb}`, { color: C.blue, w: 2, dash: '6 5' })
  b += line(cx, top, cx, yb, { color: C.red, dash: '6 5', w: 2.5 }) + line(cx, yb, cx + rx, yb, { color: C.orange, w: 2.5 }) + rightAngle([cx, yb], [cx + 30, yb], [cx, yb - 30], 12, C.red)
  b += t(cx - 16, 200, 'h', { size: 22, style: 'italic', weight: 'bold', color: C.red, anchor: 'end' }) + t(cx + rx / 2, yb + 26, 'r', { size: 22, style: 'italic', weight: 'bold', color: C.orange, anchor: 'middle' }) + t(cx + 82, 180, 'g', { size: 22, style: 'italic', weight: 'bold', color: C.blue })
  b += t(cx, 380, 'Cône de révolution', { anchor: 'middle', size: 19, weight: 'bold', color: C.blue }) + t(cx, 408, 'V = π × r² × h ÷ 3', { anchor: 'middle', size: 18 })
  fig('m4-pyramide-cone', 'Pyramide et cône de révolution : volume = aire de la base × hauteur ÷ 3', svg(900, 430, b))
}
{ // médiane et étendue
  const notes = [6, 8, 9, 11, 12, 12, 14, 15, 17]
  let b = ''
  notes.forEach((n, i) => { const x = 60 + i * 90, med = i === 4; b += rect(x, 90, 74, 74, { fill: med ? C.orange : i < 4 ? C.blueL : C.greenL, color: med ? C.orange : i < 4 ? C.blue : C.green, r: 10 }) + t(x + 37, 138, n, { anchor: 'middle', size: 30, weight: 'bold', color: med ? '#fff' : C.ink }) })
  b += t(60 + 2 * 90 + 37, 70, '4 notes', { anchor: 'middle', size: 18, color: C.blue }) + t(60 + 6.5 * 90 + 37, 70, '4 notes', { anchor: 'middle', size: 18, color: C.green })
  b += t(60 + 4 * 90 + 37, 200, 'médiane = 12', { anchor: 'middle', size: 22, weight: 'bold', color: C.orange })
  b += line(97, 240, 60 + 8 * 90 + 37, 240, { arrow: 'purple', start: 'purple', color: C.purple, w: 2.5 }) + t(450, 275, 'étendue = 17 – 6 = 11', { anchor: 'middle', size: 22, weight: 'bold', color: C.purple })
  b += t(450, 30, '9 notes rangées dans l\'ordre croissant', { anchor: 'middle', size: 19, weight: 'bold' })
  fig('m4-mediane', 'La médiane partage la série rangée en deux groupes de même effectif ; l\'étendue mesure la dispersion', svg(900, 300, b))
}
void [fmt, circle, path, cross]
