<!-- chapter: Puissance et énergie électrique -->
# Puissance et énergie électrique

## I. Caractéristiques nominales d’un appareil

Sur une lampe, on peut lire par exemple : **220 V – 60 W**.
- $220$ V est la **tension nominale** : la tension normale d’utilisation.
- $60$ W est la **puissance nominale** : la puissance reçue par la lampe quand elle fonctionne normalement.

> **⚠ Attention**
>
> Si la tension fournie est **supérieure** à la tension nominale, l’appareil risque d’être **détérioré** ; si elle est **inférieure**, il fonctionne mal (la lampe éclaire faiblement).

> **📘 Définition**
>
> La **puissance nominale** d’un appareil est la puissance électrique qu’il consomme lorsqu’il est soumis à sa tension nominale. Elle s’exprime en **watts** (W).

## II. Puissance consommée par un appareil

### 1. Expérience

On alimente une lampe **12 V – 21 W** sous sa tension nominale et on mesure l’intensité.

{{fig:puissance-montage|Mesure simultanée de U (voltmètre) et de I (ampèremètre en série)}}

| Puissance inscrite | Tension $U$ | Intensité $I$ | Produit $U \times I$ |
|---|---|---|---|
| $21$ W | $12$ V | $1{,}75$ A | $12 \times 1{,}75 = 21$ W |

**Constat.** Le produit $U \times I$ est égal à la puissance nominale.

> **📐 Formule**
>
> En courant continu, la puissance consommée par un appareil est :
> $$P = U \times I$$
> $P$ en watts (W), $U$ en volts (V), $I$ en ampères (A).

### 2. Puissance consommée dans une installation

> **📐 Formule**
>
> La puissance totale consommée dans une installation est la **somme** des puissances des appareils qui fonctionnent en même temps :
> $$P = P_1 + P_2 + P_3 + \dots + P_n$$

Le **disjoncteur** coupe le courant si cette puissance totale dépasse la puissance souscrite.

## III. Énergie électrique

### 1. Énergie consommée par un appareil

> **📐 Formule**
>
> L’énergie $E$ consommée par un appareil est le produit de sa puissance $P$ par la durée $t$ de fonctionnement :
> $$E = P \times t$$
> - $P$ en W et $t$ en s : $E$ en **joules** (J) ;
> - $P$ en W et $t$ en h : $E$ en **wattheures** (Wh).

> **📐 Conversions**
>
> $$1 \text{ Wh} = 1 \text{ W} \times 3600 \text{ s} = 3600 \text{ J} \qquad 1 \text{ kWh} = 1000 \text{ Wh} = 3{,}6 \times 10^6 \text{ J}$$

### 2. Énergie consommée par un appareil de chauffage

Dans un appareil de chauffage (chauffe-eau, thermoplongeur, fer à repasser…), toute l’énergie électrique est transformée en **chaleur**.

> **📐 Formule**
>
> La quantité de chaleur nécessaire pour chauffer une masse $m$ d’un corps de la température $\theta_1$ à la température $\theta_2$ est :
> $$Q = E = m \times c \times (\theta_2 - \theta_1)$$
> $m$ en kg, $\theta$ en °C, $Q$ en J ; $c$ est la **capacité thermique massique** (pour l’eau : $c = 4180$ J/kg/°C).

### 3. Énergie consommée dans une installation : le compteur

Le **compteur électrique** mesure l’énergie totale consommée.

> **📐 Formule**
>
> $$E = C \times n$$
> $C$ : constante du compteur (en Wh/tr) ; $n$ : nombre de tours du disque ; $E$ en Wh.

## À retenir

> **🎯 L’essentiel**
>
> - $P = U \times I$ ; dans une installation, les puissances s’additionnent.
> - $E = P \times t$ ; $1$ Wh $= 3600$ J ; $1$ kWh $= 1000$ Wh.
> - Chauffage : $Q = m c (\theta_2 - \theta_1)$. Compteur : $E = C n$.

## Exercices

#### Exercice 1

Un fer à repasser porte l’inscription **220 V – 1000 W**. Il fonctionne pendant $2$ h.
a) Calcule l’intensité du courant qui le traverse.
b) Calcule l’énergie consommée en kWh puis en joules.

#### Solution

a) $$I = \dfrac{P}{U} = \dfrac{1000}{220} \approx 4{,}55 \text{ A}$$
b) $$E = P \times t = 1000 \times 2 = 2000 \text{ Wh} = 2 \text{ kWh}$$
En joules : $E = 2 \times 3{,}6 \times 10^6 = 7{,}2 \times 10^6$ J.

#### Exercice 2

Une maison utilise en même temps un téléviseur de $100$ W, un réfrigérateur de $150$ W et $5$ lampes de $60$ W. Calcule la puissance totale consommée.

#### Solution

$$P = 100 + 150 + 5 \times 60 = 550 \text{ W}$$

#### Exercice 3

On veut chauffer $2$ kg d’eau de $20\,^\circ\text{C}$ à $100\,^\circ\text{C}$ ($c = 4180$ J/kg/°C). Calcule l’énergie nécessaire, puis la durée de chauffe avec un thermoplongeur de $1000$ W.

#### Solution

$$Q = m c (\theta_2 - \theta_1) = 2 \times 4180 \times 80 = 668\,800 \text{ J}$$
$$t = \dfrac{E}{P} = \dfrac{668\,800}{1000} \approx 669 \text{ s} \approx 11 \text{ min}$$

#### Exercice 4

Le disque d’un compteur de constante $C = 2$ Wh/tr effectue $500$ tours. Calcule l’énergie consommée.

#### Solution

$$E = C \times n = 2 \times 500 = 1000 \text{ Wh} = 1 \text{ kWh}$$
