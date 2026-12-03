// Figures de physique-chimie 5e et 4e.
import { C, svg, t, tl, line, path, circle, rect, dot, poly, box, comp, wire, axes, pie, legend } from './lib.mjs'

export const FIG = {}
const fig = (key, caption, s) => { FIG[key] = { caption, svg: s } }
const arrowTxt = (x1, y1, x2, y2, txt, color, tx, ty) => line(x1, y1, x2, y2, { arrow: Object.keys(C).find((k) => C[k] === color), color, w: 3 }) + t(tx, ty, txt, { anchor: 'middle', size: 18, weight: 'bold', color })

// ---------------- 5e ----------------
{ // changements d'état
  let b = box(330, 30, 240, 80, 'SOLIDE', { size: 24, weight: 'bold', fill: C.blueL, color: C.blue })
  b += box(60, 300, 240, 80, 'LIQUIDE', { size: 24, weight: 'bold', fill: C.greenL, color: C.green })
  b += box(600, 300, 240, 80, 'GAZ', { size: 24, weight: 'bold', fill: C.orangeL, color: C.orange })
  b += path('M330,90 Q200,140 180,290', { color: C.red, w: 3, arrow: 'red' }) + t(170, 170, 'fusion', { anchor: 'middle', size: 19, weight: 'bold', color: C.red })
  b += path('M220,290 Q240,180 335,110', { color: C.blue, w: 3, arrow: 'blue' }) + t(320, 220, 'solidification', { anchor: 'middle', size: 19, weight: 'bold', color: C.blue })
  b += path('M300,320 Q450,270 600,320', { color: C.red, w: 3, arrow: 'red' }) + t(450, 270, 'vaporisation', { anchor: 'middle', size: 19, weight: 'bold', color: C.red })
  b += path('M600,365 Q450,420 300,365', { color: C.blue, w: 3, arrow: 'blue' }) + t(450, 425, 'liquéfaction', { anchor: 'middle', size: 19, weight: 'bold', color: C.blue })
  b += t(560, 160, 'chauffer →', { size: 18, color: C.red, weight: 'bold' }) + t(560, 190, '← refroidir', { size: 18, color: C.blue, weight: 'bold' })
  b += t(450, 470, "Pour l'eau pure : fusion à 0 °C, ébullition à 100 °C", { anchor: 'middle', size: 18, color: C.grey })
  fig('p5-changements-etat', "Les changements d'état : en rouge quand on chauffe, en bleu quand on refroidit", svg(900, 490, b))
}
{ // palier de fusion / ébullition
  const O = [90, 350], sx = 30, sy = 2.2, P = (m, T) => [O[0] + m * sx, O[1] - (T + 20) * sy]
  let b = axes(O[0], O[1], 870, 40, { xl: 'durée (min)', yl: 'température (°C)' })
  for (const T of [-20, 0, 20, 40, 60, 80, 100]) b += line(O[0] - 5, P(0, T)[1], O[0] + 5, P(0, T)[1]) + t(O[0] - 10, P(0, T)[1] + 6, T, { anchor: 'end', size: 15 })
  for (let m = 5; m <= 25; m += 5) b += line(P(m, -20)[0], O[1] - 5, P(m, -20)[0], O[1] + 5) + t(P(m, -20)[0], O[1] + 26, m, { anchor: 'middle', size: 15 })
  const pts = [P(0, -15), P(3, 0), P(8, 0), P(18, 100), P(25, 100)]
  b += path(`M${pts.map((p) => p.join(',')).join(' L')}`, { color: C.red, w: 3.5 })
  b += line(O[0], P(0, 0)[1], 860, P(0, 0)[1], { color: C.light, w: 1 }) + line(O[0], P(0, 100)[1], 860, P(0, 100)[1], { color: C.light, w: 1 })
  b += t(P(5.5, 0)[0], P(5.5, 0)[1] - 14, 'palier : fusion (glace + eau)', { anchor: 'middle', size: 16, weight: 'bold', color: C.blue })
  b += t(P(21.5, 100)[0], P(21.5, 100)[1] - 14, 'palier : ébullition', { anchor: 'middle', size: 16, weight: 'bold', color: C.orange })
  fig('p5-paliers', "On chauffe de la glace : la température reste à 0 °C pendant la fusion, puis à 100 °C pendant l'ébullition", svg(900, 390, b))
}
{ // éprouvette et déplacement d'eau
  const cyl = (x, level, title, extra = '') => {
    let g = rect(x, 60, 90, 300, { color: C.ink, sw: 2.5, r: 4 }) + rect(x + 2, level, 86, 358 - level, { fill: '#bfdbfe', color: '#bfdbfe', sw: 0 })
    g += path(`M${x + 2},${level} Q${x + 45},${level + 12} ${x + 88},${level}`, { color: C.blue, w: 2.5 })
    for (let v = 0; v <= 100; v += 10) { const y = 350 - v * 2.7; g += line(x + 90, y, x + (v % 50 === 0 ? 68 : 76), y, { w: 1.5 }) + (v % 20 === 0 ? t(x + 100, y + 5, v, { size: 13 }) : '') }
    return g + extra + t(x + 45, 395, title, { anchor: 'middle', size: 18, weight: 'bold' })
  }
  let b = cyl(80, 350 - 60 * 2.7 + 6, 'V₁ = 60 mL')
  b += cyl(330, 350 - 75 * 2.7 + 6, 'V₂ = 75 mL', circle(375, 320, 22, { fill: C.grey, color: C.ink }))
  b += line(180, 350 - 60 * 2.7 + 6, 230, 350 - 60 * 2.7 + 6, { color: C.red, dash: '5 4' }) + t(20, 350 - 60 * 2.7 + 2, 'œil', { size: 16, color: C.red }) + line(48, 350 - 60 * 2.7 + 6, 76, 350 - 60 * 2.7 + 6, { color: C.red, arrow: 'red', w: 2 })
  b += box(520, 70, 360, 120, ['On lit le volume', 'au BAS du ménisque,', "l'œil à la hauteur du liquide."], { size: 18, fill: C.blueL, color: C.blue })
  b += box(520, 220, 360, 120, ['Volume du caillou :', 'V = V₂ – V₁', '= 75 – 60 = 15 mL = 15 cm³'], { size: 18, fill: C.greenL, color: C.green, weight: 'bold' })
  fig('p5-eprouvette', "Mesurer le volume d'un solide de forme quelconque par déplacement d'eau dans une éprouvette graduée", svg(900, 420, b))
}
{ // flotte / coule
  let b = rect(150, 90, 600, 290, { color: C.ink, sw: 3, r: 6 }) + rect(153, 210, 594, 167, { fill: '#bfdbfe', color: '#bfdbfe', sw: 0 }) + rect(153, 170, 594, 40, { fill: '#fde68a', color: '#fde68a', sw: 0 })
  b += t(760, 182, 'huile', { size: 17, color: C.brown, weight: 'bold' }) + t(760, 204, '(0,92 g/cm³)', { size: 17, color: C.brown, weight: 'bold' }) + t(760, 300, 'eau (1 g/cm³)', { size: 17, color: C.blue, weight: 'bold' })
  b += rect(220, 140, 120, 45, { fill: '#d6a46b', color: C.brown, r: 4 }) + t(280, 125, 'bois : 0,45', { anchor: 'middle', size: 17, weight: 'bold', color: C.brown }) + t(380, 165, 'flotte', { size: 17, color: C.green, weight: 'bold' })
  b += rect(520, 330, 70, 45, { fill: '#9ca3af', color: C.ink, r: 4 }) + t(555, 320, 'fer : 7,9 → coule', { anchor: 'middle', size: 17, weight: 'bold', color: C.red })
  b += t(450, 420, 'Moins dense que l\'eau → flotte ; plus dense → coule (masses volumiques en g/cm³)', { anchor: 'middle', size: 18, color: C.grey })
  fig('p5-flotte-coule', "Le bois d'okoumé flotte, le fer coule ; l'huile, moins dense que l'eau, reste au-dessus", svg(920, 440, b))
}
{ // décantation et filtration
  let b = ''
  // bécher décantation
  b += path('M60,120 L60,360 L240,360 L240,120', { w: 3 }) + rect(63, 170, 174, 187, { fill: '#dbeafe', color: '#dbeafe', sw: 0 }) + rect(63, 320, 174, 37, { fill: '#a16207', color: '#a16207', sw: 0 })
  b += t(150, 300, 'eau claire', { anchor: 'middle', size: 16, color: C.blue }) + t(150, 345, 'dépôt de terre', { anchor: 'middle', size: 15, color: '#fff', weight: 'bold' })
  b += t(150, 410, '1. Décantation', { anchor: 'middle', size: 20, weight: 'bold', color: C.green }) + t(150, 435, 'on laisse reposer', { anchor: 'middle', size: 16, color: C.grey })
  // filtration
  b += path('M430,90 L610,90 L540,200 L540,250 L500,250 L500,200 Z', { fill: '#fff', w: 3 }) + path('M445,98 L595,98 L520,195 Z', { fill: '#fef3c7', color: C.orange, w: 2 }) + path('M470,110 L570,110 L520,170 Z', { fill: '#ca8a04', color: '#ca8a04', w: 1 })
  b += t(640, 120, 'filtre en papier', { size: 16, color: C.orange, weight: 'bold' }) + t(640, 145, '(retient la terre)', { size: 15, color: C.grey })
  for (let i = 0; i < 3; i++) b += dot(520, 270 + i * 18, { color: C.blue, r: 4 })
  b += path('M430,320 L430,430 L610,430 L610,320', { w: 3 }) + rect(433, 380, 174, 47, { fill: '#dbeafe', color: '#dbeafe', sw: 0 }) + t(640, 410, 'filtrat limpide', { size: 16, color: C.blue, weight: 'bold' })
  b += t(520, 470, '2. Filtration', { anchor: 'middle', size: 20, weight: 'bold', color: C.green })
  fig('p5-decantation-filtration', "Séparer l'eau boueuse : décantation puis filtration. Le filtrat est limpide mais pas forcément potable", svg(900, 490, b))
}
// circuits
const loop = (x1, y1, x2, y2) => wire([[x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1]])
{ // symboles
  const items = [['pile', 'pile'], ['lampe', 'lampe'], ['interO', 'interrupteur ouvert'], ['interF', 'interrupteur fermé'], ['moteur', 'moteur'], ['del', 'DEL'], ['ampere', 'ampèremètre'], ['volt', 'voltmètre']]
  let b = ''
  items.forEach(([k, n], i) => {
    const x = 60 + (i % 4) * 210, y = 90 + Math.floor(i / 4) * 170
    b += rect(x - 40, y - 60, 190, 140, { color: C.light, r: 10 }) + line(x - 20, y + 10, x + 130, y + 10, { w: 2.5 }) + comp(k, x + 55, y + 10) + t(x + 55, y + 65, n, { anchor: 'middle', size: 17, weight: 'bold' })
  })
  fig('p5-symboles', 'Les symboles normalisés des schémas électriques', svg(900, 380, b))
}
{ // circuit simple
  let b = loop(150, 80, 650, 330)
  b += comp('pile', 150, 205, { vertical: true }) + comp('interF', 400, 80) + comp('lampe', 650, 205, { vertical: true })
  b += t(110, 210, 'pile', { anchor: 'end', size: 18, weight: 'bold', color: C.green }) + t(400, 50, 'interrupteur fermé', { anchor: 'middle', size: 18, weight: 'bold', color: C.green }) + t(690, 210, 'lampe', { size: 18, weight: 'bold', color: C.green })
  b += line(330, 330, 460, 330, { color: C.red, w: 3, arrow: 'red' }) + t(400, 365, 'sens du courant : de la borne + vers la borne –, à l\'extérieur de la pile', { anchor: 'middle', size: 17, color: C.red })
  fig('p5-circuit-simple', 'Schéma d\'un circuit simple : une boucle fermée comprenant une pile, un interrupteur et une lampe', svg(860, 390, b))
}
{ // série (sert aussi de corrigé)
  let b = loop(120, 80, 700, 330)
  b += comp('pile', 120, 205, { vertical: true }) + comp('interF', 300, 80) + comp('lampe', 520, 80, { name: 'L1' }) + comp('lampe', 700, 205, { vertical: true, name: 'L2' })
  b += t(410, 380, 'Une seule boucle : si L1 ou L2 grille, tout s\'éteint', { anchor: 'middle', size: 18, color: C.grey })
  fig('p5-serie', 'Deux lampes en série avec une pile et un interrupteur : une seule boucle', svg(820, 400, b))
}
{ // dérivation (sert aussi de corrigé)
  let b = wire([[340, 80], [120, 80], [120, 340], [340, 340]]) + wire([[340, 80], [700, 80], [700, 340], [340, 340]]) + wire([[340, 80], [340, 340]])
  b += comp('pile', 120, 210, { vertical: true }) + comp('interF', 230, 80) + comp('lampe', 340, 210, { vertical: true, name: 'L1' }) + comp('lampe', 700, 210, { vertical: true, name: 'L2' })
  b += dot(340, 80, { r: 6, color: C.red }) + dot(340, 340, { r: 6, color: C.red }) + t(350, 62, 'nœud', { size: 16, color: C.red }) + t(350, 372, 'nœud', { size: 16, color: C.red })
  b += t(410, 410, 'Deux boucles : si L1 grille, L2 continue de briller', { anchor: 'middle', size: 18, color: C.grey })
  fig('p5-derivation', "Deux lampes en dérivation : chaque lampe est sur sa propre branche ; l'interrupteur, sur la partie commune, commande les deux", svg(820, 430, b))
}
{ // ampèremètre et loi des nœuds
  let b = wire([[300, 80], [80, 80], [80, 340], [300, 340]]) + wire([[300, 80], [620, 80], [620, 340], [300, 340]]) + wire([[300, 80], [300, 340]])
  b += comp('pile', 80, 210, { vertical: true }) + comp('ampere', 190, 80) + comp('lampe', 300, 230, { vertical: true, name: 'L1' }) + comp('ampere', 300, 140, { vertical: true }) + comp('lampe', 620, 230, { vertical: true, name: 'L2' }) + comp('ampere', 620, 140, { vertical: true })
  b += t(190, 50, 'I = 1 A', { anchor: 'middle', size: 20, weight: 'bold', color: C.red }) + t(255, 145, 'I₁ = 0,4 A', { anchor: 'end', size: 18, weight: 'bold', color: C.red }) + t(660, 145, 'I₂ = 0,6 A', { size: 18, weight: 'bold', color: C.red })
  b += box(690, 200, 200, 110, ['Loi des nœuds :', 'I = I₁ + I₂', '1 = 0,4 + 0,6'], { size: 18, fill: C.redL, color: C.red, weight: 'bold' })
  fig('p5-amperemetre', "L'ampèremètre se branche en série ; en dérivation, l'intensité principale est la somme des intensités des branches", svg(900, 380, b))
}
{ // voltmètre
  let b = loop(120, 80, 600, 300) + wire([[450, 80], [450, 20], [700, 20], [700, 160]]) + wire([[700, 160], [700, 360], [450, 360], [450, 300]])
  b += comp('pile', 120, 190, { vertical: true }) + comp('lampe', 450, 300 - 0, {}) .replace('', '')
  b = loop(120, 80, 600, 300) + comp('pile', 120, 190, { vertical: true }) + comp('lampe', 600, 190, { vertical: true, name: 'L', nameSide: -1 }) + comp('interF', 360, 80)
  b += wire([[600, 110], [720, 110], [720, 150]]) + wire([[720, 230], [720, 270], [600, 270]]) + comp('volt', 720, 190, { vertical: true }) + dot(600, 110, { r: 5 }) + dot(600, 270, { r: 5 })
  b += t(760, 195, 'U = 4,5 V', { size: 20, weight: 'bold', color: C.blue })
  b += t(420, 360, 'Le voltmètre est branché en dérivation, aux bornes de la lampe', { anchor: 'middle', size: 18, color: C.grey })
  fig('p5-voltmetre', 'Mesurer une tension : le voltmètre se branche en dérivation aux bornes du dipôle', svg(900, 390, b))
}
{ // propagation rectiligne, faisceaux
  let b = circle(120, 200, 34, { fill: C.yellow, color: C.orange, w: 3 })
  for (const a of [-36, -18, 0, 18, 36]) { const r = (a * Math.PI) / 180; b += line(120 + 40 * Math.cos(r), 200 + 40 * Math.sin(r), 120 + 220 * Math.cos(r), 200 + 220 * Math.sin(r), { color: C.orange, w: 2.5, arrow: 'orange' }) }
  b += t(120, 400, 'faisceau divergent', { anchor: 'middle', size: 17, weight: 'bold' }) + t(120, 265, 'source', { anchor: 'middle', size: 16 })
  for (const y of [120, 170, 220, 270]) b += line(400, y, 600, y, { color: C.orange, w: 2.5, arrow: 'orange' })
  b += t(500, 400, 'faisceau parallèle', { anchor: 'middle', size: 17, weight: 'bold' })
  for (const y of [110, 160, 240, 290]) b += line(660, y, 840, 200 + (y - 200) * 0.1, { color: C.orange, w: 2.5, arrow: 'orange' })
  b += t(760, 400, 'faisceau convergent', { anchor: 'middle', size: 17, weight: 'bold' })
  b += t(450, 40, 'Dans un milieu transparent et homogène, la lumière va en ligne droite', { anchor: 'middle', size: 19, weight: 'bold', color: C.orange })
  fig('p5-faisceaux', 'Les rayons lumineux sont des droites fléchées ; un ensemble de rayons forme un faisceau', svg(900, 420, b))
}
{ // ombre propre, ombre portée
  let b = circle(90, 210, 30, { fill: C.yellow, color: C.orange, w: 3 }) + t(90, 270, 'source', { anchor: 'middle', size: 16 })
  b += line(117, 196, 760, 60, { color: C.orange, w: 1.5, dash: '6 5' }) + line(117, 224, 760, 360, { color: C.orange, w: 1.5, dash: '6 5' })
  b += `<path d="M380,150 A60,60 0 0 0 380,270 Z" fill="${C.yellowL}" stroke="none"/>` + `<path d="M380,150 A60,60 0 0 1 380,270 Z" fill="#374151" stroke="none"/>` + circle(380, 210, 60, { color: C.ink, w: 2.5 })
  b += path('M440,210 L760,112 L760,308 Z', { fill: '#9ca3af', color: 'none', opacity: 0.35, w: 0 }) + rect(760, 40, 18, 340, { fill: C.grey, color: C.ink })
  b += rect(762, 112, 14, 196, { fill: '#1f2937', color: '#1f2937', sw: 0 })
  b += t(330, 120, 'partie éclairée', { anchor: 'middle', size: 16, color: C.orange, weight: 'bold' }) + t(450, 300, 'ombre propre', { anchor: 'middle', size: 16, weight: 'bold' })
  b += t(600, 215, "cône d'ombre", { anchor: 'middle', size: 17, weight: 'bold', color: C.ink }) + t(800, 210, 'ombre', { size: 16, weight: 'bold' }) + t(800, 232, 'portée', { size: 16, weight: 'bold' }) + t(770, 410, 'écran', { anchor: 'middle', size: 16 })
  fig('p5-ombres', "Une balle éclairée : partie éclairée, ombre propre, cône d'ombre et ombre portée sur l'écran", svg(900, 430, b))
}
{ // éclipses
  const sun = (x, y) => circle(x, y, 55, { fill: C.yellow, color: C.orange, w: 3 }) + t(x, y + 85, 'Soleil', { anchor: 'middle', size: 17, weight: 'bold' })
  let b = t(450, 30, 'Éclipse de Lune (pleine Lune) : la Terre est entre le Soleil et la Lune', { anchor: 'middle', size: 18, weight: 'bold', color: C.blue })
  b += sun(90, 130) + path('M500,108 L760,128 L760,132 L500,152 Z', { fill: '#374151', color: 'none', opacity: 0.45, w: 0 }) + circle(480, 130, 26, { fill: C.blue, color: C.blue }) + t(480, 185, 'Terre', { anchor: 'middle', size: 16 })
  b += circle(720, 130, 12, { fill: '#6b7280', color: C.ink }) + t(720, 165, 'Lune', { anchor: 'middle', size: 16 }) + line(145, 112, 470, 105, { color: C.orange, dash: '5 5', w: 1.5 }) + line(145, 148, 470, 155, { color: C.orange, dash: '5 5', w: 1.5 })
  b += t(450, 260, 'Éclipse de Soleil (nouvelle Lune) : la Lune est entre le Soleil et la Terre', { anchor: 'middle', size: 18, weight: 'bold', color: C.orange })
  b += sun(90, 370) + circle(480, 370, 12, { fill: '#6b7280', color: C.ink }) + t(480, 405, 'Lune', { anchor: 'middle', size: 16 }) + path('M490,362 L705,368 L705,372 L490,378 Z', { fill: '#374151', color: 'none', opacity: 0.5, w: 0 })
  b += circle(740, 370, 40, { fill: C.blue, color: C.blue }) + dot(701, 370, { r: 6, color: '#111' }) + t(740, 435, 'Terre', { anchor: 'middle', size: 16 }) + t(640, 340, 'zone dans l\'ombre', { anchor: 'middle', size: 14, color: C.grey })
  b += t(450, 470, 'Schéma sans échelle : les distances et les tailles réelles sont bien plus grandes', { anchor: 'middle', size: 15, color: C.grey, style: 'italic' })
  fig('p5-eclipses', "Les deux sortes d'éclipses : la Lune dans l'ombre de la Terre, ou l'ombre de la Lune sur la Terre", svg(900, 490, b))
}
{ // triangle du feu
  const A = [450, 60], B = [180, 380], Cc = [720, 380]
  let b = poly([A, B, Cc], { fill: C.orangeL, color: C.orange, w: 5 })
  b += path('M450,330 C390,320 385,260 420,220 C425,250 440,255 445,245 C440,210 455,180 480,160 C475,200 510,220 505,260 C515,250 518,240 516,230 C540,265 525,322 450,330 Z', { fill: C.orange, color: C.red, w: 3 }) + path('M452,322 C425,315 425,285 445,265 C450,285 465,280 462,262 C485,280 490,315 452,322 Z', { fill: C.yellow, color: C.yellow, w: 1 })
  b += box(330, 10, 240, 60, ['Comburant', '(dioxygène de l\'air)'], { size: 16, fill: C.blueL, color: C.blue, weight: 'bold' })
  b += box(40, 380, 260, 60, ['Combustible', '(bois, charbon, gaz)'], { size: 16, fill: '#fde68a', color: C.brown, weight: 'bold' })
  b += box(600, 380, 260, 60, ['Source de chaleur', '(allumette, étincelle)'], { size: 16, fill: C.redL, color: C.red, weight: 'bold' })
  b += t(450, 480, 'Pour éteindre un feu, on supprime un côté du triangle', { anchor: 'middle', size: 18, weight: 'bold', color: C.grey })
  fig('p5-triangle-feu', 'Le triangle du feu : une combustion a besoin des trois à la fois', svg(900, 500, b))
}

