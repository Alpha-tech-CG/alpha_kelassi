// Schémas de français, d'anglais et de SVT (5e et 4e).
import { C, svg, t, tl, line, path, circle, rect, dot, poly, box } from './lib.mjs'

export const FIG = {}
const fig = (key, caption, s) => { FIG[key] = { caption, svg: s } }
const arrowDown = (x, y1, y2, col = C.grey) => line(x, y1, x, y2, { arrow: Object.keys(C).find((k) => C[k] === col), color: col, w: 2.5 })
const arrowRight = (x1, x2, y, col = C.grey) => line(x1, y, x2, y, { arrow: Object.keys(C).find((k) => C[k] === col), color: col, w: 2.5 })

// ---------------- Français ----------------
{ // schéma narratif
  const steps = [['Situation', 'initiale'], ['Élément', 'perturbateur'], ['Péripéties'], ['Élément de', 'résolution'], ['Situation', 'finale']]
  const ys = [300, 210, 90, 210, 300], cols = [C.green, C.red, C.orange, C.blue, C.green]
  let b = path(`M90,${ys[0] + 40} C250,${ys[0] + 40} 300,60 450,60 C600,60 650,${ys[4] + 40} 810,${ys[4] + 40}`, { color: C.light, w: 10 })
  steps.forEach((s, i) => { const x = 20 + i * 175; b += box(x, ys[i] - 35, 160, 75, s, { size: 18, weight: 'bold', fill: '#fff', color: cols[i], textColor: cols[i] }) })
  b += t(110, 395, 'calme, équilibre', { anchor: 'middle', size: 16, color: C.grey }) + t(450, 395, 'les actions du héros', { anchor: 'middle', size: 16, color: C.grey }) + t(790, 395, 'nouvel équilibre', { anchor: 'middle', size: 16, color: C.grey })
  fig('f5-schema-narratif', 'Le schéma narratif : les cinq étapes d\'un récit, du calme initial au nouvel équilibre', svg(900, 420, b))
}
{ // fonctions dans la phrase
  const words = [['Le pêcheur', C.blue, 'sujet', 'Qui est-ce qui répare ?'], ['répare', C.ink, 'verbe', ''], ['ses filets', C.green, 'COD', 'Il répare quoi ?'], ['au bord du fleuve', C.orange, 'CC de lieu', 'Où ?']]
  let x = 40, b = ''
  const ws = [190, 130, 160, 270]
  words.forEach(([w, c, f, q], i) => {
    b += rect(x, 100, ws[i], 60, { fill: c === C.ink ? C.greyL : c + '22', color: c, r: 8 }) + t(x + ws[i] / 2, 139, w, { anchor: 'middle', size: 24, weight: 'bold', color: c })
    b += line(x + ws[i] / 2, 170, x + ws[i] / 2, 210, { color: c, w: 2 }) + t(x + ws[i] / 2, 238, f, { anchor: 'middle', size: 20, weight: 'bold', color: c })
    if (q) b += t(x + ws[i] / 2, 268, q, { anchor: 'middle', size: 15, color: C.grey, style: 'italic' })
    x += ws[i] + 20
  })
  b += t(450, 60, 'Classe : nom, verbe… (ne change pas)  —  Fonction : rôle dans la phrase', { anchor: 'middle', size: 18, weight: 'bold' })
  b += t(450, 320, 'Le CC peut être déplacé ou supprimé : « Au bord du fleuve, le pêcheur répare ses filets. »', { anchor: 'middle', size: 17, color: C.orange })
  fig('f5-fonctions', 'Les fonctions dans la phrase : sujet, verbe, complément d\'objet direct et complément circonstanciel', svg(900, 350, b))
}
{ // imparfait / passé simple
  let b = rect(60, 150, 780, 50, { fill: C.blueL, color: C.blue, r: 8 }) + t(450, 182, 'IMPARFAIT : le décor, les habitudes, les descriptions (arrière-plan)', { anchor: 'middle', size: 18, weight: 'bold', color: C.blue })
  b += line(40, 270, 870, 270, { arrow: 'ink', w: 2.5 }) + t(860, 300, 'temps', { anchor: 'end', size: 16, style: 'italic' })
  const acts = [[180, 'il sortit'], [380, 'il vit la panthère'], [580, 'il s\'arrêta'], [740, 'il tira']]
  acts.forEach(([x, a]) => { b += dot(x, 270, { color: C.red, r: 10 }) + t(x, 320, a, { anchor: 'middle', size: 17, weight: 'bold', color: C.red }) })
  b += t(450, 365, 'PASSÉ SIMPLE : les actions brèves et successives (premier plan)', { anchor: 'middle', size: 18, weight: 'bold', color: C.red })
  b += t(450, 60, '« La nuit tombait, la forêt était silencieuse… Soudain, le chasseur sortit… »', { anchor: 'middle', size: 19, style: 'italic' })
  b += t(450, 110, 'Le décor dure pendant que les actions se succèdent', { anchor: 'middle', size: 17, color: C.grey })
  fig('f5-temps-recit', "Dans un récit au passé, l'imparfait installe le décor et le passé simple fait avancer l'action", svg(900, 390, b))
}
{ // rimes croisées (strophe originale du cours)
  const vers = [['Le fleuve roule ses eaux brunes', 'A', C.blue], ['Sous le soleil de Brazzaville', 'B', C.orange], ['Les pirogues, filles des lunes,', 'A', C.blue], ['Glissent sans bruit vers les îles.', 'B', C.orange]]
  let b = ''
  vers.forEach(([v, r, c], i) => { const y = 80 + i * 60; b += t(80, y, v, { size: 24, style: 'italic' }) + rect(640, y - 28, 50, 40, { fill: c, color: c, r: 8 }) + t(665, y, r, { anchor: 'middle', size: 22, weight: 'bold', color: '#fff' }) })
  b += path('M700,72 C760,72 760,192 700,192', { color: C.blue, w: 2.5 }) + path('M700,132 C800,132 800,252 700,252', { color: C.orange, w: 2.5 })
  b += t(820, 170, 'ABAB :', { size: 19, weight: 'bold' }) + t(820, 195, 'rimes', { size: 17 }) + t(820, 218, 'croisées', { size: 17 })
  b += box(60, 300, 230, 70, ['AABB', 'rimes plates'], { size: 17, fill: C.greyL, color: C.grey }) + box(335, 300, 230, 70, ['ABAB', 'rimes croisées'], { size: 17, fill: C.yellowL, color: C.orange, weight: 'bold' }) + box(610, 300, 230, 70, ['ABBA', 'rimes embrassées'], { size: 17, fill: C.greyL, color: C.grey })
  fig('f5-rimes', 'Un quatrain (strophe de quatre vers) aux rimes croisées, et les trois dispositions des rimes', svg(920, 390, b))
}
{ // propositions
  const row = (y, title, col, parts) => {
    let b = t(30, y + 32, title, { size: 18, weight: 'bold', color: col })
    let x = 220
    for (const [txt, kind] of parts) {
      const w = txt.length * 10.5 + 30
      b += kind === 'link' ? t(x + w / 2 - 10, y + 32, txt, { anchor: 'middle', size: 20, weight: 'bold', color: C.red }) : rect(x, y, w, 48, { fill: kind === 'sub' ? C.orangeL : C.blueL, color: kind === 'sub' ? C.orange : C.blue, r: 8 }) + t(x + w / 2, y + 31, txt, { anchor: 'middle', size: 18 })
      x += kind === 'link' ? w - 15 : w + 10
    }
    return b
  }
  let b = row(40, 'Juxtaposées', C.blue, [['Il pleut', 'p'], [',', 'link'], ['nous restons à la maison.', 'p']])
  b += row(130, 'Coordonnées', C.blue, [['Il pleut', 'p'], ['donc', 'link'], ['nous restons à la maison.', 'p']])
  b += row(220, 'Subordonnée', C.orange, [['Nous restons à la maison', 'p'], ['parce qu\'', 'link'], ['il pleut.', 'sub']])
  b += t(450, 320, 'En bleu : propositions indépendantes ou principale ; en orange : subordonnée ; en rouge : le lien', { anchor: 'middle', size: 16, color: C.grey })
  fig('f5-propositions', 'Trois façons de relier les propositions d\'une phrase complexe', svg(900, 340, b))
}
{ // lettre officielle
  let b = rect(150, 20, 600, 560, { fill: '#fff', color: C.grey, r: 6 })
  const zone = (x, y, w, h, txt, col) => rect(x, y, w, h, { fill: col + '22', color: col, r: 6, dash: '6 4' }) + tl(x + w / 2, y + h / 2, [].concat(txt), { size: 16, color: col, weight: 'bold' })
  b += zone(175, 40, 220, 70, ['Expéditeur', 'nom, adresse'], C.blue) + zone(505, 40, 220, 50, 'Lieu, date', C.green) + zone(505, 100, 220, 60, ['Destinataire', '(titre, adresse)'], C.purple)
  b += zone(175, 180, 550, 40, 'Objet : le motif en quelques mots', C.orange) + zone(175, 235, 220, 40, 'Monsieur,', C.teal)
  b += zone(175, 290, 550, 150, ['Corps de la lettre :', 'présentation, exposé du problème,', 'demande (vouvoiement)'], C.ink)
  b += zone(175, 455, 550, 50, 'Formule de politesse', C.red) + zone(505, 520, 220, 45, 'Signature', C.green)
  fig('f5-lettre-officielle', "La mise en page d'une lettre officielle", svg(900, 600, b))
}
{ // accord du participe passé
  let b = box(330, 20, 240, 60, 'Participe passé', { size: 20, weight: 'bold', fill: C.greyL, color: C.ink })
  b += arrowDown(330, 80, 140) + arrowDown(450, 80, 140) + arrowDown(570, 80, 140)
  b += line(330, 80, 150, 140, { color: C.grey, arrow: 'grey', w: 2.5 }) + line(570, 80, 750, 140, { color: C.grey, arrow: 'grey', w: 2.5 })
  b += box(30, 140, 240, 110, ['Sans auxiliaire', '→ avec le nom', 'des mangues pourries'], { size: 16, fill: C.greenL, color: C.green })
  b += box(330, 140, 240, 110, ['Avec ÊTRE', '→ avec le sujet', 'Les filles sont arrivées.'], { size: 16, fill: C.blueL, color: C.blue })
  b += box(630, 140, 240, 110, ['Avec AVOIR', 'jamais avec le sujet', 'COD placé avant ?'], { size: 16, fill: C.orangeL, color: C.orange })
  b += line(700, 250, 640, 310, { color: C.green, arrow: 'green', w: 2.5 }) + line(800, 250, 860, 310, { color: C.red, arrow: 'red', w: 2.5 }) + t(655, 285, 'oui', { anchor: 'end', size: 17, weight: 'bold', color: C.green }) + t(845, 285, 'non', { size: 17, weight: 'bold', color: C.red })
  b += box(470, 310, 240, 90, ['accord avec le COD', 'les mangues que', "j'ai achetées"], { size: 16, fill: C.greenL, color: C.green })
  b += box(720, 310, 170, 90, ['pas d\'accord', "J'ai acheté", 'des mangues.'], { size: 16, fill: C.redL, color: C.red })
  fig('f5-participe-passe', "Accorder le participe passé : sans auxiliaire, avec « être » ou avec « avoir »", svg(900, 420, b))
}
{ // formation des mots
  const word = (x, y, parts) => {
    let b = '', cx = x
    for (const [p, k] of parts) {
      const w = p.length * 17 + 30, col = k === 'pre' ? C.blue : k === 'suf' ? C.orange : C.green
      b += rect(cx, y, w, 56, { fill: col + '22', color: col, r: 8 }) + t(cx + w / 2, y + 37, p, { anchor: 'middle', size: 26, weight: 'bold', color: col })
      cx += w + 8
    }
    return b
  }
  let b = word(60, 50, [['in', 'pre'], ['juste', 'rad']]) + word(480, 50, [['jardin', 'rad'], ['ier', 'suf']])
  b += word(60, 150, [['re', 'pre'], ['plant', 'rad'], ['er', 'suf']]) + word(480, 150, [['dé', 'pre'], ['coll', 'rad'], ['age', 'suf']])
  b += rect(60, 260, 22, 22, { fill: C.blue, color: C.blue }) + t(92, 278, 'préfixe (avant)', { size: 18 }) + rect(300, 260, 22, 22, { fill: C.green, color: C.green }) + t(332, 278, 'radical', { size: 18 }) + rect(470, 260, 22, 22, { fill: C.orange, color: C.orange }) + t(502, 278, 'suffixe (après)', { size: 18 })
  b += t(60, 330, 'Famille du mot « terre » : terrain, terrasse, enterrer, souterrain…', { size: 18, style: 'italic' })
  fig('f5-formation-mots', 'Un mot se construit sur un radical, avec un préfixe et/ou un suffixe', svg(900, 360, b))
}
{ // subordonnée relative (4e)
  let b = t(60, 110, 'Le pêcheur', { size: 26 }) + rect(200, 75, 85, 50, { fill: C.blueL, color: C.blue, r: 8 }) + t(242, 110, 'qui', { anchor: 'middle', size: 26, weight: 'bold', color: C.blue }) + t(295, 110, 'vend du poisson est mon oncle.', { size: 26 })
  b += path('M242,75 C242,25 120,25 120,75', { color: C.red, w: 2.5, arrow: 'red' }) + t(180, 30, 'remplace', { anchor: 'middle', size: 16, color: C.red, weight: 'bold' })
  b += line(60, 140, 190, 140, { color: C.red, w: 4 }) + t(125, 170, 'antécédent', { anchor: 'middle', size: 17, weight: 'bold', color: C.red })
  b += line(200, 140, 560, 140, { color: C.blue, w: 4 }) + t(380, 170, 'proposition subordonnée relative', { anchor: 'middle', size: 17, weight: 'bold', color: C.blue })
  const pr = [['qui', 'sujet'], ['que', 'COD'], ['dont', 'complément|introduit par « de »'], ['où', 'lieu ou temps']]
  pr.forEach(([p, f], i) => { const x = 40 + i * 210; b += box(x, 220, 200, 90, [p, ...f.split('|')], { size: 16, fill: C.greyL, color: C.grey, weight: 'bold' }) })
  fig('f4-relative', 'La proposition subordonnée relative complète un nom, son antécédent ; le pronom relatif dépend de sa fonction', svg(900, 320, b))
}
{ // discours direct / indirect
  let b = box(40, 40, 380, 120, ['Discours direct', 'Kevin dit : « Je pars demain. »'], { size: 19, fill: C.blueL, color: C.blue })
  b += box(480, 40, 380, 120, ['Discours indirect', 'Kevin dit qu\'il part le lendemain.'], { size: 19, fill: C.orangeL, color: C.orange })
  b += arrowRight(425, 475, 100, C.grey)
  const ch = [['ponctuation (: « »)', 'verbe introducteur + que, si…'], ['je, nous', 'il, ils'], ['demain, ici', 'le lendemain, là'], ['présent (si le verbe introducteur est au passé)', 'imparfait']]
  ch.forEach(([a, c], i) => { const y = 200 + i * 48; b += t(220, y, a, { anchor: 'middle', size: 16, color: C.blue }) + t(450, y, '→', { anchor: 'middle', size: 20, weight: 'bold' }) + t(670, y, c, { anchor: 'middle', size: 16, color: C.orange }) })
  fig('f4-discours', 'Passer du discours direct au discours indirect : ce qui change', svg(900, 400, b))
}
{ // argumentation
  let b = box(300, 20, 300, 70, ['THÈSE', "l'opinion défendue"], { size: 18, weight: 'bold', fill: C.redL, color: C.red })
  for (let i = 0; i < 3; i++) {
    const x = 40 + i * 290
    b += line(450, 90, x + 120, 150, { color: C.grey, arrow: 'grey', w: 2.5 })
    b += box(x, 150, 240, 70, [`Argument ${i + 1}`, 'une raison'], { size: 17, weight: 'bold', fill: C.blueL, color: C.blue })
    b += arrowDown(x + 120, 220, 270) + box(x, 270, 240, 70, ['Exemple', 'un fait précis qui illustre'], { size: 16, fill: C.greenL, color: C.green })
  }
  b += t(450, 380, 'Connecteurs : d\'abord, ensuite, de plus, enfin, par exemple, donc…', { anchor: 'middle', size: 17, color: C.grey, style: 'italic' })
  fig('f4-argumentation', "L'architecture d'une argumentation : une thèse, des arguments, chacun appuyé par un exemple", svg(900, 400, b))
}
{ // voix active / passive
  let b = t(450, 50, 'Voix active', { anchor: 'middle', size: 20, weight: 'bold', color: C.blue })
  b += box(90, 70, 260, 60, 'Les élèves', { size: 22, fill: C.blueL, color: C.blue }) + box(370, 70, 160, 60, 'plantent', { size: 22, fill: C.greyL, color: C.grey }) + box(550, 70, 260, 60, 'des arbres.', { size: 22, fill: C.greenL, color: C.green })
  b += t(220, 155, 'sujet (agent)', { anchor: 'middle', size: 16, color: C.blue }) + t(680, 155, 'COD', { anchor: 'middle', size: 16, color: C.green })
  b += path('M680,165 C680,210 220,210 220,250', { color: C.green, w: 2.5, arrow: 'green' }) + path('M220,165 C220,215 700,215 700,250', { color: C.blue, w: 2.5, arrow: 'blue', dash: '7 5' })
  b += box(90, 255, 260, 60, 'Des arbres', { size: 22, fill: C.greenL, color: C.green }) + box(370, 255, 200, 60, 'sont plantés', { size: 22, fill: C.greyL, color: C.grey }) + box(590, 255, 260, 60, 'par les élèves.', { size: 22, fill: C.blueL, color: C.blue })
  b += t(220, 340, 'sujet (subit l\'action)', { anchor: 'middle', size: 16, color: C.green }) + t(720, 340, 'complément d\'agent', { anchor: 'middle', size: 16, color: C.blue })
  b += t(450, 385, 'Voix passive : être (au temps du verbe actif) + participe passé accordé avec le sujet', { anchor: 'middle', size: 18, weight: 'bold', color: C.orange })
  fig('f4-voix-passive', 'Passer de la voix active à la voix passive : le COD devient sujet, le sujet devient complément d\'agent', svg(900, 410, b))
}
{ // plan du texte argumentatif
  let b = box(150, 20, 600, 80, ['Introduction', 'amener le sujet · poser la question · annoncer le plan'], { size: 17, fill: C.blueL, color: C.blue, weight: 'bold' })
  for (let i = 0; i < 3; i++) b += box(150, 125 + i * 75, 600, 60, [`Paragraphe ${i + 1} : argument + explication + exemple`], { size: 17, fill: C.greenL, color: C.green })
  b += box(150, 360, 600, 80, ['Conclusion', 'bilan · réponse à la question · ouverture'], { size: 17, fill: C.orangeL, color: C.orange, weight: 'bold' })
  b += t(800, 230, 'Dévelop-', { size: 16, color: C.green }) + t(800, 252, 'pement', { size: 16, color: C.green })
  fig('f4-plan-argumentatif', "Le plan d'un texte argumentatif : introduction, développement en paragraphes, conclusion", svg(900, 460, b))
}
{ // résumé
  const st = [['1. Lire', 'le texte en entier, deux fois'], ['2. Repérer', "l'idée essentielle de chaque paragraphe"], ['3. Supprimer', 'exemples, répétitions, détails'], ['4. Reformuler', 'avec ses propres mots, sans « je »'], ['5. Compter', 'les mots (environ le quart du texte)']]
  let b = ''
  st.forEach(([a, c], i) => { const y = 25 + i * 82; b += box(40, y, 220, 62, a, { size: 20, weight: 'bold', fill: C.green, color: C.green, textColor: '#fff' }) + t(290, y + 39, c, { size: 19 }) + (i < 4 ? arrowDown(150, y + 62, y + 82, C.green) : '') })
  fig('f4-resume', 'Les étapes pour résumer un texte', svg(900, 440, b))
}

