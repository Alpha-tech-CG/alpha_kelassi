<!-- chapter: Systèmes d'équations du 1er degré à deux inconnues -->
# Systèmes d'équations du 1er degré à deux inconnues

Un système réunit **deux équations** à **deux inconnues** $x$ et $y$. Le résoudre, c'est trouver le couple $(x\,;\,y)$ qui vérifie les **deux** équations à la fois. On voit trois méthodes.

## Qu'est-ce qu'un système ?

> **📘 Définition**
>
> Un **système de deux équations du premier degré** à deux inconnues s'écrit :
> $$\begin{cases} ax + by = c \\ a'x + b'y = c' \end{cases}$$
> Une **solution** est un couple $(x\,;\,y)$ qui vérifie les deux équations.

## Méthode par substitution

> **🧭 Méthode**
>
> 1. exprimer une inconnue en fonction de l'autre à partir d'une équation ;
> 2. remplacer dans l'autre équation ;
> 3. résoudre, puis revenir pour trouver la seconde inconnue.

> **✏ Exemple**
>
> $$\begin{cases} y = 2x - 1 \\ 3x + y = 9 \end{cases}$$
> On remplace $y$ dans la 2ᵉ équation : $3x + (2x - 1) = 9 \Rightarrow 5x - 1 = 9 \Rightarrow 5x = 10 \Rightarrow x = 2$.
> Puis $y = 2 \times 2 - 1 = 3$. La solution est le couple $(2\,;\,3)$.

## Méthode par combinaison (addition)

> **🧭 Méthode**
>
> On multiplie les équations par des nombres bien choisis pour que les coefficients d'une inconnue soient **opposés**, puis on **additionne** pour l'éliminer.

> **✏ Exemple**
>
> $$\begin{cases} 2x + 3y = 8 \\ 2x - y = 0 \end{cases}$$
> On soustrait la 2ᵉ à la 1ʳᵉ : $(2x + 3y) - (2x - y) = 8 - 0 \Rightarrow 4y = 8 \Rightarrow y = 2$.
> Puis $2x - 2 = 0 \Rightarrow x = 1$. La solution est $(1\,;\,2)$.

## Interprétation graphique

{{fig:sys-graph|La solution est le point d'intersection des deux droites}}

> **💡 Pour comprendre**
>
> Chaque équation représente une **droite**. La solution du système est le **point d'intersection** des deux droites. Si les droites sont parallèles, il n'y a **pas** de solution.

## À retenir

> **🎯 L'essentiel**
>
> - Un système : deux équations, deux inconnues ; solution = un couple $(x\,;\,y)$.
> - **Substitution** : exprimer une inconnue puis remplacer.
> - **Combinaison** : rendre des coefficients opposés puis additionner.
> - Graphiquement : la solution est le point d'intersection des deux droites.

## Exercices

#### Exercice 1

Résous par substitution :
$$\begin{cases} y = x + 2 \\ 2x + 3y = 16 \end{cases}$$

#### Solution

On remplace $y$ par $x + 2$ : $2x + 3(x + 2) = 16 \Rightarrow 2x + 3x + 6 = 16 \Rightarrow 5x = 10 \Rightarrow x = 2$.
Puis $y = 2 + 2 = 4$. La solution est $(2\,;\,4)$.

#### Exercice 2

Résous par combinaison :
$$\begin{cases} 3x + 2y = 13 \\ 5x - 2y = 3 \end{cases}$$

#### Solution

On additionne les deux équations (les $2y$ et $-2y$ s'éliminent) : $8x = 16 \Rightarrow x = 2$.
On remplace dans la 1ʳᵉ : $3 \times 2 + 2y = 13 \Rightarrow 2y = 7 \Rightarrow y = \dfrac{7}{2}$. La solution est $\left(2\,;\,\dfrac{7}{2}\right)$.

#### Exercice 3

Au marché, $2$ kg de riz et $3$ kg de sucre coûtent $2\,600$ F. $4$ kg de riz et $1$ kg de sucre coûtent $2\,700$ F. Quel est le prix d'un kilogramme de riz et d'un kilogramme de sucre ?

#### Solution

Soit $x$ le prix d'un kg de riz et $y$ celui d'un kg de sucre.
$$\begin{cases} 2x + 3y = 2600 \\ 4x + y = 2700 \end{cases}$$
De la 2ᵉ équation : $y = 2700 - 4x$. On remplace : $2x + 3(2700 - 4x) = 2600 \Rightarrow 2x + 8100 - 12x = 2600 \Rightarrow -10x = -5500 \Rightarrow x = 550$.
Puis $y = 2700 - 4 \times 550 = 500$. Le riz coûte **$550$ F/kg** et le sucre **$500$ F/kg**.
