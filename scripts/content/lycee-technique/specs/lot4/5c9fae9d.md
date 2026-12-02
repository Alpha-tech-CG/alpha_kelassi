## I. Ensembles finis et cardinaux

### 1. Ensembles équipotents, ensembles finis

> **📘 Définitions**
>
> - Deux ensembles $E$ et $F$ sont **équipotents** s'il existe une bijection de l'un sur l'autre. Exemple : $n \mapsto 2n$ est une bijection de $\mathbb{N}$ sur l'ensemble des entiers pairs.
> - Un ensemble $E$ est **fini** s'il est vide ou équipotent à $\{1, 2, \ldots, n\}$ pour un entier $n$. Ce nombre $n$ est le **cardinal** de $E$, noté $\text{Card}(E)$. On a $\text{Card}(\emptyset) = 0$.
> - Un ensemble qui n'est pas fini est **infini** (exemple : $\mathbb{N}$).

### 2. Propriétés des cardinaux

> **🏛️ Propriétés**
>
> Pour deux ensembles finis $E$ et $F$ :
>
> $$\text{Card}(E \cup F) = \text{Card}(E) + \text{Card}(F) - \text{Card}(E \cap F)$$
>
> - Si $E$ et $F$ sont disjoints ($E \cap F = \emptyset$) : $\text{Card}(E \cup F) = \text{Card}(E) + \text{Card}(F)$.
> - $\text{Card}(E \times F) = \text{Card}(E) \times \text{Card}(F)$.
> - Si $E \subset F$, alors $\text{Card}(E) \leq \text{Card}(F)$.

**Complémentaire.** Si $A$ est une partie de $E$, son complémentaire est $\overline{A} = \{x \in E \mid x \notin A\}$ : $A \cap \overline{A} = \emptyset$, $A \cup \overline{A} = E$ et $\text{Card}(\overline{A}) = \text{Card}(E) - \text{Card}(A)$. **Lois de Morgan :** $\overline{A \cap B} = \overline{A} \cup \overline{B}$ et $\overline{A \cup B} = \overline{A} \cap \overline{B}$.

> **✏️ Application 1**
>
> Dans une classe de 30 élèves, 20 étudient l'anglais et 15 l'allemand ; chacun étudie au moins une des deux langues.
>
> Soit $E$ l'ensemble des élèves qui étudient l'anglais et $F$ l'allemand : $\text{Card}(E \cup F) = 30$, donc $30 = 20 + 15 - \text{Card}(E \cap F)$ et $\text{Card}(E \cap F) = 5$.
>
> - 5 élèves étudient les deux langues ;
> - $20 - 5 = 15$ étudient seulement l'anglais ;
> - $15 - 5 = 10$ étudient seulement l'allemand.

> **✏️ Application 2**
>
> Dans un groupe de 25 personnes, 10 jouent au basket-ball, 17 au football et 8 aux deux.
>
> - Seulement au football : $17 - 8 = 9$ ; seulement au basket-ball : $10 - 8 = 2$.
> - Aucun des deux sports : $25 - (9 + 8 + 2) = 6$.

## II. Listes, arrangements, permutations

Soit $E$ un ensemble à $n$ éléments et $p$ un entier non nul.

> **📘 p-listes**
>
> Une **$p$-liste** (ou $p$-uplet) d'éléments de $E$ est une suite ordonnée $(x_1, x_2, \ldots, x_p)$ d'éléments de $E$, distincts ou non. Il y en a
>
> $$\text{Card}(E^{p}) = n^{p}$$

> **📘 Arrangements**
>
> Un **arrangement** de $p$ éléments de $E$ ($p \leq n$) est une $p$-liste d'éléments **distincts**. Leur nombre est
>
> $$A_n^p = n(n - 1)\cdots(n - p + 1) = \frac{n!}{(n - p)!}$$

> **📘 Permutations**
>
> Une **permutation** de $E$ est un arrangement de ses $n$ éléments. Il y en a $P_n = n! = n \times (n - 1) \times \cdots \times 2 \times 1$, avec par convention $0! = 1$ (et $1! = 1$).

> **✏️ Exemple**
>
> $A_8^3 = 8 \times 7 \times 6 = 336$, ou encore $A_8^3 = \dfrac{8!}{5!} = 336$.

## III. Combinaisons

