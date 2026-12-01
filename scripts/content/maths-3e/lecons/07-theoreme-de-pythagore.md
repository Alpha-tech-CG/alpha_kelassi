<!-- chapter: Théorème de Pythagore -->
# Théorème de Pythagore

Le théorème de Pythagore relie les longueurs des trois côtés d'un **triangle rectangle**. Il permet de **calculer une longueur** quand on connaît les deux autres, et sa réciproque permet de **prouver qu'un triangle est rectangle**.

## Relations métriques dans le triangle rectangle

On considère un triangle $ABC$ **rectangle en $A$**. On appelle $H$ le pied de la hauteur issue de $A$, c'est-à-dire le projeté orthogonal de $A$ sur l'hypoténuse $[BC]$.

{{fig:py-hauteur|Triangle ABC rectangle en A et sa hauteur [AH]}}

> **🏛️ Théorème — Les quatre relations métriques**
>
> Si $ABC$ est rectangle en $A$ et si $H$ est le pied de la hauteur issue de $A$, alors :
> $$AB^2 = BH \times BC \qquad AC^2 = CH \times BC$$
> $$AB \times AC = AH \times BC \qquad AH^2 = HB \times HC$$

Ces égalités viennent du **rapport de projection** : chaque côté de l'angle droit est « moyen » entre sa projection et l'hypoténuse.

> **✏ Exemple**
>
> $ABC$ est rectangle en $A$, avec $BC = 10$ cm et $BH = 3{,}6$ cm.
> La première relation donne $AB^2 = BH \times BC = 3{,}6 \times 10 = 36$, donc $AB = \sqrt{36} = 6$ cm.

## Le théorème de Pythagore

