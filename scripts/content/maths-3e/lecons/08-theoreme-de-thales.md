<!-- chapter: Théorème de Thalès -->
# Théorème de Thalès

Le théorème de Thalès relie les longueurs quand deux droites **parallèles** coupent deux droites **sécantes**. Il sert à **calculer des longueurs**, et sa réciproque sert à **prouver que deux droites sont parallèles**.

## La configuration de Thalès

> **📘 Définition**
>
> Deux triangles forment une **configuration de Thalès** lorsqu'ils ont un **sommet commun** et des **bases parallèles**. C'est le cas quand deux droites sécantes sont coupées par deux droites parallèles.

{{fig:th-triangle|M est sur (AB), N sur (AC) et (MN) // (BC)}}

Sur la figure, $M$ est un point de $(AB)$, $N$ un point de $(AC)$ et $(MN)$ est **parallèle** à $(BC)$. Les triangles $AMN$ et $ABC$ forment une configuration de Thalès.

## Le théorème de Thalès

> **🏛️ Théorème de Thalès**
>
> Si $(MN)$ est parallèle à $(BC)$ (avec $M$ sur $(AB)$ et $N$ sur $(AC)$), alors :
> $$\dfrac{AM}{AB} = \dfrac{AN}{AC} = \dfrac{MN}{BC}$$

Ces trois rapports égaux sont le **rapport de réduction** (ou d'agrandissement) entre les deux triangles.

> **🧭 Méthode — calculer une longueur**
>
> On écrit la **chaîne d'égalités** $\dfrac{AM}{AB} = \dfrac{AN}{AC} = \dfrac{MN}{BC}$, on repère les **trois** longueurs connues, puis on utilise un **produit en croix**.

> **✏ Exemple**
>
> $ABC$ est un triangle avec $AB = 12$ cm, $AC = 16$ cm, $BC = 20$ cm. $M$ est sur $[AB]$ avec $AM = 3$ cm, et $(MN) \parallel (BC)$ avec $N$ sur $[AC]$.
> $$\dfrac{AM}{AB} = \dfrac{AN}{AC} \;\Longrightarrow\; AN = \dfrac{AM \times AC}{AB} = \dfrac{3 \times 16}{12} = 4 \text{ cm}$$
> $$\dfrac{AM}{AB} = \dfrac{MN}{BC} \;\Longrightarrow\; MN = \dfrac{AM \times BC}{AB} = \dfrac{3 \times 20}{12} = 5 \text{ cm}$$

## La configuration « papillon »

Le théorème s'applique aussi quand les deux parallèles sont de part et d'autre du point d'intersection des sécantes.

{{fig:th-papillon|Les droites (AB) et (CD) sont parallèles : triangles OAB et OCD}}

Si $(AB) \parallel (CD)$ et que les droites $(AC)$ et $(BD)$ se coupent en $O$, alors :
$$\dfrac{OA}{OC} = \dfrac{OB}{OD} = \dfrac{AB}{CD}$$

## La réciproque du théorème de Thalès

> **🏛️ Réciproque du théorème de Thalès**
>
> Si les points $A$, $M$, $B$ sont alignés et $A$, $N$, $C$ sont alignés **dans le même ordre**, et si
> $$\dfrac{AM}{AB} = \dfrac{AN}{AC}$$
> alors les droites $(MN)$ et $(BC)$ sont **parallèles**.

> **⚠ Attention**
>
> Il faut vérifier que les points sont **dans le même ordre** sur les deux droites. L'égalité des rapports seule ne suffit pas : si l'ordre est inversé, les droites ne sont pas parallèles.

> **✏ Exemple**
>
> $AM = 5$, $AB = 15$, $AN = 7$, $AC = 21$, les points étant dans le même ordre.
> $$\dfrac{AM}{AB} = \dfrac{5}{15} = \dfrac{1}{3} \qquad \dfrac{AN}{AC} = \dfrac{7}{21} = \dfrac{1}{3}$$
> Les rapports sont égaux : d'après la réciproque de Thalès, $(MN) \parallel (BC)$.

## À retenir

> **🎯 L'essentiel**
>
> - Configuration de Thalès : $\dfrac{AM}{AB} = \dfrac{AN}{AC} = \dfrac{MN}{BC}$.
> - On utilise le **théorème** pour calculer une longueur (produit en croix).
> - On utilise la **réciproque** pour prouver que deux droites sont parallèles (rapports égaux **et** points dans le même ordre).

## Exercices

#### Exercice 1

$ABC$ est un triangle avec $AB = 8$ cm et $AC = 6$ cm. $M$ est le point de $[AB]$ tel que $AM = 2$ cm. La parallèle à $(BC)$ passant par $M$ coupe $[AC]$ en $N$. Sachant que $BC = 12$ cm, calcule $AN$ et $MN$.

#### Solution

Comme $(MN) \parallel (BC)$, le théorème de Thalès donne $\dfrac{AM}{AB} = \dfrac{AN}{AC} = \dfrac{MN}{BC}$.
$$AN = \dfrac{AM \times AC}{AB} = \dfrac{2 \times 6}{8} = 1{,}5 \text{ cm}$$
$$MN = \dfrac{AM \times BC}{AB} = \dfrac{2 \times 12}{8} = 3 \text{ cm}$$

#### Exercice 2

Les droites $(AC)$ et $(BD)$ se coupent en $O$, avec $(AB) \parallel (CD)$. On donne $OA = 4$ cm, $OB = 3$ cm, $OC = 6$ cm et $AB = 5$ cm. Calcule $OD$ et $CD$.

#### Solution

C'est une configuration « papillon » : $\dfrac{OA}{OC} = \dfrac{OB}{OD} = \dfrac{AB}{CD}$.
$$OD = \dfrac{OB \times OC}{OA} = \dfrac{3 \times 6}{4} = 4{,}5 \text{ cm}$$
$$CD = \dfrac{AB \times OC}{OA} = \dfrac{5 \times 6}{4} = 7{,}5 \text{ cm}$$

#### Exercice 3

$ABC$ est un triangle. $M$ est sur $[AB]$ et $N$ sur $[AC]$ avec $AM = 4$ cm, $AB = 10$ cm, $AN = 6$ cm et $AC = 15$ cm, les points étant dans le même ordre. Les droites $(MN)$ et $(BC)$ sont-elles parallèles ?

#### Solution

On compare les rapports :
$$\dfrac{AM}{AB} = \dfrac{4}{10} = \dfrac{2}{5} \qquad \dfrac{AN}{AC} = \dfrac{6}{15} = \dfrac{2}{5}$$
Les rapports sont égaux et les points sont dans le même ordre : d'après la réciproque de Thalès, $(MN) \parallel (BC)$.

#### Exercice 4

Partage d'un segment. On veut placer, sur un segment $[AB]$, le point $M$ tel que $AM = \dfrac{3}{5}\,AB$. Explique la construction à la règle et au compas.

#### Solution

On trace une demi-droite d'origine $A$, distincte de $[AB]$. Avec le compas, on reporte $5$ longueurs égales sur cette demi-droite : les points $A_1, A_2, A_3, A_4, A_5$. On trace la droite $(A_5 B)$. La parallèle à $(A_5 B)$ passant par $A_3$ coupe $[AB]$ en $M$. D'après Thalès, $\dfrac{AM}{AB} = \dfrac{AA_3}{AA_5} = \dfrac{3}{5}$, donc $AM = \dfrac{3}{5}\,AB$.