> **📘 Définition**
>
> Une **combinaison** de $p$ éléments d'un ensemble $E$ à $n$ éléments ($p \leq n$) est une partie de $E$ à $p$ éléments : l'ordre ne compte pas. Leur nombre est
>
> $$C_n^p = \frac{n!}{p!\,(n - p)!} = \frac{A_n^p}{p!}$$
>
> (on note aussi $\dbinom{n}{p}$).

> **✏️ Exemple**
>
> $C_7^4 = \dfrac{7!}{4!\,3!} = \dfrac{7 \times 6 \times 5}{3 \times 2 \times 1} = 35$.

> **🏛️ Propriétés**
>
> $$C_n^0 = C_n^n = 1 \qquad C_n^{n-p} = C_n^p \qquad C_{n+1}^{p+1} = C_n^p + C_n^{p+1} \ \ (\text{formule de Pascal})$$

**Le triangle de Pascal** (Blaise Pascal, mathématicien et philosophe français, 1623-1662). La formule de Pascal permet de construire chaque ligne à partir de la précédente : chaque nombre est la somme des deux nombres situés au-dessus de lui.

| $n \backslash p$ | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|---|
| 0 | 1 | | | | | | | | |
| 1 | 1 | 1 | | | | | | | |
| 2 | 1 | 2 | 1 | | | | | | |
| 3 | 1 | 3 | 3 | 1 | | | | | |
| 4 | 1 | 4 | 6 | 4 | 1 | | | | |
| 5 | 1 | 5 | 10 | 10 | 5 | 1 | | | |
| 6 | 1 | 6 | 15 | 20 | 15 | 6 | 1 | | |
| 7 | 1 | 7 | 21 | 35 | 35 | 21 | 7 | 1 | |
| 8 | 1 | 8 | 28 | 56 | 70 | 56 | 28 | 8 | 1 |

On lit par exemple $C_7^3 = 35$ à la ligne 7, colonne 3.

> **🏛️ Formule du binôme de Newton**
>
> Pour tous réels $a$, $b$ et tout entier $n \geq 1$ :
>
> $$(a + b)^{n} = \sum_{p=0}^{n} C_n^p\,a^{n-p}\,b^{p} = a^{n} + C_n^1\,a^{n-1}b + \cdots + C_n^p\,a^{n-p}b^{p} + \cdots + b^{n}$$
>
> C'est pourquoi les $C_n^p$ s'appellent les **coefficients binomiaux** (Isaac Newton, 1642-1727).

> **✏️ Exemples**
>
> - $(a + b)^{3} = a^{3} + 3a^{2}b + 3ab^{2} + b^{3}$ et $(a - b)^{3} = a^{3} - 3a^{2}b + 3ab^{2} - b^{3}$.
> - $(x + y)^{5} = x^{5} + 5x^{4}y + 10x^{3}y^{2} + 10x^{2}y^{3} + 5xy^{4} + y^{5}$.
> - $(x - y)^{5} = x^{5} - 5x^{4}y + 10x^{3}y^{2} - 10x^{2}y^{3} + 5xy^{4} - y^{5}$.

## IV. Outils de dénombrement

### 1. Le modèle de l'urne

On tire $p$ boules dans une urne qui en contient $n$. Ce modèle couvre la plupart des problèmes de dénombrement.

| Type de tirage | Ordre ? | Éléments distincts ? | Outil | Nombre de tirages |
|---|---|---|---|---|
| Successifs **avec** remise | oui | pas forcément | $p$-liste | $n^{p}$ |
| Successifs **sans** remise | oui | oui | arrangement | $A_n^p = \dfrac{n!}{(n - p)!}$ |
| **Simultanés** | non | oui | combinaison | $C_n^p = \dfrac{n!}{p!\,(n - p)!}$ |

> **🎯 À retenir**
>
> L'ordre compte → **arrangement** ($A_n^p$) ; l'ordre ne compte pas → **combinaison** ($C_n^p$).

### 2. Exemples corrigés

**Exemple 1.** Soit $E = \{1\,;2\,;3\,;4\}$.

1. Combien de nombres de trois chiffres distincts peut-on écrire avec les éléments de $E$ ?
2. Parmi eux, combien sont divisibles par 6 ? par 9 ?
3. Combien de nombres de trois chiffres, distincts ou non ?

