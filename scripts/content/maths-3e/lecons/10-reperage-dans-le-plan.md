<!-- chapter: Repérage dans le plan -->
# Repérage dans le plan

Repérer un point, c'est lui associer un couple de nombres : ses **coordonnées**. Grâce à un repère, on calcule des **distances** et des **milieux** par le calcul, sans mesurer.

## Le repère du plan

{{fig:rep-repere|Le point M a pour coordonnées (3 ; 2)}}

> **📘 Définition**
>
> Un **repère** du plan est formé d'un point $O$ (l'**origine**) et de deux axes gradués : l'axe des **abscisses** (horizontal) et l'axe des **ordonnées** (vertical).
> Tout point $M$ a un couple de **coordonnées** $M(x\,;\,y)$ : $x$ est son **abscisse**, $y$ son **ordonnée**.

> **📘 Repère orthonormé**
>
> Un repère est **orthonormé** lorsque ses deux axes sont **perpendiculaires** et ont la **même unité** de longueur. C'est dans ce repère que l'on peut calculer des distances.

## Distance entre deux points

> **📐 Formule — distance de deux points**
>
> Dans un repère orthonormé, la distance entre $A(x_A\,;\,y_A)$ et $B(x_B\,;\,y_B)$ est :
> $$AB = \sqrt{(x_B - x_A)^2 + (y_B - y_A)^2}$$

> **💡 Pour comprendre**
>
> Cette formule est le théorème de Pythagore appliqué au triangle rectangle dont $[AB]$ est l'hypoténuse : les côtés de l'angle droit mesurent $|x_B - x_A|$ et $|y_B - y_A|$.

> **✏ Exemple**
>
> Avec $A(1\,;\,2)$ et $B(4\,;\,6)$ :
> $$AB = \sqrt{(4-1)^2 + (6-2)^2} = \sqrt{3^2 + 4^2} = \sqrt{9 + 16} = \sqrt{25} = 5$$

## Coordonnées du milieu d'un segment

> **📐 Formule — milieu d'un segment**
>
> Le milieu $I$ du segment $[AB]$ a pour coordonnées :
> $$x_I = \dfrac{x_A + x_B}{2} \qquad y_I = \dfrac{y_A + y_B}{2}$$

> **✏ Exemple**
>
> Avec $A(-2\,;\,3)$ et $B(4\,;\,7)$, le milieu $I$ a pour coordonnées :
> $$x_I = \dfrac{-2 + 4}{2} = 1 \qquad y_I = \dfrac{3 + 7}{2} = 5$$
> Donc $I(1\,;\,5)$.

## À retenir

> **🎯 L'essentiel**
>
> - Coordonnées d'un point : $M(x\,;\,y)$, abscisse puis ordonnée.
> - Distance : $AB = \sqrt{(x_B - x_A)^2 + (y_B - y_A)^2}$ (repère orthonormé).
> - Milieu : $I\left(\dfrac{x_A + x_B}{2}\,;\,\dfrac{y_A + y_B}{2}\right)$.

## Exercices

#### Exercice 1

Dans un repère orthonormé, on donne $A(2\,;\,1)$ et $B(5\,;\,5)$. Calcule la distance $AB$.

#### Solution

$$AB = \sqrt{(5-2)^2 + (5-1)^2} = \sqrt{3^2 + 4^2} = \sqrt{9 + 16} = \sqrt{25} = 5$$

#### Exercice 2

On donne $A(-1\,;\,2)$ et $B(3\,;\,-4)$. Calcule les coordonnées du milieu $I$ de $[AB]$.

#### Solution

$$x_I = \dfrac{-1 + 3}{2} = 1 \qquad y_I = \dfrac{2 + (-4)}{2} = -1$$
Donc $I(1\,;\,-1)$.

#### Exercice 3

On donne $A(1\,;\,2)$, $B(4\,;\,2)$ et $C(4\,;\,6)$.
1. Calcule $AB$, $BC$ et $AC$.
2. Quelle est la nature du triangle $ABC$ ?

#### Solution

1. $AB = \sqrt{(4-1)^2 + 0^2} = 3$ ; $BC = \sqrt{0^2 + (6-2)^2} = 4$ ; $AC = \sqrt{3^2 + 4^2} = 5$.
2. On teste la réciproque de Pythagore : $AC^2 = 25$ et $AB^2 + BC^2 = 9 + 16 = 25$. Les deux sont égaux, donc $ABC$ est **rectangle en $B$**.

#### Exercice 4

On donne $A(-3\,;\,1)$ et $C(5\,;\,7)$. $I$ est le milieu de $[AC]$. Calcule les coordonnées de $I$, puis la distance $AI$.

#### Solution

$x_I = \dfrac{-3 + 5}{2} = 1$ et $y_I = \dfrac{1 + 7}{2} = 4$, donc $I(1\,;\,4)$.
$$AI = \sqrt{(1-(-3))^2 + (4-1)^2} = \sqrt{4^2 + 3^2} = \sqrt{25} = 5$$
