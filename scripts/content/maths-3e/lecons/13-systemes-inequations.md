<!-- chapter: Systèmes d'inéquations du 1er degré à deux inconnues -->
# Systèmes d'inéquations du 1er degré à deux inconnues

Résoudre un système d'inéquations à deux inconnues, c'est trouver **tous les points** $(x\,;\,y)$ du plan qui vérifient **toutes** les inéquations. La solution est une **région** du plan.

## Inéquation à deux inconnues : un demi-plan

> **📘 Propriété**
>
> Dans le plan, une inéquation du type $ax + by \le c$ (ou $\ge$, $<$, $>$) a pour solution un **demi-plan** : la droite d'équation $ax + by = c$ partage le plan en deux, et l'un des deux côtés est la solution.

> **🧭 Méthode — tracer le demi-plan**
>
> 1. tracer la droite frontière $ax + by = c$ ;
> 2. choisir un **point test** (souvent l'origine $(0\,;\,0)$ si elle n'est pas sur la droite) ;
> 3. si le point test vérifie l'inéquation, on garde **son** côté ; sinon, l'autre côté.

> **✏ Exemple**
>
> Pour $x + y \le 5$ : la droite frontière est $x + y = 5$. On teste $(0\,;\,0)$ : $0 + 0 = 0 \le 5$, c'est vrai. Donc le demi-plan solution est **celui qui contient l'origine**.

## Résoudre un système : l'intersection des demi-plans

{{fig:sys-region|Région solution du système (zone colorée)}}

> **🧭 Méthode**
>
> On trace chaque demi-plan, puis la solution du système est la **zone commune** à tous les demi-plans (leur intersection).

> **✏ Exemple**
>
> $$\begin{cases} x \ge 0 \\ y \ge 0 \\ x + y \le 5 \end{cases}$$
> - $x \ge 0$ : à droite de l'axe des ordonnées ;
> - $y \ge 0$ : au-dessus de l'axe des abscisses ;
> - $x + y \le 5$ : du côté de l'origine par rapport à la droite $x + y = 5$.
>
> La région solution est le **triangle** de sommets $(0\,;\,0)$, $(5\,;\,0)$ et $(0\,;\,5)$.

## À retenir

> **🎯 L'essentiel**
>
> - Une inéquation à deux inconnues = un **demi-plan**.
> - On trace la droite frontière, puis on choisit le bon côté avec un **point test**.
> - La solution d'un système est l'**intersection** (zone commune) des demi-plans.

## Exercices

#### Exercice 1

On considère l'inéquation $2x + y \le 6$. La droite frontière a pour équation $2x + y = 6$. Le point $O(0\,;\,0)$ appartient-il au demi-plan solution ? Justifie.

#### Solution

On teste $O(0\,;\,0)$ dans l'inéquation : $2 \times 0 + 0 = 0 \le 6$, c'est **vrai**. Donc l'origine appartient au demi-plan solution : on garde le côté qui contient $O$.

#### Exercice 2

Le point $A(3\,;\,2)$ est-il solution du système suivant ?
$$\begin{cases} x + y \le 6 \\ x - y \ge 0 \end{cases}$$

#### Solution

On vérifie les deux inéquations avec $A(3\,;\,2)$ :
- $x + y = 3 + 2 = 5 \le 6$ : vrai ;
- $x - y = 3 - 2 = 1 \ge 0$ : vrai.
Les deux conditions sont vérifiées, donc **$A$ est solution** du système.

#### Exercice 3

On considère le système
$$\begin{cases} x \ge 0 \\ y \ge 0 \\ x + y \le 4 \end{cases}$$
Donne trois points à coordonnées entières qui sont solutions, et un point qui ne l'est pas.

#### Solution

Solutions (coordonnées positives et somme $\le 4$) : par exemple $(0\,;\,0)$, $(2\,;\,1)$ et $(1\,;\,3)$.
Un point non solution : $(3\,;\,3)$, car $x + y = 6 > 4$ (la 3ᵉ inéquation n'est pas vérifiée).
