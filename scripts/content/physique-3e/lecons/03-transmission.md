<!-- chapter: Transmission d’une force et d’une puissance -->
# Transmission d’une force et d’une puissance

## I. La transmission dans une bicyclette

### 1. Organes de transmission

Une bicyclette transmet le mouvement des pédales à la roue arrière grâce à :
- l’**ensemble pédalier** (entrée) : pédales, manivelles, plateau(x) et éventuellement dérailleur avant ;
- la **chaîne** ;
- l’**ensemble roue arrière** (sortie) : roue libre ou pignon(s) et éventuellement dérailleur arrière.

{{fig:bicyclette|Le plateau (Zₑ dents) entraîne le pignon (Zₛ dents) par la chaîne}}

### 2. Loi de transmission du mouvement

La chaîne fait passer autant de dents sur le plateau que sur le pignon.

> **📐 Loi de transmission**
>
> $$N_e \times Z_e = N_s \times Z_s \qquad \text{soit} \qquad \dfrac{N_s}{N_e} = \dfrac{Z_e}{Z_s}$$
> - $N_e$ : vitesse de rotation du pédalier ; $Z_e$ : nombre de dents du plateau ;
> - $N_s$ : vitesse de rotation de la roue arrière ; $Z_s$ : nombre de dents du pignon.

### 3. Rapport de transmission (braquet)

> **📘 Définition**
>
> Le **braquet** (ou rapport de transmission) est le quotient du nombre de dents du plateau par celui du pignon :
> $$k = \dfrac{Z_e}{Z_s}$$

> **✏ Exemple**
>
> Plateau de $48$ dents, pignon de $16$ dents : $k = \dfrac{48}{16} = 3$. Quand le cycliste fait $1$ tour de pédalier, la roue arrière fait $3$ tours.

### 4. Transmission des efforts

> **📐 Formule**
>
> Le couple de sortie $C_s$ (sur la roue arrière) est égal au couple d’entrée $C_e$ (sur le pédalier) divisé par le braquet :
> $$C_s = \dfrac{C_e}{k}$$

> **💡 Rôle du dérailleur**
>
> En changeant de braquet, le cycliste adapte son **effort** et sa **vitesse** au parcours : petit braquet pour monter une côte (moins d’effort, moins vite), grand braquet sur le plat ou en descente.

## II. Les machines simples : la poulie

> **📘 Définition**
>
> Une **poulie** est une roue dont le pourtour est creusé d’une **gorge**. Une corde ou un câble passe dans la gorge pour soulever des charges. Elle comprend aussi un **axe de rotation**, une **chape** et souvent un **crochet**.

On note :
- $\vec F_e$ : la **force d’entrée** (exercée par l’utilisateur) ;
- $\vec F_s$ : la **force de sortie** (exercée par la corde sur la charge) ;
- $\vec P$ : le **poids** de la charge.

### 1. Poulie fixe

{{fig:poulie-fixe|Poulie fixe : elle change seulement la direction de la force}}

> **📐 Condition d’équilibre**
>
> À l’équilibre (ou en mouvement régulier), avec $F_s = P$ et $L_s = h$ :
> $$F_e = F_s = P \qquad L_e = L_s$$

La poulie fixe ne réduit pas l’effort : elle permet de **tirer vers le bas** pour soulever, ce qui est plus commode.

### 2. Poulie mobile

{{fig:poulie-mobile|Poulie mobile : la charge est portée par deux brins de corde}}

> **📐 Condition d’équilibre**
>
> La charge est soutenue par deux brins de corde :
> $$F_e = \dfrac{P}{2} \qquad L_e = 2\, L_s$$

On divise l’effort par $2$, mais il faut tirer **deux fois plus** de corde.

## III. Travail, puissance et rendement d’une machine

> **📐 Travaux d’entrée et de sortie**
>
> - Travail d’entrée (fourni par l’utilisateur) : $W_e = F_e \times L_e$
> - Travail de sortie (reçu par la charge) : $W_s = F_s \times L_s = P \times h$

> **📐 Puissances**
>
> Les deux travaux s’effectuent pendant la même durée $t$ :
> $$P_e = \dfrac{W_e}{t} \qquad P_s = \dfrac{W_s}{t}$$

> **📘 Rendement**
>
> Le **rendement** $r$ d’une machine est le quotient du travail (ou de la puissance) de sortie par le travail (ou la puissance) d’entrée :
> $$r = \dfrac{W_s}{W_e} = \dfrac{P_s}{P_e}$$

> **⚠ Attention**
>
> Le rendement **n’a pas d’unité** et il est toujours **inférieur à 1** (ou à $100\,\%$) à cause des **frottements**.

**Autres machines simples :** le treuil, la poulie à deux gorges, le palan (plusieurs poulies), le levier.

## À retenir

> **🎯 L’essentiel**
>
> - Bicyclette : $N_e Z_e = N_s Z_s$ ; braquet $k = \dfrac{Z_e}{Z_s}$ ; $C_s = \dfrac{C_e}{k}$.
> - Poulie fixe : $F_e = P$. Poulie mobile : $F_e = \dfrac{P}{2}$ et $L_e = 2L_s$.
> - Rendement : $r = \dfrac{W_s}{W_e} < 1$.

## Exercices

#### Exercice 1

Un vélo a un plateau de $44$ dents et un pignon de $11$ dents. Le cycliste pédale à $1{,}5$ tr/s.
a) Calcule le braquet. b) Calcule la vitesse de rotation de la roue arrière.

#### Solution

a) $k = \dfrac{Z_e}{Z_s} = \dfrac{44}{11} = 4$.
b) $N_s = N_e \times \dfrac{Z_e}{Z_s} = 1{,}5 \times 4 = 6$ tr/s.

#### Exercice 2

On soulève une charge de masse $50$ kg à $3$ m de hauteur ($g = 10$ N/kg).
a) Quelle force faut-il exercer avec une poulie fixe ? avec une poulie mobile ?
b) Quelle longueur de corde faut-il tirer dans chaque cas ?

#### Solution

$P = m g = 50 \times 10 = 500$ N.
a) Poulie fixe : $F_e = P = 500$ N. Poulie mobile : $F_e = \dfrac{P}{2} = 250$ N.
b) Poulie fixe : $L_e = 3$ m. Poulie mobile : $L_e = 2 \times 3 = 6$ m.

#### Exercice 3

Un ouvrier fournit un travail de $1200$ J pour monter une charge ; le travail utile reçu par la charge est de $1000$ J. Calcule le rendement de la machine.

#### Solution

$$r = \dfrac{W_s}{W_e} = \dfrac{1000}{1200} \approx 0{,}83 \quad \text{soit environ } 83\,\%$$
