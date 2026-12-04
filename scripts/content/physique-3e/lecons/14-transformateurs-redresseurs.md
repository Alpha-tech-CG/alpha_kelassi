<!-- chapter: Transformateurs et redresseurs -->
# Transformateurs et redresseurs

## I. Le transformateur

### 1. Rôle

> **📘 Définition**
>
> Un **transformateur** transforme une tension **alternative** en une autre tension alternative de **valeur efficace différente**, mais de **même fréquence**.

### 2. Constitution

{{fig:transformateur|Deux enroulements bobinés sur un même noyau de fer}}

Il comprend deux **enroulements** (bobines) isolés l’un de l’autre, bobinés sur un **noyau** fait de tôles de fer empilées :
- l’enroulement **primaire** ($N_1$ spires) reçoit la tension à transformer $U_1$ (entrée) ;
- l’enroulement **secondaire** ($N_2$ spires) délivre la tension transformée $U_2$ (sortie).

**Symbole normalisé :**

{{fig:transformateur-symbole|Symbole du transformateur}}

> **⚠ Attention**
>
> Un transformateur ne fonctionne **qu’en courant alternatif**, jamais en courant continu.

### 3. Rapport de transformation

En mesurant $U_1$ et $U_2$ pour différents transformateurs, on constate que le quotient $\dfrac{U_2}{U_1}$ est égal au quotient des nombres de spires $\dfrac{N_2}{N_1}$.

> **📐 Formule**
>
> Le **rapport de transformation** $k$ est :
> $$k = \dfrac{U_2}{U_1} = \dfrac{N_2}{N_1}$$

> **📐 Abaisseur ou élévateur**
>
> - Si $k < 1$ ($N_2 < N_1$) : le transformateur est **abaisseur** de tension (chargeur de téléphone).
> - Si $k > 1$ ($N_2 > N_1$) : il est **élévateur** de tension (sortie d’une centrale électrique, pour le transport).

## II. Le redresseur

### 1. Rôle

> **📘 Définition**
>
> Un **redresseur** transforme une tension **alternative** en une tension **redressée** : elle ne change plus de signe.

### 2. Constitution : la diode

Un redresseur est composé d’une ou de plusieurs **diodes**. Une diode est un dipôle qui ne laisse passer le courant **que dans un seul sens** (le sens passant).

{{fig:diode|Symbole de la diode : le courant passe dans le sens de la flèche}}

### 3. Expérience

En plaçant un redresseur entre une source alternative et l’oscilloscope, on observe que **toute la courbe est d’un seul côté** de l’axe horizontal :

{{fig:tension-redressee|Tension redressée (simple alternance)}}

> **💡 Le chargeur, un adaptateur complet**
>
> Un chargeur de téléphone ou de batterie associe :
> 1. un **transformateur** abaisseur ($220$ V → quelques volts) ;
> 2. un **redresseur** (alternatif → redressé) ;
> 3. un dispositif de filtrage qui rend la tension pratiquement continue.

## À retenir

> **🎯 L’essentiel**
>
> - Transformateur : $k = \dfrac{U_2}{U_1} = \dfrac{N_2}{N_1}$ ; $k < 1$ abaisseur, $k > 1$ élévateur ; alternatif seulement, fréquence inchangée.
> - Redresseur : alternatif → redressé, grâce aux diodes.

## Exercices

#### Exercice 1

Un transformateur porte les inscriptions : primaire $220$ V, secondaire $6$ V.
a) Calcule son rapport de transformation.
b) Le secondaire comporte $300$ spires. Calcule le nombre de spires du primaire.

#### Solution

a) $$k = \dfrac{U_2}{U_1} = \dfrac{6}{220} \approx 0{,}027$$ ($k < 1$ : abaisseur).
b) $$\dfrac{N_2}{N_1} = \dfrac{U_2}{U_1} \;\Rightarrow\; N_1 = N_2 \times \dfrac{U_1}{U_2} = 300 \times \dfrac{220}{6} = 11\,000 \text{ spires}$$

#### Exercice 2

Un transformateur possède $400$ spires au primaire et $2000$ spires au secondaire.
a) Est-il élévateur ou abaisseur ?
b) Quelle tension délivre-t-il si la tension d’entrée est $220$ V ?

#### Solution

a) $k = \dfrac{2000}{400} = 5 > 1$ : il est **élévateur**.
b) $U_2 = k \times U_1 = 5 \times 220 = 1100$ V.

#### Exercice 3

Pourquoi ne peut-on pas utiliser un transformateur avec une pile ?

#### Solution

Une pile délivre une tension **continue**. Or un transformateur ne fonctionne **qu’en tension alternative** : avec une pile, il ne délivre aucune tension au secondaire.