> **✏️ Solution**
>
> 1. On choisit dans l'ordre les centaines (4 choix), les dizaines (3 choix restants) et les unités (2 choix) : $4 \times 3 \times 2 = A_4^3 = 24$ nombres. Un arbre de choix à trois niveaux le montre : 4 branches, puis 12, puis 24.
> 2. Divisibles par 6 (pairs et de somme des chiffres multiple de 3) : 132, 312, 234, 324, 342, 432, soit **6**. Divisibles par 9 (somme des chiffres 9, chiffres 2, 3, 4) : 234, 243, 324, 342, 423, 432, soit **6**.
> 3. Chaque chiffre peut être pris plusieurs fois : $4^{3} = 64$ nombres.

**Exemple 2.** Avec une pièce de 10 F, une de 25 F, une de 50 F et une de 100 F, quelles sommes peut-on former ?

> **✏️ Solution**
>
> Pour chaque pièce, on la prend (1) ou non (0) : $2^{4} = 16$ choix, qui donnent les sommes 0, 10, 25, 35, 50, 60, 75, 85, 100, 110, 125, 135, 150, 160, 175 et 185 F. Par exemple, le choix 0110 (sans la pièce de 100 F, avec celles de 50 F et de 25 F, sans celle de 10 F) donne $50 + 25 = 75$ F.

**Exemple 3.** Dix athlètes courent une course ; combien de podiums (les trois premiers, sans ex æquo) sont possibles ?

> **✏️ Solution**
>
> L'ordre compte et les trois athlètes sont distincts : $A_{10}^3 = 10 \times 9 \times 8 = 720$ podiums.

**Exemple 4.** Combien d'équipes de 6 joueurs peut-on former parmi les 15 membres d'un club ?

> **✏️ Solution**
>
> Une équipe est une partie à 6 éléments : $C_{15}^6 = \dfrac{15!}{6!\,9!} = 5\,005$ équipes.

**Exemple 5.** Une urne contient 12 boules numérotées de 1 à 12. On en tire 3 : a) l'une après l'autre avec remise ; b) l'une après l'autre sans remise ; c) simultanément. Nombre de tirages ?

> **✏️ Solution**
>
> a) $12^{3} = 1\,728$ ; b) $A_{12}^3 = 12 \times 11 \times 10 = 1\,320$ ; c) $C_{12}^3 = \dfrac{12 \times 11 \times 10}{3 \times 2 \times 1} = 220$.

**Exemple 6.** La même urne contient 3 boules rouges, 4 vertes et 5 blanches. On tire successivement et avec remise 3 boules. Combien de tirages a) unicolores ? b) dont la première et la troisième boule sont vertes ?

> **✏️ Solution**
>
> a) $3^{3} + 4^{3} + 5^{3} = 27 + 64 + 125 = 216$ tirages.
>
> b) 4 choix pour la 1ʳᵉ boule, 12 pour la 2ᵉ (n'importe laquelle), 4 pour la 3ᵉ : $4 \times 12 \times 4 = 192$ tirages.

**Exemple 7.** On tire simultanément 3 boules de cette urne (3R, 4V, 5B). Combien de tirages a) contiennent au moins une boule blanche ? b) ont au plus deux couleurs ?

> **✏️ Solution**
>
> a) Par le complémentaire : tirages sans boule blanche $C_7^3 = 35$, donc $C_{12}^3 - C_7^3 = 220 - 35 = 185$ tirages.
>
> b) Tirages tricolores : $3 \times 4 \times 5 = 60$, donc $220 - 60 = 160$ tirages ont au plus deux couleurs.

**Exemple 8.** Un jeu de 32 cartes a 4 couleurs (pique, cœur, carreau, trèfle) de 8 cartes chacune (as, roi, dame, valet, 10, 9, 8, 7). On tire simultanément 5 cartes. Nombre de mains : a) quelconques ; b) avec exactement 2 as ; c) avec au moins 1 as ; d) d'une même couleur ?

> **✏️ Solution**
>
> a) $C_{32}^5 = 201\,376$ mains.
>
> b) 2 as parmi 4 et 3 cartes parmi les 28 autres : $C_4^2 \times C_{28}^3 = 6 \times 3\,276 = 19\,656$ mains.
>
> c) Complémentaire (aucun as) : $C_{28}^5 = 98\,280$, donc $201\,376 - 98\,280 = 103\,096$ mains.
>
> Vérification directe : $C_4^1 C_{28}^4 + C_4^2 C_{28}^3 + C_4^3 C_{28}^2 + C_4^4 C_{28}^1 = 81\,900 + 19\,656 + 1\,512 + 28 = 103\,096$.
>
> d) $4 \times C_8^5 = 4 \times 56 = 224$ mains.
