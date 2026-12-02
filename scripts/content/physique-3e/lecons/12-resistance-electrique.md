<!-- chapter: Détermination de la résistance électrique -->
# Détermination de la résistance électrique

## I. Notion de résistance

> **📘 Définition**
>
> La **résistance électrique** d’un matériau est sa capacité à **s’opposer** plus ou moins au passage du courant. On la note $R$.

> **📐 Unité**
>
> L’unité de résistance est l’**ohm**, de symbole $\Omega$. Multiples : $1 \text{ k}\Omega = 1000\ \Omega$ ; $1 \text{ M}\Omega = 10^6\ \Omega$.

Un **conducteur ohmique** (ou « résistance ») est représenté par un **rectangle**. Sur les petites résistances des postes de radio, la valeur est indiquée par des **anneaux de couleur**.

## II. La loi d’Ohm

### 1. Expérience

On fait varier la tension aux bornes d’une résistance grâce à un générateur de tension variable, et on mesure à chaque fois $U$ (voltmètre) et $I$ (ampèremètre).

{{fig:loi-ohm-montage|Montage : ampèremètre en série, voltmètre en dérivation aux bornes de R}}

| $U$ (V) | $0$ | $1{,}0$ | $2{,}0$ | $3{,}0$ | $4{,}0$ |
|---|---|---|---|---|---|
| $I$ (mA) | $0$ | $5{,}5$ | $10{,}9$ | $16{,}4$ | $21{,}9$ |

### 2. Caractéristique $U = f(I)$

{{fig:caracteristique-ohm|Les points sont alignés sur une droite passant par l’origine}}

**Interprétation.** La courbe est une **droite passant par l’origine** : la tension est **proportionnelle** à l’intensité. Le quotient $\dfrac{U}{I}$ est constant :
$$\dfrac{U}{I} = \dfrac{1}{0{,}0055} \approx 182\ \Omega \qquad \dfrac{4}{0{,}0219} \approx 183\ \Omega$$
Ce nombre constant est la **résistance** du conducteur.

### 3. Énoncé

> **🏛️ Loi d’Ohm**
>
> La tension $U$ aux bornes d’un conducteur ohmique est égale au produit de sa résistance $R$ par l’intensité $I$ du courant qui le traverse :
> $$U = R \times I \qquad \text{soit} \qquad R = \dfrac{U}{I} \quad \text{et} \quad I = \dfrac{U}{R}$$
> $U$ en volts (V), $R$ en ohms ($\Omega$), $I$ en ampères (A).

> **⚠ Attention aux unités**
>
> L’intensité doit être en **ampères** : $21{,}9$ mA $= 0{,}0219$ A.

## III. Mesure d’une résistance

- **Méthode voltampèremétrique** : on mesure $U$ et $I$ puis on calcule $R = \dfrac{U}{I}$.
- **Avec un ohmmètre** (multimètre en position $\Omega$) : on lit directement $R$, la résistance étant **retirée du circuit** (hors tension).

## IV. Association de résistances

### 1. En série

{{fig:resistances-serie|Deux résistances en série}}

> **📐 Formule**
>
> La résistance équivalente est la **somme** des résistances :
> $$R = R_1 + R_2 + R_3 + \dots + R_n$$
> Elle est **plus grande** que chacune des résistances.

### 2. En dérivation

{{fig:resistances-derivation|Deux résistances en dérivation}}

> **📐 Formule**
>
> L’**inverse** de la résistance équivalente est la somme des inverses :
> $$\dfrac{1}{R} = \dfrac{1}{R_1} + \dfrac{1}{R_2} + \dots + \dfrac{1}{R_n}$$
> Pour deux résistances : $R = \dfrac{R_1 \times R_2}{R_1 + R_2}$. Elle est **plus petite** que chacune des résistances.

## À retenir

> **🎯 L’essentiel**
>
> - Loi d’Ohm : $U = R I$ (V, $\Omega$, A).
> - Série : $R = R_1 + R_2$. Dérivation : $\dfrac{1}{R} = \dfrac{1}{R_1} + \dfrac{1}{R_2}$.
> - L’ohmmètre s’utilise hors circuit.

## Exercices

#### Exercice 1

Une résistance de $220\ \Omega$ est traversée par un courant de $50$ mA. Calcule la tension à ses bornes.

#### Solution

$I = 50$ mA $= 0{,}05$ A.
$$U = R \times I = 220 \times 0{,}05 = 11 \text{ V}$$

#### Exercice 2

On applique une tension de $12$ V aux bornes d’un conducteur ohmique ; l’intensité vaut $0{,}4$ A. Calcule sa résistance.

#### Solution

$$R = \dfrac{U}{I} = \dfrac{12}{0{,}4} = 30\ \Omega$$

#### Exercice 3

On dispose de deux résistances $R_1 = 30\ \Omega$ et $R_2 = 60\ \Omega$. Calcule la résistance équivalente lorsqu’elles sont montées a) en série ; b) en dérivation.

#### Solution

a) $R = R_1 + R_2 = 30 + 60 = 90\ \Omega$.
b) $$R = \dfrac{R_1 \times R_2}{R_1 + R_2} = \dfrac{30 \times 60}{90} = 20\ \Omega$$
On vérifie : $90\ \Omega$ est plus grand que chaque résistance, $20\ \Omega$ plus petit.
