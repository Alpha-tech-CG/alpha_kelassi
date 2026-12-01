<!-- chapter: Vecteurs : addition et multiplication par un réel -->
# Vecteurs : addition et multiplication par un réel

Un vecteur décrit un **déplacement** : il a une **direction**, un **sens** et une **longueur**. On apprend à les additionner et à les multiplier par un nombre.

## Qu'est-ce qu'un vecteur ?

> **📘 Définition**
>
> Le **vecteur** $\vec{AB}$ est défini par :
> - sa **direction** : celle de la droite $(AB)$ ;
> - son **sens** : de $A$ vers $B$ ;
> - sa **longueur** (ou **norme**) : la distance $AB$.

> **📘 Égalité de deux vecteurs**
>
> $\vec{AB} = \vec{CD}$ signifie que les deux vecteurs ont la **même direction, le même sens et la même longueur**. Dans ce cas, $ABDC$ est un **parallélogramme**.

## Somme de deux vecteurs

{{fig:vec-somme|Relation de Chasles et règle du parallélogramme}}

> **🏛️ Relation de Chasles**
>
> Pour trois points $A$, $B$, $C$ quelconques :
> $$\vec{AB} + \vec{BC} = \vec{AC}$$
> On « enchaîne » les déplacements : aller de $A$ à $B$ puis de $B$ à $C$, c'est aller de $A$ à $C$.

> **🧭 Règle du parallélogramme**
>
> Pour additionner deux vecteurs de **même origine** $\vec{AB}$ et $\vec{AD}$, on construit le parallélogramme $ABCD$ : alors $\vec{AB} + \vec{AD} = \vec{AC}$ (la diagonale).

> **✏ Exemple**
>
> $\vec{AB} + \vec{BC} = \vec{AC}$ par la relation de Chasles.
> De même, $\vec{AB} + \vec{AD} = \vec{AC}$ si $ABCD$ est un parallélogramme.

## Multiplication d'un vecteur par un réel

> **📘 Définition**
>
> Le vecteur $k\,\vec{u}$ (avec $k$ un réel) est le vecteur de **même direction** que $\vec{u}$, dont la longueur est $|k| \times \|\vec{u}\|$, et :
> - de **même sens** que $\vec{u}$ si $k > 0$ ;
> - de **sens contraire** si $k < 0$.

> **✏ Exemple**
>
> $2\,\vec{u}$ a la même direction et le même sens que $\vec{u}$, mais est **deux fois plus long**.
> $-\vec{u}$ a la même longueur que $\vec{u}$, mais le **sens contraire**.

## Vecteurs colinéaires

> **📘 Définition**
>
> Deux vecteurs $\vec{u}$ et $\vec{v}$ (non nuls) sont **colinéaires** s'ils ont la **même direction**. Cela revient à dire qu'il existe un réel $k$ tel que $\vec{v} = k\,\vec{u}$.

> **💡 Pour comprendre**
>
> - $\vec{AB}$ et $\vec{CD}$ colinéaires $\iff$ les droites $(AB)$ et $(CD)$ sont **parallèles**.
> - $\vec{AB}$ et $\vec{AC}$ colinéaires $\iff$ les points $A$, $B$, $C$ sont **alignés**.

## À retenir

> **🎯 L'essentiel**
>
> - Un vecteur : direction + sens + longueur.
> - Chasles : $\vec{AB} + \vec{BC} = \vec{AC}$.
> - $k\,\vec{u}$ : même direction, longueur $\times |k|$, sens inversé si $k < 0$.
> - Colinéaires $\iff$ $\vec{v} = k\,\vec{u}$ $\iff$ droites parallèles (ou points alignés).

## Exercices

#### Exercice 1

Simplifie les sommes de vecteurs suivantes à l'aide de la relation de Chasles :
1. $\vec{AB} + \vec{BC}$ ;
2. $\vec{EF} + \vec{FG} + \vec{GH}$ ;
3. $\vec{MN} + \vec{NM}$.

#### Solution

1. $\vec{AB} + \vec{BC} = \vec{AC}$.
2. $\vec{EF} + \vec{FG} + \vec{GH} = \vec{EH}$.
3. $\vec{MN} + \vec{NM} = \vec{MM} = \vec{0}$ (vecteur nul : on revient au point de départ).

#### Exercice 2

$ABCD$ est un parallélogramme. Recopie et complète :
1. $\vec{AB} = \vec{\ldots}$ ;
2. $\vec{AB} + \vec{AD} = \vec{\ldots}$.

#### Solution

1. Dans le parallélogramme $ABCD$, $\vec{AB} = \vec{DC}$ (côtés opposés, même direction, même sens, même longueur).
2. D'après la règle du parallélogramme, $\vec{AB} + \vec{AD} = \vec{AC}$ (la diagonale issue de $A$).

#### Exercice 3

On sait que $\vec{AB} = 3\,\vec{CD}$. Que peut-on dire des droites $(AB)$ et $(CD)$ ? Compare les longueurs $AB$ et $CD$.

#### Solution

Puisque $\vec{AB} = 3\,\vec{CD}$, les vecteurs sont colinéaires, donc les droites $(AB)$ et $(CD)$ sont **parallèles**. De plus $AB = 3 \times CD$ : le segment $[AB]$ est trois fois plus long que $[CD]$.