// ---------------- Anglais ----------------
{ // present perfect vs past simple
  let b = line(40, 160, 870, 160, { arrow: 'ink', w: 2.5 }) + t(760, 195, 'NOW', { anchor: 'middle', size: 20, weight: 'bold', color: C.green }) + line(760, 130, 760, 190, { color: C.green, w: 4 })
  b += dot(250, 160, { color: C.red, r: 10 }) + t(250, 120, 'in 2023', { anchor: 'middle', size: 18, weight: 'bold', color: C.red }) + t(250, 230, 'We went to Kinkala in 2023.', { anchor: 'middle', size: 18, style: 'italic' }) + t(250, 258, 'PAST SIMPLE : date précise, terminé', { anchor: 'middle', size: 16, weight: 'bold', color: C.red })
  b += path('M420,160 Q590,60 755,160', { color: C.blue, w: 3, arrow: 'blue', dash: '7 5' }) + t(590, 80, 'quand ? on ne sait pas', { anchor: 'middle', size: 16, color: C.blue })
  b += t(600, 300, "I have never been to Ouesso. She has already built a website.", { anchor: 'middle', size: 18, style: 'italic' }) + t(600, 328, 'PRESENT PERFECT : lien avec maintenant (ever, never, already, yet, just)', { anchor: 'middle', size: 16, weight: 'bold', color: C.blue })
  fig('a4-present-perfect', 'Present perfect ou past simple ? Une date précise demande le past simple ; une expérience liée au présent, le present perfect', svg(900, 350, b))
}
{ // past continuous / past simple
  let b = line(40, 180, 870, 180, { arrow: 'ink', w: 2.5 }) + rect(150, 150, 560, 60, { fill: C.blueL, color: C.blue, r: 10 }) + t(300, 187, 'She was sleeping…', { anchor: 'middle', size: 22, weight: 'bold', color: C.blue })
  b += line(560, 100, 560, 210, { color: C.red, w: 4 }) + dot(560, 180, { color: C.red, r: 10 }) + t(560, 85, '…when the storm started.', { anchor: 'middle', size: 22, weight: 'bold', color: C.red })
  b += t(430, 260, 'PAST CONTINUOUS (was / were + -ing) : action en cours, longue', { anchor: 'middle', size: 17, color: C.blue, weight: 'bold' })
  b += t(430, 290, 'PAST SIMPLE : action brève qui interrompt', { anchor: 'middle', size: 17, color: C.red, weight: 'bold' })
  fig('a4-past-continuous', 'Le past continuous décrit une action en cours ; le past simple, l\'action brève qui l\'interrompt (when / while)', svg(900, 320, b))
}
{ // daily routine
  const items = [['6:00', 'I get up'], ['6:30', 'I have a shower'], ['7:00', 'I have breakfast'], ['7:30', 'I go to school'], ['12:30', 'I have lunch'], ['5:00 pm', 'I do my homework'], ['9:30 pm', 'I go to bed']]
  let b = line(60, 110, 860, 110, { color: C.green, w: 5 })
  items.forEach(([h, a], i) => { const x = 80 + i * 125; b += dot(x, 110, { color: C.green, r: 11 }) + t(x, 80, h, { anchor: 'middle', size: 17, weight: 'bold', color: C.green }) + tl(x, 160, a.split(' ').length > 3 ? [a.split(' ').slice(0, 2).join(' '), a.split(' ').slice(2).join(' ')] : [a], { size: 16 }) })
  b += t(450, 240, 'Present simple : I get up — She gets up (+ s à la 3ᵉ personne)', { anchor: 'middle', size: 19, weight: 'bold' })
  b += t(450, 275, 'Adverbes de fréquence : always, usually, often, sometimes, never', { anchor: 'middle', size: 17, color: C.grey })
  fig('a5-routine', 'A school day : la routine quotidienne au present simple', svg(900, 300, b))
}
{ // directions
  let b = rect(0, 0, 900, 420, { fill: '#f9fafb', color: '#f9fafb', sw: 0 })
  b += rect(380, 0, 80, 420, { fill: '#d1d5db', color: '#d1d5db', sw: 0 }) + rect(0, 190, 900, 70, { fill: '#d1d5db', color: '#d1d5db', sw: 0 })
  const bld = (x, y, w, h, n, col) => rect(x, y, w, h, { fill: col + '33', color: col, r: 6 }) + tl(x + w / 2, y + h / 2, n.split('|'), { size: 16, weight: 'bold', color: col })
  b += bld(470, 40, 180, 130, 'the|hospital', C.red) + bld(180, 40, 180, 130, 'the|market', C.orange) + bld(470, 280, 180, 120, 'the bank', C.blue) + bld(180, 280, 180, 120, 'the school', C.green) + bld(680, 280, 180, 120, 'the church', C.purple)
  b += circle(420, 400, 14, { fill: C.ink, color: C.ink }) + t(450, 408, 'You are here', { size: 15, weight: 'bold' })
  b += path('M420,385 L420,225 L700,225', { color: C.red, w: 4, arrow: 'red', dash: '10 6' })
  b += box(660, 30, 230, 150, ['Go straight on,', 'then turn right.', 'The hospital is', 'on your left.'], { size: 15, fill: '#fff', color: C.red })
  b += t(10, 230, 'Main Street', { size: 15, style: 'italic', color: C.grey })
  fig('a5-directions', 'Asking for and giving directions : go straight on, turn left / right, next to, opposite, between', svg(900, 420, b))
}
{ // email
  let b = rect(120, 20, 660, 470, { fill: '#fff', color: C.grey, r: 10 }) + rect(120, 20, 660, 44, { fill: C.blueL, color: C.grey, r: 10 })
  const fld = (y, k, v) => t(140, y, k, { size: 17, weight: 'bold', color: C.grey }) + t(240, y, v, { size: 17 })
  b += t(450, 49, 'New message', { anchor: 'middle', size: 17, weight: 'bold', color: C.blue })
  b += fld(95, 'To:', 'kwame.mensah@example.com') + fld(125, 'Subject:', 'My trip to Pointe-Noire') + line(130, 140, 770, 140, { color: C.light })
  const body = [['Hi Kwame,', 'formule d\'appel', C.green], ['How are you? I\'m writing to tell you about my holidays…', 'introduction', C.blue], ['Last week, I went to Pointe-Noire with my family…', 'body (paragraphes)', C.blue], ['Write back soon!', 'formule finale', C.orange], ['Best wishes, Grâce', 'signature', C.orange]]
  body.forEach(([s, n, c], i) => { const y = 185 + i * 62; b += t(140, y, s, { size: 17, style: 'italic' }) + t(140, y + 22, n, { size: 14, color: c, weight: 'bold' }) })
  b += t(450, 520, 'Lettre officielle : Dear Sir or Madam, … Yours faithfully,', { anchor: 'middle', size: 16, color: C.grey })
  fig('a4-email', 'The layout of an informal e-mail (adresse fictive)', svg(900, 540, b))
}

