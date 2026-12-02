<!-- chapter: Travail et puissance mécaniques -->
# Travail et puissance mécaniques

## I. Travail d’une force

### 1. Notion de travail

**Observations.** Un enfant tire son jouet avec une corde : le jouet avance. Une grue soulève une charge : la charge monte. Dans les deux cas, le point d’application de la force **se déplace**.

> **📘 Définition**
>
> Une force **travaille** lorsque son point d’application **se déplace**. Le travail dépend à la fois de l’**intensité de la force** et de la **longueur du déplacement**.

### 2. Travail d’une force constante sur un déplacement rectiligne

{{fig:travail-translation|La force F déplace le chariot de A à B}}

> **📐 Formule**
>
> Lorsque la force $\vec F$ a la même direction que le déplacement, son travail est :
> $$W = F \times L$$
> - $W$ : travail en **joules** (J) ;
> - $F$ : intensité de la force en newtons (N) ;
> - $L$ : longueur du déplacement en mètres (m).
>
> $1 \text{ kJ} = 1000 \text{ J}$.

### 3. Travail du poids d’un corps

{{fig:travail-poids|Le corps de poids P descend d’une hauteur h}}

> **📐 Formule**
>
> Quand un corps de masse $m$ descend (ou monte) d’une hauteur $h$, le travail de son poids est :
> $$W = P \times h = m \times g \times h$$
> $m$ en kg, $g$ en N/kg (on prend souvent $g = 10$ N/kg), $h$ en m, $W$ en J.

> **💡 Travail moteur, travail résistant**
>
> - Le travail est **moteur** lorsque la force **favorise** le déplacement (le poids d’un objet qui tombe).
> - Il est **résistant** lorsque la force **s’oppose** au déplacement (le poids d’une charge qu’on soulève, les frottements).

## II. Travail d’une force dans une rotation

### 1. Moment d’une force par rapport à un axe

{{fig:moment-force|Force F perpendiculaire au rayon R, à la distance R de l’axe (Δ)}}

> **📐 Formule**
>
> Le **moment** d’une force $\vec F$ perpendiculaire au rayon, appliquée à la distance $R$ de l’axe $(\Delta)$, est :
> $$\mathcal{M}_{F/\Delta} = F \times R$$
> $F$ en N, $R$ en m, $\mathcal{M}$ en **newton-mètre** (N·m).

Plus la force est appliquée loin de l’axe, plus son effet de rotation est grand : c’est pourquoi on pousse une porte loin de ses charnières.

### 2. Travail dans une rotation

Pendant $n$ tours, le point d’application parcourt $L = 2\pi R n$. Donc $W = F \times 2\pi R n = 2\pi n \times (F \times R)$.

> **📐 Formule**
>
> $$W = 2\pi\, n\, \mathcal{M}$$
> $n$ en tours, $\mathcal{M}$ en N·m, $W$ en J. Lorsque le moment est celui d’un **couple** de forces $C$, on écrit $W = 2\pi n C$.

## III. Puissance mécanique

**Observation.** Deux hommes transportent la même charge de $150$ kg sur $20$ m. Ils fournissent le même travail, mais celui qui va le plus vite est **plus puissant**.

> **📘 Définition**
>
> La **puissance** mesure la **rapidité** avec laquelle un travail est effectué.

> **📐 Formules**
>
> - Dans tous les cas : $$P = \dfrac{W}{t}$$
> - Dans une **translation** à la vitesse $v$ : $$P = F \times v$$
> - Dans une **rotation** à la vitesse $N$ (tr/s) avec un couple $C$ : $$P = 2\pi N C$$
>
> $P$ en **watts** (W), $W$ en J, $t$ en s, $v$ en m/s.

> **📐 Multiples du watt**
>
> $$1 \text{ kW} = 10^3 \text{ W} \qquad 1 \text{ MW} = 10^6 \text{ W}$$

## À retenir

> **🎯 L’essentiel**
>
> - $W = F \times L$ ; travail du poids : $W = mgh$.
> - Moment : $\mathcal{M} = F \times R$ ; en rotation : $W = 2\pi n \mathcal{M}$.
> - $P = \dfrac{W}{t} = F v = 2\pi N C$.
> - Unités : joule (J), newton-mètre (N·m), watt (W).

## Exercices

#### Exercice 1

Un ouvrier pousse une brouette avec une force de $50$ N sur $20$ m en $40$ s. Calcule le travail effectué puis la puissance développée.

#### Solution

$$W = F \times L = 50 \times 20 = 1000 \text{ J}$$
$$P = \dfrac{W}{t} = \dfrac{1000}{40} = 25 \text{ W}$$

#### Exercice 2

Une grue soulève une charge de masse $200$ kg à une hauteur de $15$ m. Calcule le travail du poids de la charge. Est-il moteur ou résistant ? ($g = 10$ N/kg)

#### Solution

$$W = m g h = 200 \times 10 \times 15 = 30\,000 \text{ J} = 30 \text{ kJ}$$
La charge **monte** : le poids s’oppose au déplacement, son travail est **résistant**.

#### Exercice 3

On applique une force de $20$ N perpendiculairement à une manivelle de longueur $0{,}3$ m. Calcule le moment de la force, puis le travail effectué en $10$ tours.

#### Solution

$$\mathcal{M} = F \times R = 20 \times 0{,}3 = 6 \text{ N·m}$$
$$W = 2\pi n \mathcal{M} = 2 \times 3{,}14 \times 10 \times 6 = 376{,}8 \text{ J}$$

#### Exercice 4

Une voiture avance à $20$ m/s ; la force motrice vaut $1500$ N. Calcule la puissance du moteur en kW.

#### Solution

$$P = F \times v = 1500 \times 20 = 30\,000 \text{ W} = 30 \text{ kW}$$
