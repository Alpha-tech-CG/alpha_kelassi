<!-- chapter: Coordonnées d'un vecteur -->
# Coordonnées d'un vecteur

Dans un repère, un vecteur possède des **coordonnées**. Grâce à elles, on additionne les vecteurs, on teste leur colinéarité et on calcule leur longueur **par le calcul**.

## Coordonnées d'un vecteur

{{fig:vec-coord|Le vecteur AB a pour coordonnées (4 ; 2)}}

> **📐 Formule — coordonnées de $\vec{AB}$**
>
> Dans un repère, si $A(x_A\,;\,y_A)$ et $B(x_B\,;\,y_B)$, alors :
> $$\vec{AB}\begin{pmatrix} x_B - x_A \\ y_B - y_A \end{pmatrix}$$
> On soustrait les coordonnées de l'origine à celles de l'extrémité.

> **✏ Exemple**
>
> Avec $A(1\,;\,2)$ et $B(5\,;\,4)$ :
> $$\vec{AB}\begin{pmatrix} 5 - 1 \\ 4 - 2 \end{pmatrix} = \begin{pmatrix} 4 \\ 2 \end{pmatrix}$$

## Opérations sur les coordonnées

> **📐 Formules**
>
> Si $\vec{u}\begin{pmatrix} x \\ y \end{pmatrix}$ et $\vec{v}\begin{pmatrix} x' \\ y' \end{pmatrix}$, alors :
> $$\vec{u} + \vec{v}\begin{pmatrix} x + x' \\ y + y' \end{pmatrix} \qquad k\,\vec{u}\begin{pmatrix} kx \\ ky \end{pmatrix}$$
> De plus, $\vec{u} = \vec{v} \iff x = x' \text{ et } y = y'$.

## Colinéarité par les coordonnées

> **🏛️ Propriété — critère de colinéarité**
>
> Les vecteurs $\vec{u}\begin{pmatrix} x \\ y \end{pmatrix}$ et $\vec{v}\begin{pmatrix} x' \\ y' \end{pmatrix}$ sont **colinéaires** si et seulement si :
> $$x\,y' - y\,x' = 0$$

> **✏ Exemple**
>
> $\vec{u}\begin{pmatrix} 2 \\ 3 \end{pmatrix}$ et $\vec{v}\begin{pmatrix} 4 \\ 6 \end{pmatrix}$ : on calcule $x y' - y x' = 2 \times 6 - 3 \times 4 = 12 - 12 = 0$. Ils sont **colinéaires**.

## Norme (longueur) d'un vecteur

> **📐 Formule**
>
> Dans un repère orthonormé, la longueur du vecteur $\vec{u}\begin{pmatrix} x \\ y \end{pmatrix}$ est :
> $$\|\vec{u}\| = \sqrt{x^2 + y^2}$$

> **✏ Exemple**
>
> $\vec{AB}\begin{pmatrix} 3 \\ 4 \end{pmatrix}$ a pour longueur $\|\vec{AB}\| = \sqrt{3^2 + 4^2} = \sqrt{25} = 5$.

## À retenir

> **🎯 L'essentiel**
>
> - Coordonnées : $\vec{AB}\begin{pmatrix} x_B - x_A \\ y_B - y_A \end{pmatrix}$.
> - Somme : on ajoute les coordonnées ; $k\,\vec{u}$ : on multiplie par $k$.
> - Colinéaires $\iff x y' - y x' = 0$.
> - Norme : $\|\vec{u}\| = \sqrt{x^2 + y^2}$.

## Exercices

#### Exercice 1

On donne $A(2\,;\,-1)$ et $B(5\,;\,3)$. Calcule les coordonnées de $\vec{AB}$, puis sa norme.

#### Solution

$$\vec{AB}\begin{pmatrix} 5 - 2 \\ 3 - (-1) \end{pmatrix} = \begin{pmatrix} 3 \\ 4 \end{pmatrix}$$
$$\|\vec{AB}\| = \sqrt{3^2 + 4^2} = \sqrt{9 + 16} = \sqrt{25} = 5$$

#### Exercice 2

Soit $\vec{u}\begin{pmatrix} -2 \\ 5 \end{pmatrix}$ et $\vec{v}\begin{pmatrix} 3 \\ 1 \end{pmatrix}$. Calcule les coordonnées de $\vec{u} + \vec{v}$ et de $2\vec{u}$.

#### Solution

$$\vec{u} + \vec{v}\begin{pmatrix} -2 + 3 \\ 5 + 1 \end{pmatrix} = \begin{pmatrix} 1 \\ 6 \end{pmatrix} \qquad 2\vec{u}\begin{pmatrix} 2 \times (-2) \\ 2 \times 5 \end{pmatrix} = \begin{pmatrix} -4 \\ 10 \end{pmatrix}$$

#### Exercice 3

Les vecteurs $\vec{u}\begin{pmatrix} 3 \\ -2 \end{pmatrix}$ et $\vec{v}\begin{pmatrix} -6 \\ 4 \end{pmatrix}$ sont-ils colinéaires ?

#### Solution

On calcule $x y' - y x' = 3 \times 4 - (-2) \times (-6) = 12 - 12 = 0$. Le critère est vérifié : les vecteurs sont **colinéaires** (on remarque que $\vec{v} = -2\,\vec{u}$).

#### Exercice 4

On donne $A(1\,;\,1)$, $B(4\,;\,2)$ et $C(7\,;\,3)$. Les points $A$, $B$, $C$ sont-ils alignés ?

#### Solution

On compare $\vec{AB}$ et $\vec{AC}$ :
$$\vec{AB}\begin{pmatrix} 3 \\ 1 \end{pmatrix} \qquad \vec{AC}\begin{pmatrix} 6 \\ 2 \end{pmatrix}$$
Critère : $3 \times 2 - 1 \times 6 = 6 - 6 = 0$. Les vecteurs sont colinéaires, donc les points $A$, $B$, $C$ sont **alignés**.
