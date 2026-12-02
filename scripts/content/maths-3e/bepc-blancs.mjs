// Sujets type BEPC blanc — Mathématiques 3e (origin = 'genere', exam_kind = 'bac_blanc').
// Chaque sujet est un énoncé complet (activités numériques + géométriques + problème),
// durée 2 h, noté sur 20. Tous les résultats ont été recalculés et vérifiés.
// Publication : node scripts/content/maths-3e/publish-bepc-blancs.mjs
const R = String.raw

const BAREME = [
  { label: 'Exercice 1 — Activités numériques', points: 6 },
  { label: 'Exercice 2 — Activités géométriques', points: 6 },
  { label: 'Problème', points: 8 },
]

export const PAPERS = [
  {
    title: 'BEPC blanc n°1 — Mathématiques : racines, calcul littéral, triangle rectangle, Thalès, fonction affine et système',
    exam_kind: 'bac_blanc',
    duration_min: 120,
    bareme: BAREME,
    statement: R`**Sujet type BEPC blanc — Mathématiques — Durée : 2 h — Noté sur 20**

### Exercice 1 — Activités numériques (6 points)

1. Écris le réel $A = \sqrt{50} - 3\sqrt{2} + \sqrt{18}$ sous la forme $a\sqrt{2}$.
2. Rends rationnel le dénominateur de $B = \dfrac{6}{\sqrt{3}}$.
3. Développe et réduis $C = (2x - 3)^2 - (x + 1)(x - 1)$.
4. Factorise $D = 9x^2 - 25$ et $E = x^2 + 4x + 4$.
5. Résous dans $\mathbb{R}$ l'équation $x^2 = 49$.

### Exercice 2 — Activités géométriques (6 points)

$ABC$ est un triangle rectangle en $A$ tel que $AB = 6$ cm et $AC = 8$ cm.

1. Calcule la longueur $BC$.
2. Calcule $\cos\widehat{B}$ et $\sin\widehat{B}$.
3. $M$ est le point de $[AB]$ tel que $AM = 3$ cm ; la parallèle à $(BC)$ passant par $M$ coupe $[AC]$ en $N$. Calcule $AN$ et $MN$.

### Problème (8 points)

**Partie A.** Un taxi facture une prise en charge de $400$ F, puis $150$ F par kilomètre parcouru. On note $p(x)$ le prix payé pour $x$ kilomètres.
1. Exprime $p(x)$ en fonction de $x$.
2. Calcule le prix d'une course de $10$ km.
3. Un client a payé $2\,200$ F. Quelle distance a-t-il parcourue ?

**Partie B.** Au marché, $3$ cahiers et $2$ stylos coûtent $1\,100$ F ; $2$ cahiers et $3$ stylos coûtent $1\,150$ F. On note $x$ le prix d'un cahier et $y$ celui d'un stylo.
4. Traduis l'énoncé par un système de deux équations.
5. Résous ce système et donne le prix d'un cahier et d'un stylo.`,
    solution: R`### Corrigé — Exercice 1

1. $\sqrt{50} = 5\sqrt{2}$ et $\sqrt{18} = 3\sqrt{2}$, donc $A = 5\sqrt{2} - 3\sqrt{2} + 3\sqrt{2} = 5\sqrt{2}$.
2. $B = \dfrac{6}{\sqrt{3}} = \dfrac{6\sqrt{3}}{3} = 2\sqrt{3}$.
3. $(2x-3)^2 = 4x^2 - 12x + 9$ et $(x+1)(x-1) = x^2 - 1$, donc $C = 4x^2 - 12x + 9 - x^2 + 1 = 3x^2 - 12x + 10$.
4. $D = (3x - 5)(3x + 5)$ et $E = (x + 2)^2$.
5. $x^2 = 49 \iff x = 7$ ou $x = -7$ ; $S = \{-7\,;\,7\}$.

### Corrigé — Exercice 2

1. $BC^2 = AB^2 + AC^2 = 36 + 64 = 100$, donc $BC = 10$ cm.
2. $\cos\widehat{B} = \dfrac{AB}{BC} = \dfrac{6}{10} = 0{,}6$ et $\sin\widehat{B} = \dfrac{AC}{BC} = \dfrac{8}{10} = 0{,}8$.
3. Comme $(MN) \parallel (BC)$, le théorème de Thalès donne $\dfrac{AM}{AB} = \dfrac{AN}{AC} = \dfrac{MN}{BC}$.
   $AN = \dfrac{AM \times AC}{AB} = \dfrac{3 \times 8}{6} = 4$ cm et $MN = \dfrac{AM \times BC}{AB} = \dfrac{3 \times 10}{6} = 5$ cm.

### Corrigé — Problème

**Partie A.**
1. $p(x) = 150x + 400$.
2. $p(10) = 150 \times 10 + 400 = 1\,900$ F.
3. $150x + 400 = 2\,200 \iff 150x = 1\,800 \iff x = 12$. La distance est de $12$ km.

**Partie B.**
4. $\begin{cases} 3x + 2y = 1100 \\ 2x + 3y = 1150 \end{cases}$
5. On multiplie la 1ʳᵉ équation par $3$ et la 2ᵉ par $2$ : $\begin{cases} 9x + 6y = 3300 \\ 4x + 6y = 2300 \end{cases}$
   Par soustraction : $5x = 1\,000$, donc $x = 200$. Puis $3 \times 200 + 2y = 1100 \Rightarrow 2y = 500 \Rightarrow y = 250$.
   Un cahier coûte $200$ F et un stylo $250$ F (vérification : $2 \times 200 + 3 \times 250 = 1\,150$ F).`,
  },
  {
    title: 'BEPC blanc n°2 — Mathématiques : racines, identités, cercle et corde, angle inscrit, statistiques et proportionnalité',
    exam_kind: 'bac_blanc',
    duration_min: 120,
    bareme: BAREME,
    statement: R`**Sujet type BEPC blanc — Mathématiques — Durée : 2 h — Noté sur 20**

### Exercice 1 — Activités numériques (6 points)

1. Calcule $A = 3\sqrt{2} \times \sqrt{8}$.
2. Rends rationnel le dénominateur de $B = \dfrac{10}{\sqrt{5}}$.
3. Développe et réduis $C = (3x + 1)(3x - 1) + (x - 2)^2$.
4. Factorise $D = x^2 - 10x + 25$ et $E = 4x^2 - 9$.
5. Résous dans $\mathbb{R}$ l'équation $(x - 2)(x + 5) = 0$.

### Exercice 2 — Activités géométriques (6 points)

**A.** Un cercle a pour centre $O$ et pour rayon $r = 5$ cm. Une droite $(D)$ est située à la distance $d = 3$ cm du centre.
1. Précise la position de la droite $(D)$ par rapport au cercle.
2. La droite coupe le cercle en $A$ et $B$. Calcule la longueur de la corde $[AB]$.

**B.** $[AB]$ est un diamètre d'un cercle de centre $O$ ; $M$ est un point du cercle tel que $\widehat{MAB} = 40^\circ$.
3. Quelle est la nature du triangle $AMB$ ? Justifie, puis calcule $\widehat{ABM}$.

### Problème (8 points)

**Partie A.** On a relevé les notes de $10$ élèves : $6 \;;\; 8 \;;\; 9 \;;\; 10 \;;\; 10 \;;\; 12 \;;\; 12 \;;\; 12 \;;\; 15 \;;\; 16$.
1. Calcule la moyenne de la classe.
2. Donne le mode et l'étendue de cette série.
3. Détermine la médiane.

**Partie B.** On sait que $5$ kg de riz coûtent $2\,500$ F, et que le prix est proportionnel à la masse.
4. Quel est le prix d'un kilogramme de riz ?
5. Exprime le prix $p(x)$ de $x$ kilogrammes, puis calcule le prix de $8$ kg.
6. Combien de kilogrammes peut-on acheter avec $3\,500$ F ?`,
    solution: R`### Corrigé — Exercice 1

1. $A = 3\sqrt{2} \times \sqrt{8} = 3\sqrt{16} = 3 \times 4 = 12$.
2. $B = \dfrac{10}{\sqrt{5}} = \dfrac{10\sqrt{5}}{5} = 2\sqrt{5}$.
3. $(3x+1)(3x-1) = 9x^2 - 1$ et $(x-2)^2 = x^2 - 4x + 4$, donc $C = 10x^2 - 4x + 3$.
4. $D = (x - 5)^2$ et $E = (2x - 3)(2x + 3)$.
5. $(x-2)(x+5) = 0 \iff x = 2$ ou $x = -5$ ; $S = \{-5\,;\,2\}$.

### Corrigé — Exercice 2

**A.**
1. $d = 3 < 5 = r$ : la droite est **sécante** au cercle (deux points communs).
2. $\left(\dfrac{AB}{2}\right)^2 + d^2 = r^2 \Rightarrow \left(\dfrac{AB}{2}\right)^2 = 25 - 9 = 16 \Rightarrow \dfrac{AB}{2} = 4$, donc $AB = 8$ cm.

**B.**
3. Comme $[AB]$ est un diamètre, l'angle inscrit $\widehat{AMB}$ intercepte un demi-cercle : le triangle $AMB$ est **rectangle en $M$**. La somme des angles donne $\widehat{ABM} = 180^\circ - 90^\circ - 40^\circ = 50^\circ$.

### Corrigé — Problème

**Partie A.**
1. Somme $= 6+8+9+10+10+12+12+12+15+16 = 110$. Moyenne $= \dfrac{110}{10} = 11$.
2. Mode $= 12$ (effectif $3$) ; étendue $= 16 - 6 = 10$.
3. La série ordonnée a $10$ valeurs : la médiane est la moyenne des $5^e$ et $6^e$ valeurs, soit $\dfrac{10 + 12}{2} = 11$.

**Partie B.**
4. Prix d'un kg $= \dfrac{2\,500}{5} = 500$ F.
5. $p(x) = 500x$ ; $p(8) = 500 \times 8 = 4\,000$ F.
6. $500x = 3\,500 \iff x = 7$. On peut acheter $7$ kg.`,
  },
  {
    title: 'BEPC blanc n°3 — Mathématiques : racines, factorisation, repérage et Pythagore, Thalès et aire, système',
    exam_kind: 'bac_blanc',
    duration_min: 120,
    bareme: BAREME,
    statement: R`**Sujet type BEPC blanc — Mathématiques — Durée : 2 h — Noté sur 20**

### Exercice 1 — Activités numériques (6 points)

1. Écris $A = \sqrt{75} + \sqrt{12}$ sous la forme $a\sqrt{3}$.
2. Développe $B = (1 + \sqrt{2})^2$.
3. Factorise puis simplifie $C = (x + 5)^2 - (x + 5)(x - 3)$.
4. Factorise $D = 5x^2 + 10x$ et $E = x^2 - 2x + 1$.
5. Résous dans $\mathbb{R}$ l'équation $x^2 - 5 = 0$.

### Exercice 2 — Activités géométriques (6 points)

Le plan est muni d'un repère orthonormé. On donne les points $A(1\,;\,2)$, $B(4\,;\,6)$ et $C(4\,;\,2)$.

1. Calcule les longueurs $AB$, $AC$ et $BC$.
2. Calcule les coordonnées du milieu $I$ de $[AB]$.
3. Démontre que le triangle $ABC$ est rectangle et précise en quel sommet.

### Problème (8 points)

**Partie A.** $ABC$ est un triangle rectangle en $A$ tel que $AB = 9$ cm et $AC = 12$ cm.
1. Calcule $BC$.
2. $M$ est le point de $[AB]$ tel que $AM = 3$ cm ; la parallèle à $(BC)$ passant par $M$ coupe $[AC]$ en $N$. Calcule $AN$ et $MN$.
3. Calcule l'aire du triangle $AMN$.

**Partie B.** La somme de deux nombres est $25$ et leur différence est $7$.
4. Traduis l'énoncé par un système de deux équations d'inconnues $x$ et $y$.
5. Résous ce système.`,
    solution: R`### Corrigé — Exercice 1

1. $\sqrt{75} = 5\sqrt{3}$ et $\sqrt{12} = 2\sqrt{3}$, donc $A = 7\sqrt{3}$.
2. $B = (1 + \sqrt{2})^2 = 1 + 2\sqrt{2} + 2 = 3 + 2\sqrt{2}$.
3. $C = (x+5)\big[(x+5) - (x-3)\big] = (x+5)(8) = 8x + 40$.
4. $D = 5x(x + 2)$ et $E = (x - 1)^2$.
5. $x^2 = 5 \iff x = \sqrt{5}$ ou $x = -\sqrt{5}$ ; $S = \{-\sqrt{5}\,;\,\sqrt{5}\}$.

### Corrigé — Exercice 2

1. $AB = \sqrt{(4-1)^2 + (6-2)^2} = \sqrt{9 + 16} = 5$ ; $AC = \sqrt{(4-1)^2 + (2-2)^2} = 3$ ; $BC = \sqrt{(4-4)^2 + (2-6)^2} = 4$.
2. $I\left(\dfrac{1+4}{2}\,;\,\dfrac{2+6}{2}\right) = I(2{,}5\,;\,4)$.
3. On compare : $AB^2 = 25$ et $AC^2 + BC^2 = 9 + 16 = 25$. D'après la réciproque de Pythagore, $ABC$ est **rectangle en $C$**.

### Corrigé — Problème

**Partie A.**
1. $BC^2 = 9^2 + 12^2 = 81 + 144 = 225$, donc $BC = 15$ cm.
2. $(MN) \parallel (BC)$ : $AN = \dfrac{AM \times AC}{AB} = \dfrac{3 \times 12}{9} = 4$ cm et $MN = \dfrac{AM \times BC}{AB} = \dfrac{3 \times 15}{9} = 5$ cm.
3. Le triangle $AMN$ est rectangle en $A$ (car $ABC$ l'est), donc son aire vaut $\dfrac{AM \times AN}{2} = \dfrac{3 \times 4}{2} = 6$ cm².

**Partie B.**
4. $\begin{cases} x + y = 25 \\ x - y = 7 \end{cases}$
5. En additionnant : $2x = 32$, donc $x = 16$. Puis $y = 25 - 16 = 9$. Les deux nombres sont $16$ et $9$.`,
  },
]
