<!-- chapter: Transformations du plan -->
# Transformations du plan

Une transformation fait correspondre, à chaque point du plan, un autre point (son **image**). Les transformations étudiées en 3ᵉ sont des **isométries** : elles **conservent les longueurs**.

## La translation

{{fig:tr-translation|Image du triangle ABC par la translation de vecteur u}}

> **📘 Définition**
>
> La **translation de vecteur $\vec{u}$** associe à tout point $M$ le point $M'$ tel que $\vec{MM'} = \vec{u}$.
> Tous les points « glissent » de la même façon : même direction, même sens, même longueur.

> **✏ Exemple**
>
> Par la translation de vecteur $\vec{u}$, l'image du triangle $ABC$ est un triangle $A'B'C'$ **superposable** à $ABC$ : il a les mêmes longueurs et les mêmes angles, simplement déplacé.

## La symétrie centrale

> **📘 Définition**
>
> La **symétrie de centre $O$** associe à tout point $M$ le point $M'$ tel que $O$ soit le **milieu** de $[MM']$.

> **💡 Pour comprendre**
>
> Une symétrie centrale est un « demi-tour » autour du point $O$ : c'est la rotation de centre $O$ et d'angle $180^\circ$.

## La symétrie axiale

> **📘 Définition**
>
> La **symétrie d'axe $(D)$** associe à tout point $M$ le point $M'$ tel que $(D)$ soit la **médiatrice** de $[MM']$ (si $M$ n'est pas sur $(D)$). Si $M$ est sur $(D)$, alors $M' = M$.

## La rotation

> **📘 Définition**
>
> La **rotation de centre $O$ et d'angle $\alpha$** associe à tout point $M$ (différent de $O$) le point $M'$ tel que $OM' = OM$ et $\widehat{MOM'} = \alpha$ (dans un sens précisé).

## Propriétés communes

> **🏛️ Propriété — ce que conservent les isométries**
>
> La translation, les symétries et la rotation **conservent** :
> - les **longueurs** (donc les périmètres et les aires) ;
> - les **angles** ;
> - l'**alignement**, le **parallélisme** et les **milieux**.
>
> L'image d'une figure est donc une figure **superposable** à la figure de départ.

## À retenir

> **🎯 L'essentiel**
>
> - **Translation** : $\vec{MM'} = \vec{u}$ (glissement).
> - **Symétrie centrale** : $O$ milieu de $[MM']$ (demi-tour).
> - **Symétrie axiale** : $(D)$ médiatrice de $[MM']$.
> - **Rotation** : $OM' = OM$ et $\widehat{MOM'} = \alpha$.
> - Toutes **conservent les longueurs et les angles**.

## Exercices

#### Exercice 1

Associe chaque transformation à sa définition :
1. Translation ; 2. Symétrie centrale de centre $O$ ; 3. Symétrie d'axe $(D)$ ; 4. Rotation.

**a.** $(D)$ est la médiatrice de $[MM']$. · **b.** $\vec{MM'} = \vec{u}$. · **c.** $OM' = OM$ et $\widehat{MOM'} = \alpha$. · **d.** $O$ est le milieu de $[MM']$.

#### Solution

1 → b (translation : $\vec{MM'} = \vec{u}$) ;
2 → d (symétrie centrale : $O$ milieu de $[MM']$) ;
3 → a (symétrie axiale : $(D)$ médiatrice de $[MM']$) ;
4 → c (rotation : $OM' = OM$ et $\widehat{MOM'} = \alpha$).

#### Exercice 2

Un triangle $ABC$ a un périmètre de $18$ cm et une aire de $12$ cm². On lui applique la translation de vecteur $\vec{u}$ : on obtient le triangle $A'B'C'$. Donne le périmètre et l'aire de $A'B'C'$. Justifie.

#### Solution

La translation est une isométrie : elle conserve les longueurs et les aires. Donc $A'B'C'$ a le **même périmètre** ($18$ cm) et la **même aire** ($12$ cm²) que $ABC$.

#### Exercice 3

$M'$ est l'image de $M(3\,;\,-2)$ par la symétrie de centre $O$ (origine du repère). Donne les coordonnées de $M'$.

#### Solution

$O$ est le milieu de $[MM']$, donc $\dfrac{x_M + x_{M'}}{2} = 0$ et $\dfrac{y_M + y_{M'}}{2} = 0$.
On obtient $x_{M'} = -3$ et $y_{M'} = 2$, donc $M'(-3\,;\,2)$ : la symétrie centrale de centre $O$ change les deux coordonnées en leurs opposées.