// ---------------- SVT ----------------
{ // chaîne alimentaire
  const ch = [['algues', 'producteur', C.green], ['têtard', 'consommateur 1', C.orange], ['larve de libellule', 'consommateur 2', C.orange], ['poisson', 'consommateur 3', C.orange], ['martin-pêcheur', 'consommateur 4', C.red]]
  let b = ''
  ch.forEach(([n, r, c], i) => { const x = 20 + i * 178; b += box(x, 60, 150, 70, n.length > 14 ? n.split(' de ').map((s, k) => (k ? 'de ' + s : s)) : n, { size: 17, weight: 'bold', fill: c + '22', color: c }) + t(x + 75, 158, r, { anchor: 'middle', size: 15, color: C.grey }) + (i < 4 ? arrowRight(x + 152, x + 176, 95, C.ink) : '') })
  b += t(450, 215, '→ se lit « est mangé par »', { anchor: 'middle', size: 18, weight: 'bold' })
  b += box(250, 245, 400, 60, ['Décomposeurs (bactéries, champignons) :', 'la matière morte redevient matière minérale'], { size: 15, fill: C.greyL, color: C.brown })
  fig('s5-chaine-alimentaire', 'Une chaîne alimentaire de la mare : chaque être vivant est mangé par le suivant', svg(900, 320, b))
}
{ // échanges gazeux de la plante
  let b = rect(40, 30, 390, 360, { fill: C.yellowL, color: C.orange, r: 14 }) + rect(470, 30, 390, 360, { fill: '#e0e7ff', color: C.blue, r: 14 })
  b += t(235, 65, 'LE JOUR (à la lumière)', { anchor: 'middle', size: 19, weight: 'bold', color: C.orange }) + t(665, 65, 'LA NUIT (à l\'obscurité)', { anchor: 'middle', size: 19, weight: 'bold', color: C.blue })
  const leaf = (x, y) => path(`M${x - 70},${y} C${x - 30},${y - 60} ${x + 50},${y - 60} ${x + 80},${y} C${x + 50},${y + 60} ${x - 30},${y + 60} ${x - 70},${y} Z`, { fill: '#4ade80', color: C.green, w: 2.5 }) + line(x - 70, y, x + 80, y, { color: C.green, w: 2 })
  b += leaf(235, 215) + leaf(665, 215)
  b += line(60, 140, 150, 185, { arrow: 'ink', w: 2.5 }) + t(60, 130, 'CO₂ absorbé', { size: 16, weight: 'bold' }) + line(320, 185, 410, 140, { arrow: 'green', color: C.green, w: 2.5 }) + t(310, 130, 'O₂ rejeté', { size: 16, weight: 'bold', color: C.green })
  b += tl(235, 320, ['photosynthèse (fort)', '+ respiration (faible)'], { size: 16 })
  b += line(490, 140, 580, 185, { arrow: 'green', color: C.green, w: 2.5 }) + t(490, 130, 'O₂ absorbé', { size: 16, weight: 'bold', color: C.green }) + line(750, 185, 840, 140, { arrow: 'ink', w: 2.5 }) + t(745, 130, 'CO₂ rejeté', { size: 16, weight: 'bold' })
  b += tl(665, 320, ['respiration seule', '(jour et nuit)'], { size: 16 })
  fig('s5-echanges-plante', 'Les échanges gazeux d\'une feuille : la plante respire jour et nuit, mais à la lumière la photosynthèse domine', svg(900, 410, b))
}
{ // profil de sol
  const layers = [[60, 40, '#3f2a14', 'Litière et humus', 'feuilles mortes, matière organique'], [100, 100, '#7c4a1e', 'Horizon A', 'terre arable, riche en humus'], [200, 110, '#b45309', 'Horizon B', 'argiles, oxydes de fer'], [310, 90, '#d6a46b', 'Horizon C', 'roche altérée, fragments'], [400, 60, '#9ca3af', 'Roche-mère', 'roche intacte']]
  let b = ''
  for (const [y, h, col, n, d] of layers) b += rect(80, y, 300, h, { fill: col, color: C.ink, sw: 1.5 }) + line(385, y + h / 2, 430, y + h / 2, { w: 1.5 }) + t(440, y + h / 2 - 2, n, { size: 19, weight: 'bold' }) + t(440, y + h / 2 + 22, d, { size: 15, color: C.grey })
  for (let i = 0; i < 6; i++) b += path(`M${120 + i * 45},60 q-8,40 4,${70 + (i % 3) * 25}`, { color: '#fde68a', w: 2 })
  for (let i = 0; i < 9; i++) b += circle(110 + ((i * 67) % 260), 335 + ((i * 29) % 50), 8 + (i % 3) * 3, { fill: '#9ca3af', color: C.ink, w: 1 })
  b += path('M80,60 Q120,30 160,60 Q200,25 240,60 Q290,30 330,60 Q360,40 380,60', { color: C.green, w: 6 })
  b += t(230, 490, 'Le sol se forme lentement à partir de la roche-mère', { anchor: 'middle', size: 16, color: C.grey })
  fig('s5-profil-sol', 'Le profil d\'un sol : des couches (horizons) superposées au-dessus de la roche-mère', svg(900, 510, b))
}
{ // volcan (sert aussi de corrigé)
  let b = rect(0, 0, 900, 520, { fill: '#f9fafb', color: '#f9fafb', sw: 0 })
  b += path('M60,330 L360,120 L420,110 L480,120 L800,330 Z', { fill: '#a8a29e', color: '#57534e', w: 2.5 })
  b += rect(0, 330, 900, 190, { fill: '#d6d3d1', color: '#d6d3d1', sw: 0 }) + path('M0,330 L900,330', { color: '#57534e', w: 2 })
  b += path('M300,460 C300,420 540,420 540,460 C540,500 300,500 300,460 Z', { fill: C.red, color: '#7f1d1d', w: 2.5 })
  b += path('M405,430 L405,330 L410,120 L430,120 L435,330 L435,430 Z', { fill: C.orange, color: '#7f1d1d', w: 2 })
  b += path('M480,120 C520,150 540,200 600,260 C630,290 660,300 700,320', { color: C.red, w: 12 }) + path('M480,120 C520,150 540,200 600,260 C630,290 660,300 700,320', { color: C.yellow, w: 4 })
  b += path('M420,105 C380,70 400,40 360,20 M420,105 C430,60 470,50 450,15 M425,105 C470,80 500,70 520,30', { color: '#6b7280', w: 10, opacity: 0.6 })
  for (const [x, y] of [[360, 50], [470, 30], [520, 60], [340, 80]]) b += circle(x, y, 7, { fill: '#44403c', color: '#44403c' })
  const lab = (x1, y1, x2, y2, n) => line(x1, y1, x2, y2, { w: 1.8 }) + t(x2 + (x2 > x1 ? 8 : -8), y2 + 6, n, { size: 19, weight: 'bold', anchor: x2 > x1 ? 'start' : 'end' })
  b += lab(540, 470, 640, 470, 'chambre magmatique') + lab(430, 260, 180, 230, 'cheminée') + lab(420, 115, 230, 120, 'cratère') + lab(640, 285, 760, 230, 'coulée de lave') + lab(500, 40, 650, 40, 'panache (gaz, cendres)') + lab(350, 60, 200, 60, 'projections')
  fig('s4-volcan-schema', "Coupe d'un volcan : le magma de la chambre magmatique monte par la cheminée et sort au cratère", svg(900, 520, b))
}
{ // séisme : foyer, épicentre
  let b = rect(0, 150, 900, 330, { fill: '#e7e5e4', color: '#e7e5e4', sw: 0 }) + line(0, 150, 900, 150, { w: 3, color: '#57534e' })
  b += line(560, 150, 380, 480, { color: '#7f1d1d', w: 4, dash: '12 6' }) + t(330, 470, 'faille', { size: 18, weight: 'bold', color: '#7f1d1d', anchor: 'end' })
  const F = [470, 315]
  for (const r of [50, 100, 150, 200]) b += circle(...F, r, { color: C.orange, w: 2, dash: '6 6' })
  b += path(`M${F[0] - 25},${F[1] - 25} L${F[0] + 25},${F[1] + 25} M${F[0] - 25},${F[1] + 25} L${F[0] + 25},${F[1] - 25}`, { color: C.red, w: 5 })
  b += t(F[0] + 40, F[1] + 50, 'FOYER (hypocentre)', { size: 19, weight: 'bold', color: C.red })
  b += line(F[0], F[1], F[0], 150, { color: C.red, w: 2, dash: '4 4' }) + dot(F[0], 150, { color: C.red, r: 9 }) + t(F[0], 135, 'ÉPICENTRE', { anchor: 'middle', size: 19, weight: 'bold', color: C.red })
  b += t(650, 250, 'ondes sismiques', { size: 18, weight: 'bold', color: C.orange })
  for (const x of [150, 220, 720, 790]) b += rect(x, 100, 40, 50, { fill: '#fff', color: C.ink }) + path(`M${x - 5},100 L${x + 20},80 L${x + 45},100`, { color: C.ink, w: 2, fill: C.redL })
  b += t(450, 40, "Les dégâts sont les plus forts près de l'épicentre", { anchor: 'middle', size: 18, color: C.grey })
  fig('s4-seisme', "Un séisme : la rupture se produit au foyer, en profondeur ; l'épicentre est le point de la surface situé juste au-dessus", svg(900, 480, b))
}
{ // double circulation
  let b = ''
  b += box(330, 20, 240, 70, ['POUMONS', '(le sang se charge en O₂)'], { size: 16, weight: 'bold', fill: '#fce7f3', color: '#be185d' })
  b += box(300, 380, 300, 70, ['ORGANES', '(le sang cède O₂ et nutriments)'], { size: 16, weight: 'bold', fill: C.greyL, color: C.ink })
  b += rect(360, 170, 90, 120, { fill: '#bfdbfe', color: C.blue, r: 10 }) + rect(450, 170, 90, 120, { fill: '#fecaca', color: C.red, r: 10 }) + t(405, 235, 'cœur', { anchor: 'middle', size: 15, weight: 'bold' }) + t(495, 235, 'cœur', { anchor: 'middle', size: 15, weight: 'bold' })
  b += t(405, 210, 'droit', { anchor: 'middle', size: 14 }) + t(495, 210, 'gauche', { anchor: 'middle', size: 14 })
  b += path('M380,170 C300,140 300,110 360,90', { color: C.blue, w: 6, arrow: 'blue' }) + t(250, 140, 'artère pulmonaire', { size: 15, color: C.blue, anchor: 'middle' })
  b += path('M540,90 C600,110 600,140 520,170', { color: C.red, w: 6, arrow: 'red' }) + t(660, 140, 'veines pulmonaires', { size: 15, color: C.red, anchor: 'middle' })
  b += path('M520,290 C640,320 640,360 560,380', { color: C.red, w: 6, arrow: 'red' }) + t(740, 330, 'aorte (sang riche en O₂)', { size: 15, color: C.red, anchor: 'middle' })
  b += path('M340,380 C260,360 260,320 380,290', { color: C.blue, w: 6, arrow: 'blue' }) + t(150, 330, 'veines caves (sang riche en CO₂)', { size: 15, color: C.blue, anchor: 'middle' })
  b += t(800, 60, 'petite circulation', { size: 15, color: C.grey, anchor: 'middle' }) + t(800, 420, 'grande circulation', { size: 15, color: C.grey, anchor: 'middle' })
  fig('s4-double-circulation', 'La double circulation : le cœur droit envoie le sang aux poumons, le cœur gauche l\'envoie à tous les organes', svg(900, 470, b))
}
void [poly, circle]

