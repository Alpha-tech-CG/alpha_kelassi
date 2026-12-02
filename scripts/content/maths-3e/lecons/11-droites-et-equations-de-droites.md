<!-- chapter: Droites et équations de droites -->
# Droites et équations de droites

Dans un repère, toute droite possède une **équation**. Savoir lire et déterminer cette équation permet de tracer une droite, de vérifier qu'un point lui appartient et de reconnaître des droites parallèles.

## L'équation réduite d'une droite

{{fig:dr-droite|Droite d'équation y = ax + b}}

> **📘 Définition**
>
> Toute droite **non verticale** a une équation de la forme :
> $$y = ax + b$$
> - $a$ est le **coefficient directeur** (la « pente ») ;
> - $b$ est l'**ordonnée à l'origine** (l'ordonnée du point où la droite coupe l'axe des ordonnées).
>
> Une droite **verticale** a une équation de la forme $x = c$.

> **💡 Pour comprendre**
>
> Le coefficient directeur $a$ indique de combien monte (ou descend) la droite quand $x$ augmente de $1$. Si $a > 0$ la droite monte, si $a < 0$ elle descend, si $a = 0$ elle est horizontale.

## Appartenance d'un point à une droite

> **🧭 Méthode**
>
> Un point $M(x_M\,;\,y_M)$ appartient à la droite d'équation $y = ax + b$ si, en remplaçant $x$ par $x_M$, on retrouve $y_M$.

> **✏ Exemple**
>
> Le point $A(2\,;\,5)$ appartient-il à la droite $y = 2x + 1$ ?
> On calcule $2 \times 2 + 1 = 5$. On retrouve bien $5$ : donc **oui**, $A$ appartient à la droite.

## Déterminer l'équation d'une droite

> **🧭 Méthode — droite passant par deux points**
>
> Pour trouver l'équation de la droite passant par $A(x_A\,;\,y_A)$ et $B(x_B\,;\,y_B)$ :
> 1. calculer le coefficient directeur $a = \dfrac{y_B - y_A}{x_B - x_A}$ ;
> 2. trouver $b$ en remplaçant $x$ et $y$ par les coordonnées de $A$ (ou de $B$).

> **✏ Exemple**
>
> Droite passant par $A(1\,;\,3)$ et $B(3\,;\,7)$.
> $$a = \dfrac{7 - 3}{3 - 1} = \dfrac{4}{2} = 2$$
> On remplace dans $y = 2x + b$ avec $A$ : $3 = 2 \times 1 + b$, donc $b = 1$.
> L'équation est $y = 2x + 1$.

## Droites parallèles

> **🏛️ Propriété**
>
> Deux droites non verticales sont **parallèles** si et seulement si elles ont le **même coefficient directeur**.
> $$(D)\!: y = ax + b \quad\text{et}\quad (D')\!: y = a'x + b' \text{ sont parallèles} \iff a = a'$$

> **✏ Exemple**
>
> Les droites $y = 3x - 2$ et $y = 3x + 5$ ont le même coefficient directeur $a = 3$ : elles sont **parallèles**.

## À retenir

> **🎯 L'essentiel**
>
> - Équation réduite : $y = ax + b$ ($a$ = pente, $b$ = ordonnée à l'origine).
> - Coefficient directeur entre deux points : $a = \dfrac{y_B - y_A}{x_B - x_A}$.
> - Parallèles $\iff$ même coefficient directeur.
> - Droite verticale : $x = c$.

## Exercices

#### Exercice 1

On considère la droite $(D)$ d'équation $y = -2x + 3$.
1. Donne son coefficient directeur et son ordonnée à l'origine.
2. Le point $A(1\,;\,1)$ appartient-il à $(D)$ ? Et $B(-1\,;\,4)$ ?

#### Solution

1. Coefficient directeur $a = -2$ ; ordonnée à l'origine $b = 3$.
2. Pour $A$ : $-2 \times 1 + 3 = 1$, on retrouve $1$ : $A \in (D)$.
   Pour $B$ : $-2 \times (-1) + 3 = 2 + 3 = 5 \ne 4$ : $B \notin (D)$.

#### Exercice 2

Détermine l'équation réduite de la droite passant par $A(2\,;\,1)$ et $B(4\,;\,7)$.

#### Solution

$$a = \dfrac{7 - 1}{4 - 2} = \dfrac{6}{2} = 3$$
Avec $A$ : $1 = 3 \times 2 + b$, donc $b = 1 - 6 = -5$.
L'équation est $y = 3x - 5$.

#### Exercice 3

Les droites $(D)\!: y = \dfrac{1}{2}x + 4$ et $(D')\!: y = \dfrac{1}{2}x - 3$ sont-elles parallèles ? Justifie.

#### Solution

Les deux droites ont le même coefficient directeur $a = \dfrac{1}{2}$. D'après la propriété, elles sont **parallèles**.

#### Exercice 4

Détermine l'équation de la droite passant par $A(-1\,;\,2)$ et parallèle à la droite $y = -3x + 1$.

#### Solution

Une parallèle à $y = -3x + 1$ a le même coefficient directeur $a = -3$, donc son équation est $y = -3x + b$. On remplace avec $A(-1\,;\,2)$ : $2 = -3 \times (-1) + b = 3 + b$, donc $b = -1$. L'équation est $y = -3x - 1$.