{{fig:py-triangle|Dans un triangle rectangle, a désigne l'hypoténuse}}

> **🏛️ Théorème de Pythagore**
>
> Si un triangle $ABC$ est **rectangle en $A$**, alors :
> $$BC^2 = AB^2 + AC^2$$
> *Dans un triangle rectangle, le carré de l'hypoténuse est égal à la somme des carrés des deux autres côtés.*

Ce théorème sert à **calculer une longueur manquante** dans un triangle rectangle.

> **✏ Exemple — calculer l'hypoténuse**
>
> $ABC$ est rectangle en $A$ avec $AB = 9$ cm et $AC = 12$ cm.
> $$BC^2 = AB^2 + AC^2 = 9^2 + 12^2 = 81 + 144 = 225$$
> Donc $BC = \sqrt{225} = 15$ cm.

> **✏ Exemple — calculer un côté de l'angle droit**
>
> $MNP$ est rectangle en $M$ avec $NP = 13$ cm (hypoténuse) et $MN = 5$ cm.
> $$NP^2 = MN^2 + MP^2 \;\Longrightarrow\; MP^2 = NP^2 - MN^2 = 169 - 25 = 144$$
> Donc $MP = \sqrt{144} = 12$ cm.

## La réciproque du théorème de Pythagore

La réciproque permet de **démontrer qu'un triangle est rectangle** à partir des longueurs de ses côtés.

> **🏛️ Réciproque du théorème de Pythagore**
>
> Dans un triangle $ABC$ où $[BC]$ est le plus grand côté, si
> $$BC^2 = AB^2 + AC^2$$
> alors le triangle $ABC$ est **rectangle en $A$**.
> Si $BC^2 \ne AB^2 + AC^2$, alors le triangle **n'est pas** rectangle.

> **🧭 Méthode**
>
> Pour savoir si un triangle est rectangle : on repère le **plus grand côté**, on calcule **séparément** le carré de ce côté d'une part, et la somme des carrés des deux autres d'autre part, puis on **compare**.

> **✏ Exemple**
>
> Un triangle a pour côtés $6$ cm, $8$ cm et $10$ cm. Le plus grand côté mesure $10$ cm.
> $$10^2 = 100 \qquad 6^2 + 8^2 = 36 + 64 = 100$$
> Les deux résultats sont égaux : le triangle est **rectangle** (l'angle droit est entre les côtés de $6$ cm et $8$ cm).

## Des longueurs à connaître

### La diagonale d'un carré

{{fig:py-carre|Diagonale AC d'un carré ABCD de côté a}}

Dans le carré $ABCD$ de côté $a$, le triangle $ABC$ est rectangle en $B$. Pythagore donne :
$$d^2 = a^2 + a^2 = 2a^2 \;\Longrightarrow\; d = a\sqrt{2}$$

> **📐 À connaître**
>
> La diagonale d'un carré de côté $a$ mesure $d = a\sqrt{2}$.

### La hauteur d'un triangle équilatéral

{{fig:py-equilateral|Hauteur [AH] d'un triangle équilatéral de côté a}}

Dans un triangle équilatéral de côté $a$, la hauteur $[AH]$ partage la base en deux segments de longueur $\dfrac{a}{2}$. Le triangle $AHC$ est rectangle en $H$ :
$$a^2 = h^2 + \left(\dfrac{a}{2}\right)^2 \;\Longrightarrow\; h^2 = a^2 - \dfrac{a^2}{4} = \dfrac{3a^2}{4} \;\Longrightarrow\; h = \dfrac{a\sqrt{3}}{2}$$

> **📐 À connaître**
>
> La hauteur d'un triangle équilatéral de côté $a$ mesure $h = \dfrac{a\sqrt{3}}{2}$.

### La distance d'un point à une droite

{{fig:py-distance|Le point H est le projeté orthogonal de M sur (D)}}

> **📘 Définition**
>
> La **distance d'un point $M$ à une droite $(D)$** est la distance $MH$, où $H$ est le **projeté orthogonal** de $M$ sur $(D)$. C'est la **plus courte** distance de $M$ à un point de la droite.

## À retenir

> **🎯 L'essentiel**
>
> - Triangle rectangle en $A$ : $BC^2 = AB^2 + AC^2$ (l'hypoténuse $[BC]$ est le plus grand côté).
> - Pour **calculer** une longueur : on utilise le théorème de Pythagore.
> - Pour **prouver** qu'un triangle est rectangle : on utilise la **réciproque** (comparer $BC^2$ et $AB^2 + AC^2$).
> - Diagonale d'un carré : $a\sqrt{2}$ ; hauteur d'un équilatéral : $\dfrac{a\sqrt{3}}{2}$.

## Exercices

#### Exercice 1

$ABC$ est un triangle rectangle en $A$. Calcule la longueur $BC$ dans chaque cas :
1. $AB = 9$ cm et $AC = 12$ cm ;
2. $AB = 15$ cm et $AC = 8$ cm.

#### Solution

1. $BC^2 = 9^2 + 12^2 = 81 + 144 = 225$, donc $BC = \sqrt{225} = 15$ cm.
2. $BC^2 = 15^2 + 8^2 = 225 + 64 = 289$, donc $BC = \sqrt{289} = 17$ cm.

#### Exercice 2

$MNP$ est un triangle rectangle en $N$. L'hypoténuse mesure $MP = 25$ cm et un côté mesure $MN = 7$ cm. Calcule $NP$.

#### Solution

$[MP]$ est l'hypoténuse, donc $MP^2 = MN^2 + NP^2$.
$$NP^2 = MP^2 - MN^2 = 25^2 - 7^2 = 625 - 49 = 576$$
Donc $NP = \sqrt{576} = 24$ cm.

#### Exercice 3

Un triangle $RST$ a pour côtés $RS = 9$ cm, $ST = 40$ cm et $RT = 41$ cm. Ce triangle est-il rectangle ? Si oui, en quel sommet ?

#### Solution

Le plus grand côté est $[RT]$ ($41$ cm). On compare :
$$RT^2 = 41^2 = 1681 \qquad RS^2 + ST^2 = 9^2 + 40^2 = 81 + 1600 = 1681$$
Les deux résultats sont égaux : d'après la réciproque de Pythagore, le triangle est **rectangle en $S$** (le sommet opposé au plus grand côté).

#### Exercice 4

$ABCD$ est un carré de côté $5$ cm.
1. Calcule la longueur de sa diagonale $[AC]$ (valeur exacte, puis arrondie au mm).
2. Un triangle équilatéral a un côté de $6$ cm. Calcule sa hauteur (valeur exacte).

#### Solution

1. $AC = a\sqrt{2} = 5\sqrt{2}$ cm. Comme $\sqrt{2} \approx 1{,}414$, on a $AC \approx 7{,}07$ cm, soit environ $7{,}1$ cm.
2. $h = \dfrac{a\sqrt{3}}{2} = \dfrac{6\sqrt{3}}{2} = 3\sqrt{3}$ cm $\approx 5{,}20$ cm.

#### Exercice 5

$ABCD$ est un rectangle tel que $AB = 6$ cm et $BC = 4$ cm. $M$ est le point de $[AB]$ tel que $AM = 2$ cm et $N$ le point de $[BC]$ tel que $BN = 2$ cm. Montre que les droites $(DM)$ et $(MN)$ sont perpendiculaires.

#### Solution

On calcule les carrés des trois côtés du triangle $DMN$ en appliquant Pythagore dans les triangles rectangles du rectangle (avec $A$, $B$, $C$ les angles droits).
- Dans $ADM$ rectangle en $A$ : $DM^2 = AD^2 + AM^2 = 4^2 + 2^2 = 20$.
- Dans $MBN$ rectangle en $B$ : $MB = AB - AM = 4$ cm, donc $MN^2 = MB^2 + BN^2 = 4^2 + 2^2 = 20$.
- Dans $DCN$ rectangle en $C$ : $DC = AB = 6$ cm et $CN = BC - BN = 2$ cm, donc $DN^2 = DC^2 + CN^2 = 6^2 + 2^2 = 40$.

Dans le triangle $DMN$, le plus grand côté est $[DN]$. On compare :
$$DN^2 = 40 \qquad DM^2 + MN^2 = 20 + 20 = 40$$
Les deux résultats sont égaux : d'après la réciproque du théorème de Pythagore, le triangle $DMN$ est rectangle en $M$. Donc $(DM) \perp (MN)$.
