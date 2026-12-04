// Physique Tle C — schémas dessinés à la place des descriptions, tableau de signes,
// titres qui reprennent après un exercice (sinon pris pour des questions).
export default {
  '794527be': [
    ['(schémas des vecteurs $\\vec{u}$ et $\\vec{v}$)', '{{fig:phy-vecteurs-meme-sens|Deux vecteurs colinéaires et de même sens}}'],
    ['(schéma de l\'addition vectorielle avec $\\vec{u}$, $\\vec{v}$ et $\\vec{F}$)', '{{fig:phy-addition-meme-sens|Somme de deux vecteurs de même sens : F = u + v}}'],
    ['(schéma des vecteurs $\\vec{u}$, $\\vec{v}$ et $\\vec{F}$ en sens contraires)', '{{fig:phy-sens-contraires|Deux vecteurs de sens contraires : F a le sens du plus grand}}'],
    ['Schema \n', '{{fig:phy-parallelogramme|Somme de deux vecteurs de directions quelconques (règle du parallélogramme)}}\n'],
    ['6)- Produit vectoriel de deux vecteurs', '### 6) Produit vectoriel de deux vecteurs'],
    ['(Figure géométrique montrant le vecteur $\\vec{v}$ dans un repère cartésien avec ses projections $\\vec{v}_x$ et $\\vec{v}_y$, ainsi que l\'angle $\\alpha$) ', '{{fig:phy-projection|Projections du vecteur v sur les axes du repère}}'],
    ['II - Notion de trigonométrie1) Dans un triangle rectangle', '## II- Notion de trigonométrie\n\n### 1) Dans un triangle rectangle'],
    ['(Schéma d\'un triangle rectangle $ABC$ rectangle en $A$, avec les angles $\\alpha$ et $\\beta$) ', '{{fig:phy-triangle-rectangle|Triangle ABC rectangle en A}}'],
    ['(Schéma d\'un triangle quelconque $ABC$ avec ses angles $\\alpha$, $\\beta$, $\\gamma$ et une hauteur issue de $A$) ', '{{fig:phy-triangle-quelconque|Triangle quelconque ABC et sa hauteur issue de A}}'],
    // formule fausse dans le manuscrit (sin p + sin q avait la forme de sin p − sin q)
    ['$\\sin p + \\sin q = 2 \\cos\\left(\\frac{p + q}{2}\\right) \\sin\\left(\\frac{p - q}{2}\\right)$', '$\\sin p + \\sin q = 2 \\sin\\left(\\frac{p + q}{2}\\right) \\cos\\left(\\frac{p - q}{2}\\right)$'],
    // tableaux annoncés mais vides à l'import : dérivées et primitives usuelles du programme
    ['Tableau des dérivées usuelles \n', `| Fonction $f(t)$ | Dérivée $f'(t)$ |
|:---:|:---:|
| $k$ (constante) | $0$ |
| $at + b$ | $a$ |
| $t^n$ | $n\\,t^{n-1}$ |
| $\\frac{1}{t}$ | $-\\frac{1}{t^2}$ |
| $\\sqrt{t}$ | $\\frac{1}{2\\sqrt{t}}$ |
| $\\sin(at + b)$ | $a\\cos(at + b)$ |
| $\\cos(at + b)$ | $-a\\sin(at + b)$ |
| $e^{at}$ | $a\\,e^{at}$ |
| $\\ln t$ | $\\frac{1}{t}$ |
| $u + v$ | $u' + v'$ |
| $u \\cdot v$ | $u'v + uv'$ |
| $\\frac{u}{v}$ | $\\frac{u'v - uv'}{v^2}$ |
`],
    ['\nTableau \n', `
| Fonction $f(t)$ | Primitive $F(t)$ ($K$ constante) |
|:---:|:---:|
| $a$ | $at + K$ |
| $t^n$ ($n \\neq -1$) | $\\frac{t^{n+1}}{n+1} + K$ |
| $\\frac{1}{t^2}$ | $-\\frac{1}{t} + K$ |
| $P\\cos(at + b)$ | $\\frac{P}{a}\\sin(at + b) + K$ |
| $P\\sin(at + b)$ | $-\\frac{P}{a}\\cos(at + b) + K$ |
| $e^{at}$ | $\\frac{1}{a}e^{at} + K$ |
| $\\frac{1}{t}$ | $\\ln t + K$ |
`],
  ],
  '276f46f6': [
    ['2- Vecteur accélération du mobile', '### 2) Vecteur accélération du mobile'],
    ['3- Mouvements accéléré, retardé ', '### 3) Mouvements accéléré, retardé'],
    ['(Tableau de signes de l\'équation)', `| $t$ (s) | $0$ | | $\\frac{1}{3}$ | | $+\\infty$ |
|:---:|:---:|:---:|:---:|:---:|:---:|
| $\\vec{a}\\cdot\\vec{v} = 144t - 48$ | | $-$ | $0$ | $+$ | |`],
  ],
  'ac2ff7b0': [
    ['5-a)- Erreur relative ', '#### 5-a) Erreur relative'],
    ['5-b)- Incertitude relative', '#### 5-b) Incertitude relative'],
    ['9/- Les chiffres significatifs', '### 9) Les chiffres significatifs'],
    ['Excercice : 4', 'Exercice : 4'],
    ['10/ Formules d\'approximation', '### 10) Formules d\'approximation'],
  ],
  'f8955749': [
    ['8- Abscisse curviligne ($s$)', '### 8) Abscisse curviligne ($s$)'],
  ],
}
