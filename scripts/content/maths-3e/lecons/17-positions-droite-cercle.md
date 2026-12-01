<!-- chapter: Positions relatives d'une droite et d'un cercle -->
# Positions relatives d'une droite et d'un cercle

Une droite et un cercle peuvent se couper en deux points, se toucher en un seul point, ou ne pas se rencontrer. Tout dépend de la **distance** du centre à la droite comparée au **rayon**.

## Les trois positions

{{fig:pos-cercle|Droite extérieure (d>r), tangente (d=r) et sécante (d<r)}}

On note $r$ le rayon du cercle de centre $O$, et $d$ la distance du centre $O$ à la droite $(D)$ (c'est-à-dire la longueur $OH$, où $H$ est le projeté orthogonal de $O$ sur $(D)$).

> **🏛️ Propriété — position d'une droite et d'un cercle**
>
> - Si $d > r$ : la droite est **extérieure** au cercle, il n'y a **aucun** point commun.
> - Si $d = r$ : la droite est **tangente** au cercle, il y a **un seul** point commun.
> - Si $d < r$ : la droite est **sécante** au cercle, il y a **deux** points communs.

## La tangente à un cercle

> **🏛️ Propriété**
>
> La **tangente** en un point $A$ d'un cercle de centre $O$ est la droite **perpendiculaire** au rayon $[OA]$ en $A$.
> $$(T) \text{ tangente en } A \iff (T) \perp (OA)$$

> **✏ Exemple**
>
> Un cercle a pour rayon $r = 5$ cm. Une droite est à la distance $d = 3$ cm du centre.
> Comme $d < r$ ($3 < 5$), la droite est **sécante** : elle coupe le cercle en deux points.

## Longueur d'une corde

Quand la droite est sécante, elle détermine une **corde** $[AB]$. Le rayon, la demi-corde et la distance $d$ forment un triangle rectangle :
$$\left(\dfrac{AB}{2}\right)^2 + d^2 = r^2$$

> **✏ Exemple**
>
> Cercle de rayon $r = 5$ cm, droite à la distance $d = 3$ cm. La demi-corde vérifie :
> $$\left(\dfrac{AB}{2}\right)^2 = r^2 - d^2 = 25 - 9 = 16 \;\Longrightarrow\; \dfrac{AB}{2} = 4 \;\Longrightarrow\; AB = 8 \text{ cm}$$

## À retenir

> **🎯 L'essentiel**
>
> - On compare $d$ (distance centre–droite) et $r$ (rayon) : $d > r$ extérieure, $d = r$ tangente, $d < r$ sécante.
> - La tangente en $A$ est **perpendiculaire** au rayon $[OA]$.
> - Corde d'une sécante : $\left(\dfrac{AB}{2}\right)^2 + d^2 = r^2$.

## Exercices

#### Exercice 1

Un cercle a pour rayon $r = 4$ cm. Précise la position de la droite dans chaque cas :
1. $d = 6$ cm ; 2. $d = 4$ cm ; 3. $d = 2{,}5$ cm.

#### Solution

1. $d = 6 > 4 = r$ : droite **extérieure**, aucun point commun.
2. $d = 4 = r$ : droite **tangente**, un seul point commun.
3. $d = 2{,}5 < 4 = r$ : droite **sécante**, deux points communs.

#### Exercice 2

Un cercle a pour rayon $r = 13$ cm. Une droite sécante est à la distance $d = 5$ cm du centre. Calcule la longueur de la corde $[AB]$ qu'elle détermine.

#### Solution

$$\left(\dfrac{AB}{2}\right)^2 = r^2 - d^2 = 13^2 - 5^2 = 169 - 25 = 144$$
$$\dfrac{AB}{2} = \sqrt{144} = 12 \;\Longrightarrow\; AB = 24 \text{ cm}$$

#### Exercice 3

$(T)$ est la tangente en $A$ à un cercle de centre $O$ et de rayon $5$ cm. Un point $M$ de $(T)$ vérifie $AM = 12$ cm. Calcule $OM$.

#### Solution

La tangente est perpendiculaire au rayon, donc le triangle $OAM$ est rectangle en $A$. D'après Pythagore :
$$OM^2 = OA^2 + AM^2 = 5^2 + 12^2 = 25 + 144 = 169 \;\Longrightarrow\; OM = 13 \text{ cm}$$
