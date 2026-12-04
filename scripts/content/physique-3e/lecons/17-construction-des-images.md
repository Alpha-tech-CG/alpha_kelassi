<!-- chapter: Construction géométrique des images -->
# Construction géométrique des images

On étudie l’image d’un objet donnée par une **lentille convergente** de centre optique $O$ et de foyers $F$ (objet) et $F'$ (image).

## I. Marche de trois rayons particuliers

> **🏛️ Rayon parallèle à l’axe**
>
> Un rayon incident **parallèle à l’axe optique** ressort en passant par le **foyer image** $F'$.

{{fig:rayon-parallele|Rayon parallèle à l’axe}}

> **🏛️ Rayon passant par le foyer objet**
>
> Un rayon incident qui passe par le **foyer objet** $F$ ressort **parallèle à l’axe optique**.

{{fig:rayon-foyer|Rayon passant par le foyer objet}}

> **🏛️ Rayon passant par le centre optique**
>
> Un rayon qui passe par le **centre optique** $O$ **n’est pas dévié**.

{{fig:rayon-centre|Rayon passant par le centre optique}}

## II. Construction de l’image d’un objet

> **🧭 Méthode**
>
> L’objet $AB$ est perpendiculaire à l’axe, avec $A$ sur l’axe.
> 1. Depuis $B$, on trace **deux** des trois rayons particuliers (le troisième sert de vérification).
> 2. Leur point d’intersection est l’image $B'$ de $B$.
> 3. On abaisse la perpendiculaire de $B'$ sur l’axe : on obtient $A'$, image de $A$.

> **📘 Image réelle**
>
> Une image est **réelle** lorsque les rayons émergents se **coupent réellement** : elle peut être recueillie sur un **écran**.

## III. Les différents cas

### 1. Objet au-delà de $2f$ ($OA > 2f$)

{{fig:image-loin|OA > 2f}}

L’image est **réelle**, **renversée** et **plus petite** que l’objet. C’est le cas de l’appareil photographique et de l’œil.

### 2. Objet à $2f$ ($OA = 2f$)

{{fig:image-2f|OA = 2f}}

L’image est **réelle**, **renversée** et de **même taille** que l’objet ; elle se forme à $2f$ de l’autre côté.

### 3. Objet entre $f$ et $2f$ ($f < OA < 2f$)

{{fig:image-entre-f-2f|f < OA < 2f}}

L’image est **réelle**, **renversée** et **plus grande** que l’objet. C’est le cas du projecteur de diapositives.

### 4. Objet au foyer ($OA = f$)

{{fig:image-au-foyer|OA = f}}

Les rayons émergents sont **parallèles** : l’image est rejetée **à l’infini**, on ne l’observe pas.

### 5. Objet entre le foyer et la lentille ($OA < f$)

{{fig:image-loupe|OA < f}}

L’image est **virtuelle**, **droite** et **plus grande** que l’objet : c’est le cas de la **loupe**.

> **🎯 Tableau récapitulatif**
>
> | Position de l’objet | Nature | Sens | Taille |
> |---|---|---|---|
> | $OA > 2f$ | réelle | renversée | plus petite |
> | $OA = 2f$ | réelle | renversée | égale |
> | $f < OA < 2f$ | réelle | renversée | plus grande |
> | $OA = f$ | à l’infini | — | — |
> | $OA < f$ | virtuelle | droite | plus grande |

## IV. Position et grandeur de l’image

En appliquant le **théorème de Thalès** aux triangles $OAB$ et $OA'B'$ (qui ont $O$ pour sommet commun), on obtient :

> **📐 Formule du grandissement**
>
> $$\dfrac{A'B'}{AB} = \dfrac{OA'}{OA}$$
> soit $\dfrac{H'}{H} = \dfrac{P'}{P}$ avec $H$ la taille de l’objet, $H'$ celle de l’image, $P = OA$ la position de l’objet et $P' = OA'$ celle de l’image.

## À retenir

> **🎯 L’essentiel**
>
> - Parallèle à l’axe → passe par $F'$ ; passe par $F$ → ressort parallèle ; passe par $O$ → non dévié.
> - Deux rayons suffisent pour trouver $B'$.
> - $\dfrac{A'B'}{AB} = \dfrac{OA'}{OA}$.

## Exercices

#### Exercice 1

Un objet $AB$ de $2$ cm de hauteur est placé à $30$ cm d’une lentille convergente. Son image se forme à $15$ cm de la lentille. Calcule la taille de l’image.

#### Solution

$$\dfrac{A'B'}{AB} = \dfrac{OA'}{OA} \;\Rightarrow\; A'B' = AB \times \dfrac{OA'}{OA} = 2 \times \dfrac{15}{30} = 1 \text{ cm}$$
L’image est deux fois plus petite que l’objet.

#### Exercice 2

Une lentille convergente a une distance focale $f = 5$ cm. Pour chaque position de l’objet, donne la nature et la taille de l’image : a) $OA = 20$ cm ; b) $OA = 10$ cm ; c) $OA = 3$ cm.

#### Solution

a) $OA = 20$ cm $> 2f = 10$ cm : image **réelle, renversée, plus petite**.
b) $OA = 10$ cm $= 2f$ : image **réelle, renversée, de même taille**.
c) $OA = 3$ cm $< f$ : image **virtuelle, droite, plus grande** (la lentille joue le rôle de loupe).

#### Exercice 3

Construis à l’échelle $\dfrac{1}{10}$ l’image d’un objet de $10$ cm placé à $40$ cm d’une lentille de distance focale $20$ cm. Vérifie par le calcul la taille de l’image trouvée.

#### Solution

À l’échelle $\dfrac{1}{10}$ : objet de $1$ cm à $4$ cm de la lentille, $f = 2$ cm. On trace le rayon parallèle à l’axe (qui ressort par $F'$) et le rayon passant par $O$ : ils se coupent à $4$ cm de l’autre côté, à $1$ cm sous l’axe.
L’objet est à $2f$ : l’image est réelle, renversée, à $OA' = 40$ cm, et
$$A'B' = AB \times \dfrac{OA'}{OA} = 10 \times \dfrac{40}{40} = 10 \text{ cm}$$
