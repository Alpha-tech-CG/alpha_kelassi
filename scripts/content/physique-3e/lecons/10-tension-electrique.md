<!-- chapter: Détermination de la tension électrique en courant continu -->
# Détermination de la tension électrique en courant continu

## I. Notion de tension électrique

> **📘 Définition**
>
> La **tension électrique** est la différence d’état électrique entre deux points d’un circuit (par exemple entre les bornes d’un générateur). C’est elle qui fait **circuler** les électrons dans le circuit. On la note $U$.

> **📐 Unité**
>
> L’unité de tension est le **volt** (V). On utilise aussi le millivolt : $1 \text{ mV} = 0{,}001$ V, et le kilovolt : $1 \text{ kV} = 1000$ V.

## II. Mesure d’une tension

On mesure une tension avec un **voltmètre** (ou un multimètre en position V), de symbole : un cercle contenant la lettre **V**.

> **⚠ Règle de branchement**
>
> Le voltmètre se branche **toujours en dérivation** (en parallèle) aux bornes de l’appareil, **jamais en série**. Sa borne **V** (ou +) est reliée du côté de la borne + du générateur, sa borne **COM** du côté de la borne −.

{{fig:voltmetre-derivation|Le voltmètre mesure la tension aux bornes de la lampe}}

## III. Lois des tensions

### 1. Appareils montés en série

{{fig:tension-serie|Trois lampes en série et la tension aux bornes de chacune}}

> **🏛️ Loi d’additivité des tensions**
>
> En **série**, la tension aux bornes de l’ensemble est égale à la **somme** des tensions aux bornes de chaque appareil :
> $$U = U_1 + U_2 + U_3 + \dots + U_n$$

### 2. Appareils montés en dérivation

{{fig:tension-derivation|Trois lampes en dérivation : même tension à leurs bornes}}

> **🏛️ Loi d’unicité des tensions**
>
> En **dérivation**, la tension est la **même** aux bornes de chaque branche :
> $$U = U_1 = U_2 = U_3 = \dots = U_n$$

> **💡 Application**
>
> Dans une maison, tous les appareils sont branchés **en dérivation** : chacun reçoit la même tension ($220$ V) et on peut les allumer séparément.

## À retenir

> **🎯 L’essentiel**
>
> - Tension en volts (V), mesurée par un voltmètre **en dérivation**.
> - Série : $U = U_1 + U_2 + \dots$ ; dérivation : $U = U_1 = U_2 = \dots$

## Exercices

#### Exercice 1

Deux lampes sont montées en série sur une pile de $9$ V. La tension aux bornes de la première est $4{,}5$ V. Quelle est la tension aux bornes de la seconde ?

#### Solution

En série, les tensions s’additionnent : $U = U_1 + U_2$, donc
$$U_2 = U - U_1 = 9 - 4{,}5 = 4{,}5 \text{ V}$$

#### Exercice 2

Trois lampes sont montées en dérivation aux bornes d’un générateur de $6$ V. Quelle est la tension aux bornes de chaque lampe ?

#### Solution

En dérivation, la tension est la même dans chaque branche : $U_1 = U_2 = U_3 = 6$ V.

#### Exercice 3

Un élève branche un voltmètre en série dans un circuit avec une lampe. Que se passe-t-il ? Comment corriger ?

#### Solution

Le voltmètre a une très grande résistance : branché en série, il empêche presque tout le courant de passer et la lampe **ne s’allume pas**. Il faut le brancher **en dérivation**, aux bornes de la lampe.