// ---------------- 4e ----------------
{ // modèle moléculaire des états
  let b = ''
  const panel = (x, title, pts, col) => rect(x, 60, 250, 250, { fill: '#fff', color: C.ink, sw: 2.5, r: 6 }) + pts.map(([px, py]) => circle(x + px, 60 + py, 13, { fill: col, color: C.ink, w: 1.2 })).join('') + t(x + 125, 345, title, { anchor: 'middle', size: 20, weight: 'bold' })
  const solid = []; for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) solid.push([33 + i * 31, 33 + j * 31])
  const rnd = (n, seed, ymin) => { const p = []; let s = seed; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280); while (p.length < n) { const q = [20 + r() * 210, ymin + r() * (230 - ymin)]; if (p.every((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) > 27)) p.push(q) } return p }
  b += panel(40, 'Solide', solid, C.blue) + panel(325, 'Liquide', rnd(34, 7, 85), C.green) + panel(610, 'Gaz', rnd(9, 3, 20), C.orange)
  b += t(165, 380, 'serrées et ordonnées', { anchor: 'middle', size: 16, color: C.grey }) + t(450, 380, 'serrées, en désordre', { anchor: 'middle', size: 16, color: C.grey }) + t(735, 380, 'très espacées, très agitées', { anchor: 'middle', size: 16, color: C.grey })
  fig('p4-modele-etats', 'Le modèle moléculaire : la disposition des molécules dans un solide, un liquide et un gaz', svg(900, 400, b))
}
{ // modèles moléculaires
  const at = (x, y, el) => { const m = { H: ['#ffffff', 16], C: ['#1f2937', 24], O: ['#dc2626', 22], N: ['#2563eb', 22] }[el]; return circle(x, y, m[1], { fill: m[0], color: C.ink, w: 1.5 }) + t(x, y + 6, el, { anchor: 'middle', size: 15, weight: 'bold', color: el === 'H' ? C.ink : '#fff' }) }
  let b = ''
  b += at(100, 130, 'O') + at(70, 160, 'H') + at(130, 160, 'H') + t(100, 230, 'eau H₂O', { anchor: 'middle', size: 19, weight: 'bold' })
  b += at(250, 140, 'O') + at(290, 140, 'O') + t(270, 230, 'dioxygène O₂', { anchor: 'middle', size: 19, weight: 'bold' })
  b += at(410, 140, 'N') + at(450, 140, 'N') + t(430, 230, 'diazote N₂', { anchor: 'middle', size: 19, weight: 'bold' })
  b += at(560, 140, 'O') + at(605, 140, 'C') + at(650, 140, 'O') + t(605, 230, 'dioxyde de carbone CO₂', { anchor: 'middle', size: 19, weight: 'bold' })
  b += at(800, 140, 'C') + at(800, 100, 'H') + at(800, 180, 'H') + at(760, 140, 'H') + at(840, 140, 'H') + t(800, 230, 'méthane CH₄', { anchor: 'middle', size: 19, weight: 'bold' })
  b += legend(150, 300, [['hydrogène H (blanc)', '#ffffff'], ['carbone C (noir)', '#1f2937']], { size: 17 }) + legend(500, 300, [['oxygène O (rouge)', C.red], ['azote N (bleu)', C.blue]], { size: 17 })
  fig('p4-molecules', 'Modèles moléculaires de quelques molécules : chaque boule représente un atome', svg(900, 370, b))
}
fig('p4-composition-air', "Composition de l'air en volume : environ 4/5 de diazote et 1/5 de dioxygène",
  svg(900, 380, pie(260, 190, 160, [['diazote', 78, C.blue], ['dioxygène', 21, C.green], ['autres', 1, C.orange]]) +
    legend(500, 140, [['diazote N₂ : 78 %', C.blue], ['dioxygène O₂ : 21 %', C.green], ['autres gaz (argon, CO₂, vapeur d\'eau) : 1 %', C.orange]], { size: 19, gap: 44 })))
{ // réaction : conservation des atomes
  const at = (x, y, el) => { const m = { H: ['#ffffff', 14], C: ['#1f2937', 21], O: ['#dc2626', 19] }[el]; return circle(x, y, m[1], { fill: m[0], color: C.ink, w: 1.5 }) + t(x, y + 5, el, { anchor: 'middle', size: 13, weight: 'bold', color: el === 'H' ? C.ink : '#fff' }) }
  const ch4 = (x, y) => at(x, y, 'C') + at(x, y - 34, 'H') + at(x, y + 34, 'H') + at(x - 34, y, 'H') + at(x + 34, y, 'H')
  const o2 = (x, y) => at(x - 17, y, 'O') + at(x + 17, y, 'O')
  const co2 = (x, y) => at(x - 36, y, 'O') + at(x, y, 'C') + at(x + 36, y, 'O')
  const h2o = (x, y) => at(x, y - 8, 'O') + at(x - 22, y + 14, 'H') + at(x + 22, y + 14, 'H')
  let b = ch4(90, 140) + t(165, 150, '+', { size: 34, weight: 'bold' }) + o2(240, 105) + o2(240, 175) + line(320, 140, 440, 140, { arrow: 'ink', w: 3 })
  b += co2(530, 140) + t(605, 150, '+', { size: 34, weight: 'bold' }) + h2o(680, 105) + h2o(680, 180)
  b += t(450, 270, 'CH₄  +  2 O₂  →  CO₂  +  2 H₂O', { anchor: 'middle', size: 30, weight: 'bold' })
  b += box(130, 300, 640, 70, ['Avant : 1 C, 4 H, 4 O   —   Après : 1 C, 4 H, 4 O', 'Les atomes se réarrangent mais se conservent : la masse aussi.'], { size: 18, fill: C.greenL })
  fig('p4-reaction-methane', 'Combustion du méthane : les atomes des réactifs se réarrangent pour former les produits', svg(900, 390, b))
}
{ // échelle de pH
  let b = rect(50, 120, 800, 50, { fill: 'url(#ph)', color: C.ink, r: 8 })
  for (let p = 0; p <= 14; p++) { const x = 50 + (p * 800) / 14; b += line(x, 170, x, 182) + t(x, 205, p, { anchor: 'middle', size: 17, weight: p === 7 ? 'bold' : 'normal' }) }
  b += t(170, 100, '← ACIDE', { anchor: 'middle', size: 22, weight: 'bold', color: C.red }) + t(450, 100, 'NEUTRE', { anchor: 'middle', size: 22, weight: 'bold', color: C.green }) + t(730, 100, 'BASIQUE →', { anchor: 'middle', size: 22, weight: 'bold', color: C.purple })
  const ex = [[2, 'jus de citron'], [3, 'vinaigre, soda'], [7, 'eau pure'], [9, 'eau savonneuse'], [12, 'eau de Javel']]
  ex.forEach(([p, n], i) => { const x = 50 + (p * 800) / 14; b += line(x, 215, x, 245 + (i % 2) * 30, { color: C.grey, w: 1.5 }) + t(x, 265 + (i % 2) * 30, n, { anchor: 'middle', size: 16 }) })
  fig('p4-echelle-ph', "L'échelle de pH : en dessous de 7 la solution est acide, au-dessus elle est basique", svg(900, 320, b))
}
{ // loi d'Ohm
  let b = wire([[60, 80], [380, 80], [380, 300], [60, 300], [60, 80]]) + comp('pile', 60, 190, { vertical: true }) + comp('ampere', 220, 80) + comp('resistance', 380, 190, {}).replace('', '')
  b = wire([[60, 80], [380, 80], [380, 300], [60, 300], [60, 80]]) + comp('pile', 60, 190, { vertical: true }) + comp('ampere', 220, 80) + comp('resistance', 220, 300) + wire([[150, 300], [150, 360], [190, 360]]) + wire([[250, 360], [290, 360], [290, 300]]) + comp('volt', 220, 360)
  b += t(220, 285 - 15, 'R', { anchor: 'middle', size: 18, weight: 'bold', color: C.purple }) + dot(150, 300, { r: 5 }) + dot(290, 300, { r: 5 })
  const O = [490, 330], P = (I, U) => [O[0] + I * 1100, O[1] - U * 45]
  b += axes(O[0], O[1], 870, 40, { xl: 'I (A)', yl: 'U (V)' })
  for (const I of [0.1, 0.2, 0.3]) b += line(P(I, 0)[0], O[1] - 5, P(I, 0)[0], O[1] + 5) + t(P(I, 0)[0], O[1] + 24, String(I).replace('.', ','), { anchor: 'middle', size: 15 })
  for (const U of [2, 4, 6]) b += line(O[0] - 5, P(0, U)[1], O[0] + 5, P(0, U)[1]) + t(O[0] - 10, P(0, U)[1] + 5, U, { anchor: 'end', size: 15 })
  b += line(...O, ...P(0.33, 6.6), { color: C.purple, w: 3 })
  for (const I of [0.1, 0.2, 0.3]) b += dot(...P(I, I * 20), { color: C.red, r: 6 })
  b += box(520, 45, 200, 70, ['U = R × I', 'ici R = 20 Ω'], { size: 20, weight: 'bold', fill: C.purpleL, color: C.purple })
  fig('p4-loi-ohm', "Montage pour étudier un conducteur ohmique, et sa caractéristique : une droite passant par l'origine (U = R × I)", svg(900, 400, b))
}
{ // tension alternative
  const O = [80, 200], A = 120, T = 300
  let b = line(60, 200, 870, 200, { arrow: 'ink' }) + line(80, 360, 80, 40, { arrow: 'ink' }) + t(860, 230, 't', { size: 18, style: 'italic' }) + t(92, 50, 'U', { size: 18, style: 'italic' })
  let d = `M${O[0]},${O[1]}`
  for (let x = 0; x <= 760; x += 4) d += ` L${O[0] + x},${O[1] - A * Math.sin((2 * Math.PI * x) / T)}`
  b += path(d, { color: C.blue, w: 3 })
  b += line(O[0], 345, O[0] + T, 345, { arrow: 'red', start: 'red', color: C.red }) + t(O[0] + T / 2, 375, 'période T', { anchor: 'middle', size: 18, weight: 'bold', color: C.red })
  b += line(O[0] + T / 4, 200, O[0] + T / 4, 80, { color: C.orange, dash: '5 4' }) + t(O[0] + T / 4 + 8, 75, 'U max', { size: 16, color: C.orange, weight: 'bold' })
  b += box(560, 300, 320, 80, ['Secteur au Congo : 220 V – 50 Hz', 'f = 1/T  →  T = 0,02 s'], { size: 17, fill: C.blueL, color: C.blue })
  fig('p4-tension-alternative', "La tension du secteur vue à l'oscilloscope : une sinusoïde qui change de signe à chaque demi-période", svg(900, 400, b))
}
{ // aimant et lignes de champ
  let b = ''
  for (const k of [1, 2, 3, 4]) {
    const dx = 45 * k, dy = 35 * k + 25
    b += path(`M300,192 C${300 - dx},${192 - dy} ${600 + dx},${192 - dy} 600,192`, { color: C.grey, w: 1.8 }) + path(`M300,208 C${300 - dx},${208 + dy} ${600 + dx},${208 + dy} 600,208`, { color: C.grey, w: 1.8 })
  }
  b += rect(300, 170, 150, 60, { fill: C.red, color: C.ink }) + rect(450, 170, 150, 60, { fill: C.blue, color: C.ink })
  b += t(375, 210, 'N', { anchor: 'middle', size: 28, weight: 'bold', color: '#fff' }) + t(525, 210, 'S', { anchor: 'middle', size: 28, weight: 'bold', color: '#fff' })
  b += line(285, 200, 200, 200, { color: C.grey, w: 1.8 }) + line(615, 200, 700, 200, { color: C.grey, w: 1.8 })
  b = `<g transform="translate(0,40)">${b}</g>` + t(450, 26, 'Les lignes de champ, dessinées par la limaille de fer, vont du pôle nord au pôle sud', { anchor: 'middle', size: 17, color: C.grey })
  b += box(40, 400, 380, 50, 'Pôles de même nom : se repoussent', { size: 17, fill: C.redL, color: C.red }) + box(480, 400, 380, 50, 'Pôles de noms différents : s\'attirent', { size: 17, fill: C.greenL, color: C.green })
  fig('p4-aimant', 'Un aimant droit, ses deux pôles et son champ magnétique', svg(900, 470, b))
}
{ // chronophotographies
  let b = ''
  const rows = [['uniforme', [0, 1, 2, 3, 4, 5, 6].map((i) => i * 100), C.green], ['accéléré', [0, 12, 40, 90, 160, 250, 360].map((x) => x * 1.7), C.red], ['ralenti', [0, 180, 330, 450, 540, 600, 630], C.blue]]
  rows.forEach(([n, xs, col], r) => {
    const y = 80 + r * 120
    b += line(230, y, 880, y, { color: C.light, w: 1.5 }) + t(10, y + 6, `Mouvement ${n}`, { size: 17, weight: 'bold', color: col })
    xs.forEach((x) => { b += circle(250 + x * 0.98, y, 12, { fill: col, color: col }) })
  })
  b += t(500, 400, 'Les points sont pris à intervalles de temps égaux (par exemple toutes les 0,1 s)', { anchor: 'middle', size: 17, color: C.grey })
  fig('p4-chronophotographie', "Chronophotographies : distances égales (uniforme), de plus en plus grandes (accéléré) ou petites (ralenti)", svg(900, 420, b))
}
{ // poids
  let b = rect(330, 60, 240, 150, { fill: C.orangeL, color: C.orange, r: 10 }) + t(450, 100, 'sac de manioc', { anchor: 'middle', size: 18, weight: 'bold', color: C.brown }) + t(450, 125, 'm = 25 kg', { anchor: 'middle', size: 18 })
  b += dot(450, 150, { r: 6 }) + t(462, 160, 'G', { size: 18, weight: 'bold' })
  b += line(450, 150, 450, 400, { color: C.red, w: 4, arrow: 'red' }) + t(470, 330, 'P = 250 N', { size: 22, weight: 'bold', color: C.red })
  b += line(80, 440, 820, 440, { w: 3 })
  b += box(600, 240, 270, 140, ['Point d\'application : G', 'Direction : verticale', 'Sens : vers le bas', 'P = m × g = 25 × 10'], { size: 16, fill: '#fff', color: C.red })
  b += t(160, 300, 'Échelle :', { anchor: 'middle', size: 16 }) + line(110, 320, 210, 320, { color: C.red, w: 4 }) + t(160, 345, '1 cm ↔ 100 N', { anchor: 'middle', size: 16 })
  fig('p4-poids', 'Représentation du poids d\'un objet : un segment fléché vertical, vers le bas, partant du centre de gravité G', svg(900, 460, b))
}
{ // lentille convergente
  const y0 = 220, Ox = 400, f = 200
  let b = line(40, y0, 870, y0, { color: C.grey, w: 1.5, dash: '8 5' })
  b += path(`M${Ox},${y0 - 150} Q${Ox + 40},${y0} ${Ox},${y0 + 150} Q${Ox - 40},${y0} ${Ox},${y0 - 150} Z`, { fill: '#bfdbfe', color: C.blue, w: 2.5, opacity: 0.6 })
  for (const h of [-110, -55, 55, 110]) b += line(60, y0 + h, Ox, y0 + h, { color: C.orange, w: 2.5, arrow: 'orange' }) + line(Ox, y0 + h, Ox + f + (Ox + f - Ox) * 0.8, y0 + h - (h / f) * (f * 1.8), { color: C.orange, w: 2.5 })
  b += dot(Ox + f, y0, { color: C.red, r: 7 }) + t(Ox + f, y0 + 36, "F'", { anchor: 'middle', size: 22, weight: 'bold', color: C.red }) + dot(Ox, y0, { r: 5 }) + t(Ox - 16, y0 + 30, 'O', { size: 20, weight: 'bold' })
  b += line(Ox, y0 + 175, Ox + f, y0 + 175, { arrow: 'ink', start: 'ink' }) + t(Ox + f / 2, y0 + 200, 'distance focale f', { anchor: 'middle', size: 17 })
  b += t(160, 60, 'rayons parallèles', { anchor: 'middle', size: 17, color: C.orange, weight: 'bold' })
  fig('p4-lentille', "Une lentille convergente fait converger un faisceau parallèle à l'axe en son foyer image F'", svg(900, 430, b))
}
{ // prisme
  let b = poly([[400, 70], [270, 330], [530, 330]], { fill: '#e0f2fe', color: C.blue, w: 3 })
  b += line(40, 250, 330, 205, { color: C.ink, w: 5 }) + t(90, 225, 'lumière blanche', { size: 18, weight: 'bold' })
  b += path('M330,205 L460,215 L460,240 Z', { fill: 'url(#rainbow)', color: 'none', w: 0, opacity: 0.8 })
  const cols = ['#b91c1c', '#f97316', '#facc15', '#16a34a', '#2563eb', '#3a0ca3', '#7b2cbf'], names = ['rouge', 'orangé', 'jaune', 'vert', 'bleu', 'indigo', 'violet']
  cols.forEach((c, i) => { const y1 = 216 + i * 4, y2 = 190 + i * 32; b += line(462, y1, 840, y2, { color: c, w: 5 }) + t(850, y2 + 6, names[i], { size: 16, weight: 'bold', color: c }) })
  fig('p4-prisme', 'Le prisme décompose la lumière blanche en un spectre de couleurs : c\'est la dispersion', svg(930, 430, b))
}
void [tl, arrowTxt]
{ // phases de la Lune vues depuis la Terre (hémisphère où l'on voit la partie éclairée à droite quand la Lune croît)
  const moon = (cx, cy, r, k) => { // k : 0 = nouvelle, 0.5 = pleine, 1 = nouvelle ; partie éclairée
    let g = circle(cx, cy, r, { fill: '#374151', color: C.ink, w: 1.5 })
    if (k === 0) return g
    const waxing = k < 0.5, f = waxing ? k * 2 : (1 - k) * 2 // fraction 0→1
    const rx = Math.abs(1 - 2 * f) * r, side = waxing ? 1 : 0
    const top = `${cx},${cy - r}`, bot = `${cx},${cy + r}`
    const termSweep = (f < 0.5) === waxing ? 0 : 1
    g += path(`M${top} A${r},${r} 0 0 ${side} ${bot} A${rx},${r} 0 0 ${termSweep} ${top} Z`, { fill: C.yellow, color: C.orange, w: 1.5 })
    return g
  }
  const ph = [[0, 'nouvelle', 'Lune'], [0.12, 'premier', 'croissant'], [0.25, 'premier', 'quartier'], [0.5, 'pleine', 'Lune'], [0.75, 'dernier', 'quartier'], [0.88, 'dernier', 'croissant']]
  let b = ''
  ph.forEach(([k, a, c], i) => { const x = 85 + i * 146; b += moon(x, 130, 50, k) + tl(x, 225, [a, c], { size: 17, weight: 'bold' }) + (i < 5 ? line(x + 60, 130, x + 86, 130, { arrow: 'grey', color: C.grey, w: 2.5 }) : '') })
  b += t(450, 40, 'Ce que l’on voit depuis la Terre au cours d’un mois lunaire (environ 29,5 jours)', { anchor: 'middle', size: 18, weight: 'bold' })
  b += t(450, 290, 'La Lune est toujours à moitié éclairée par le Soleil ; nous en voyons une partie plus ou moins grande', { anchor: 'middle', size: 16, color: C.grey })
  fig('p5-phases-lune', 'Les phases de la Lune, de la nouvelle Lune à la pleine Lune puis au dernier croissant', svg(900, 310, b))
}
