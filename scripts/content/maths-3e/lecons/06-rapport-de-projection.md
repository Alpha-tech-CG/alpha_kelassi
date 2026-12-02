<!-- chapter: Rapport de projection -->
# Rapport de projection

La **projection** transforme les points d'une droite en points d'une autre droite, en suivant une direction donnée. Le **rapport de projection** est un nombre qui mesure cette transformation ; il prépare le théorème de Thalès et les relations métriques.

## La projection

{{fig:proj-base|Projection de la droite (AB) sur (A'B') selon la direction (d)}}

> **📘 Définition**
>
> Soit deux droites sécantes ou parallèles, et une **direction** fixée (une droite $(d)$). Le **projeté** d'un point $M$ est le point $M'$ obtenu en traçant, par $M$, la parallèle à $(d)$ : elle coupe la droite d'arrivée en $M'$.
>
> Quand la direction $(d)$ est **perpendiculaire** à la droite d'arrivée, on parle de **projection orthogonale**.

## Le rapport de projection

On considère une projection qui envoie les points $A$, $B$ d'une droite sur les points $A'$, $B'$ d'une autre droite.

> **📘 Définition**
>
> Le **rapport de projection** $k$ est le nombre tel que, pour tout couple de points $A$, $B$ et leurs projetés $A'$, $B'$ :
> $$k = \dfrac{A'B'}{AB}$$
> Ce rapport est **le même** pour tous les points : la projection **multiplie** toutes les longueurs par $k$.

> **🏛️ Propriété**
>
> Le rapport de projection de la droite $(D)$ sur la droite $(D')$ est l'inverse du rapport de projection de $(D')$ sur $(D)$, lorsque les directions se correspondent. En particulier, dans une configuration de Thalès, ces rapports conduisent à l'égalité $\dfrac{AE}{AB} = \dfrac{AF}{AC}$.

> **✏ Exemple**
>
> Une projection envoie $[AB]$ de longueur $8$ cm sur $[A'B']$ de longueur $6$ cm.
> Le rapport de projection vaut $k = \dfrac{A'B'}{AB} = \dfrac{6}{8} = \dfrac{3}{4}$.
> Un segment $[CD]$ de $12$ cm aura pour projeté un segment de $k \times 12 = \dfrac{3}{4} \times 12 = 9$ cm.

## Projection orthogonale et relations métriques

Dans un triangle $ABC$ rectangle en $A$, de hauteur $[AH]$, la projection orthogonale permet d'obtenir les relations métriques (voir le chapitre *Théorème de Pythagore*) :
$$AB^2 = BH \times BC \qquad AC^2 = CH \times BC$$

> **💡 Pour comprendre**
>
> Le côté $[AB]$ se projette orthogonalement sur $[BH]$ : le rapport $\dfrac{BH}{AB}$ est égal à $\dfrac{AB}{BC}$, ce qui donne $AB^2 = BH \times BC$.

## À retenir

> **🎯 L'essentiel**
>
> - Projeter un point $M$ : tracer par $M$ la parallèle à la direction choisie.
> - Le **rapport de projection** $k = \dfrac{A'B'}{AB}$ est le même pour tous les segments.
> - La projection **orthogonale** est à la base des relations métriques du triangle rectangle.

## Exercices

#### Exercice 1

Une projection envoie un segment $[AB]$ de $10$ cm sur un segment $[A'B']$ de $4$ cm.
1. Calcule le rapport de projection $k$.
2. Quelle est la longueur du projeté d'un segment $[MN]$ de $15$ cm ?

#### Solution

1. $k = \dfrac{A'B'}{AB} = \dfrac{4}{10} = \dfrac{2}{5} = 0{,}4$.
2. Longueur du projeté : $k \times MN = 0{,}4 \times 15 = 6$ cm.

#### Exercice 2

Dans une projection, le segment $[CD]$ de $6$ cm a pour projeté $[C'D']$ de $9$ cm. Un autre segment a pour projeté une longueur de $15$ cm. Quelle est sa longueur réelle ?

#### Solution

Le rapport vaut $k = \dfrac{9}{6} = \dfrac{3}{2}$. Si un segment de longueur $\ell$ a pour projeté $15$ cm, alors $\dfrac{3}{2}\,\ell = 15$, donc $\ell = 15 \times \dfrac{2}{3} = 10$ cm.

#### Exercice 3

$ABC$ est un triangle rectangle en $A$, de hauteur $[AH]$. On donne $BC = 12{,}5$ cm et $AB = 7{,}5$ cm. En utilisant la relation métrique $AB^2 = BH \times BC$, calcule $BH$.

#### Solution

$$AB^2 = BH \times BC \;\Longrightarrow\; BH = \dfrac{AB^2}{BC} = \dfrac{7{,}5^2}{12{,}5} = \dfrac{56{,}25}{12{,}5} = 4{,}5 \text{ cm}$$
