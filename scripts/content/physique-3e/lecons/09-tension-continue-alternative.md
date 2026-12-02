<!-- chapter: Tension continue – tension alternative -->
# Tension continue – tension alternative

On visualise une tension en reliant le générateur à un **oscilloscope** : l’écran trace la tension $U$ en fonction du temps $t$.

## I. La tension continue

{{fig:tension-continue|Tension continue : une droite horizontale}}

**Observation.** Avec une **pile** (générateur de courant continu), la courbe observée est une **droite horizontale**.

> **📘 Définition**
>
> Une **tension continue** garde une **valeur constante** au cours du temps.

## II. La tension alternative

**Observation.** Avec un **alternateur** (générateur de courant alternatif, comme la prise du secteur), la courbe **oscille** : la tension prend alternativement des valeurs **positives** et **négatives**.

> **📘 Définition**
>
> Une **tension alternative** prend alternativement des valeurs positives et négatives. Lorsque la courbe a la forme d’une vague régulière, la tension est dite **sinusoïdale**.

**Production.** La tension alternative est produite par des **alternateurs** : dynamo de bicyclette, alternateurs des centrales électriques.

## III. Caractéristiques d’une tension alternative sinusoïdale

{{fig:tension-alternative|Valeur maximale Uₘ et période T d’une tension sinusoïdale}}

### 1. La période $T$

> **📘 Définition**
>
> La **période** $T$ est la durée d’un motif complet de la courbe (par exemple entre deux sommets consécutifs). Elle s’exprime en **secondes** (s).
>
> Une **alternance** dure une demi-période : $T' = \dfrac{T}{2}$.

> **🧭 Lecture à l’oscilloscope**
>
> $$T = \text{durée de balayage (s/div)} \times \text{nombre de divisions d’un motif}$$

### 2. La fréquence $f$

> **📐 Formule**
>
> La **fréquence** est le nombre de périodes par seconde ; c’est l’inverse de la période :
> $$f = \dfrac{1}{T}$$
> $f$ en **hertz** (Hz), $T$ en secondes. Au Congo, la tension du secteur a une fréquence de $50$ Hz.

### 3. La valeur maximale $U_m$

C’est la valeur de la tension au **sommet** de la courbe (on l’appelle aussi amplitude).

> **🧭 Lecture à l’oscilloscope**
>
> $$U_m = \text{sensibilité verticale (V/div)} \times \text{nombre de divisions}$$

### 4. La valeur efficace $U_{\text{eff}}$

> **📘 Définition**
>
> La **valeur efficace** est la valeur de la tension continue qui produirait les **mêmes effets thermiques** dans le même appareil. C’est elle que mesure un **voltmètre** (position AC) et qui est inscrite sur les appareils ($220$ V).

> **📐 Formule**
>
> Pour une tension sinusoïdale :
> $$U_{\text{eff}} = \dfrac{U_m}{\sqrt{2}} \qquad \text{et de même} \qquad I_{\text{eff}} = \dfrac{I_m}{\sqrt{2}}$$

> **✏ Exemple**
>
> La tension du secteur a pour valeur efficace $220$ V. Sa valeur maximale est $U_m = 220 \times \sqrt{2} \approx 311$ V.

## À retenir

> **🎯 L’essentiel**
>
> - Tension continue : constante. Tension alternative : change de signe.
> - $f = \dfrac{1}{T}$ (Hz) ; $U_{\text{eff}} = \dfrac{U_m}{\sqrt{2}}$.
> - Le voltmètre mesure la valeur **efficace**.

## Exercices

#### Exercice 1

La fréquence d’un courant alternatif est de $40$ Hz. Calcule sa période.

#### Solution

$$T = \dfrac{1}{f} = \dfrac{1}{40} = 0{,}025 \text{ s}$$

#### Exercice 2

On applique à une résistance de $20\ \Omega$ une tension alternative sinusoïdale de valeur maximale $325$ V. Calcule :
a) la tension efficace ; b) l’intensité efficace du courant ; c) l’intensité maximale ; d) la puissance absorbée.

#### Solution

a) $$U_{\text{eff}} = \dfrac{U_m}{\sqrt{2}} = \dfrac{325}{1{,}414} \approx 230 \text{ V}$$
b) $$I_{\text{eff}} = \dfrac{U_{\text{eff}}}{R} = \dfrac{230}{20} = 11{,}5 \text{ A}$$
c) $$I_m = I_{\text{eff}} \times \sqrt{2} = 11{,}5 \times 1{,}414 \approx 16{,}3 \text{ A}$$
d) $$P = U_{\text{eff}} \times I_{\text{eff}} = 230 \times 11{,}5 = 2645 \text{ W}$$

#### Exercice 3

Un courant d’appel téléphonique a une fréquence de $25$ Hz et une intensité efficace de $0{,}4$ A. Calcule sa période et son intensité maximale.

#### Solution

$$T = \dfrac{1}{25} = 0{,}04 \text{ s} \qquad I_m = 0{,}4 \times \sqrt{2} \approx 0{,}57 \text{ A}$$

#### Exercice 4

À l’oscilloscope, un motif complet occupe $4$ divisions avec une durée de balayage de $5$ ms/div, et le sommet est à $3$ divisions avec une sensibilité de $2$ V/div. Calcule $T$, $f$ et $U_m$.

#### Solution

$T = 4 \times 5 = 20$ ms $= 0{,}02$ s ; $f = \dfrac{1}{0{,}02} = 50$ Hz ; $U_m = 3 \times 2 = 6$ V.