// ---------------- Histoire ----------------
{ // commerce triangulaire (schéma sans échelle)
  let b = rect(0, 0, 900, 560, { fill: '#e0f2fe', color: '#e0f2fe', sw: 0 }) + t(450, 300, 'Océan Atlantique', { anchor: 'middle', size: 20, style: 'italic', color: '#0369a1' })
  b += path('M560,40 C620,30 720,40 760,80 C780,120 720,150 680,160 C640,170 590,150 570,120 C550,90 540,60 560,40 Z', { fill: '#fde68a', color: C.brown })
  b += path('M600,220 C660,200 760,210 800,260 C830,320 800,400 760,470 C740,510 700,520 680,480 C660,420 630,360 600,330 C570,300 560,250 600,220 Z', { fill: '#bbf7d0', color: C.green })
  b += path('M60,60 C150,40 250,60 260,120 C270,170 220,200 200,230 C230,280 270,330 250,420 C230,500 180,530 160,480 C140,420 150,330 120,280 C80,220 40,140 60,60 Z', { fill: '#fecaca', color: C.red })
  b += t(665, 100, 'EUROPE', { anchor: 'middle', size: 22, weight: 'bold', color: C.brown }) + t(700, 340, 'AFRIQUE', { anchor: 'middle', size: 22, weight: 'bold', color: C.green }) + t(160, 300, 'AMÉRIQUES', { anchor: 'middle', size: 22, weight: 'bold', color: C.red })
  b += path('M640,165 C640,190 650,200 660,215', { color: C.ink, w: 4, arrow: 'ink' }) + t(625, 190, '① tissus, armes,', { size: 16, weight: 'bold', anchor: 'end' }) + t(625, 210, 'alcool, pacotille', { size: 16, weight: 'bold', anchor: 'end' })
  b += path('M600,330 C480,360 360,360 265,350', { color: C.red, w: 5, arrow: 'red' }) + t(430, 395, '② captifs africains', { anchor: 'middle', size: 18, weight: 'bold', color: C.red }) + t(430, 418, '(la traversée)', { anchor: 'middle', size: 15, color: C.red })
  b += path('M250,130 C350,70 450,70 555,85', { color: C.brown, w: 4, arrow: 'brown' }) + t(400, 60, '③ sucre, coton, café', { anchor: 'middle', size: 17, weight: 'bold', color: C.brown })
  b += t(450, 545, 'Schéma sans échelle', { anchor: 'middle', size: 14, color: C.grey, style: 'italic' })
  fig('h5-commerce-triangulaire', 'Le commerce triangulaire (XVIe-XIXe siècle) : les trois étapes du voyage des navires négriers', svg(900, 560, b))
}
