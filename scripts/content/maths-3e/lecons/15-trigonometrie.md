<!-- chapter: Trigonométrie dans le triangle rectangle -->
# Trigonométrie dans le triangle rectangle

La trigonométrie relie les **angles** et les **longueurs** d'un triangle rectangle grâce à trois nombres : le **cosinus**, le **sinus** et la **tangente** d'un angle aigu.

## Côté adjacent, côté opposé, hypoténuse

{{fig:trig-triangle|Par rapport à l'angle en B : [AC] est opposé, [AB] est adjacent}}

Dans un triangle $ABC$ rectangle en $A$, par rapport à l'angle aigu $\widehat{B}$ :
- l'**hypoténuse** est le côté opposé à l'angle droit : $[BC]$ ;
- le côté **opposé** à $\widehat{B}$ est $[AC]$ ;
- le côté **adjacent** à $\widehat{B}$ est $[AB]$.

## Cosinus, sinus et tangente

> **📐 Définitions**
>
> Pour un angle aigu $\widehat{B}$ dans un triangle rectangle :
> $$\cos\widehat{B} = \dfrac{\text{côté adjacent}}{\text{hypoténuse}} = \dfrac{AB}{BC}$$
> $$\sin\widehat{B} = \dfrac{\text{côté opposé}}{\text{hypoténuse}} = \dfrac{AC}{BC}$$
> $$\tan\widehat{B} = \dfrac{\text{côté opposé}}{\text{côté adjacent}} = \dfrac{AC}{AB}$$

> **🧭 Méthode — « CAH-SOH-TOA »**
>
> Pour retenir : **C**osinus = **A**djacent / **H**ypoténuse, **S**inus = **O**pposé / **H**ypoténuse, **T**angente = **O**pposé / **A**djacent.

> **✏ Exemple**
>
> $ABC$ rectangle en $A$, avec $AB = 4$ cm, $AC = 3$ cm et $BC = 5$ cm.
> $$\cos\widehat{B} = \dfrac{4}{5} = 0{,}8 \qquad \sin\widehat{B} = \dfrac{3}{5} = 0{,}6 \qquad \tan\widehat{B} = \dfrac{3}{4} = 0{,}75$$

## Relations fondamentales

> **📐 Formules**
>
> Pour tout angle aigu $x$ :
> $$\cos^2 x + \sin^2 x = 1 \qquad \tan x = \dfrac{\sin x}{\cos x}$$
> ($\cos^2 x$ signifie $(\cos x)^2$.)

> **✏ Exemple**
>
> Si $\cos x = 0{,}6$, alors $\sin^2 x = 1 - 0{,}6^2 = 1 - 0{,}36 = 0{,}64$, donc $\sin x = \sqrt{0{,}64} = 0{,}8$ (car $x$ est aigu, $\sin x > 0$).

## Valeurs remarquables

> **📐 À connaître**
>
> | Angle $x$ | $30^\circ$ | $45^\circ$ | $60^\circ$ |
> |---|---|---|---|
> | $\cos x$ | $\dfrac{\sqrt{3}}{2}$ | $\dfrac{\sqrt{2}}{2}$ | $\dfrac{1}{2}$ |
> | $\sin x$ | $\dfrac{1}{2}$ | $\dfrac{\sqrt{2}}{2}$ | $\dfrac{\sqrt{3}}{2}$ |
> | $\tan x$ | $\dfrac{\sqrt{3}}{3}$ | $1$ | $\sqrt{3}$ |

## À retenir

> **🎯 L'essentiel**
>
> - $\cos = \dfrac{\text{adjacent}}{\text{hypoténuse}}$, $\sin = \dfrac{\text{opposé}}{\text{hypoténuse}}$, $\tan = \dfrac{\text{opposé}}{\text{adjacent}}$.
> - $\cos^2 x + \sin^2 x = 1$ et $\tan x = \dfrac{\sin x}{\cos x}$.
> - Le cosinus et le sinus d'un angle aigu sont toujours compris entre $0$ et $1$.

## Exercices

#### Exercice 1

$ABC$ est rectangle en $A$ avec $AB = 6$ cm, $AC = 8$ cm et $BC = 10$ cm. Calcule $\cos\widehat{B}$, $\sin\widehat{B}$ et $\tan\widehat{B}$.

#### Solution

$$\cos\widehat{B} = \dfrac{AB}{BC} = \dfrac{6}{10} = 0{,}6 \qquad \sin\widehat{B} = \dfrac{AC}{BC} = \dfrac{8}{10} = 0{,}8 \qquad \tan\widehat{B} = \dfrac{AC}{AB} = \dfrac{8}{6} = \dfrac{4}{3}$$

#### Exercice 2

Un angle aigu $x$ vérifie $\sin x = 0{,}28$. Calcule $\cos x$ (valeur exacte puis arrondie au centième).

#### Solution

$$\cos^2 x = 1 - \sin^2 x = 1 - 0{,}28^2 = 1 - 0{,}0784 = 0{,}9216$$
Comme $x$ est aigu, $\cos x = \sqrt{0{,}9216} = 0{,}96$.

#### Exercice 3

$ABC$ est rectangle en $A$. On donne $\widehat{B} = 30^\circ$ et $BC = 8$ cm. Calcule $AB$ et $AC$ (valeurs exactes).

#### Solution

$$\cos 30^\circ = \dfrac{AB}{BC} \;\Longrightarrow\; AB = BC \times \cos 30^\circ = 8 \times \dfrac{\sqrt{3}}{2} = 4\sqrt{3} \text{ cm}$$
$$\sin 30^\circ = \dfrac{AC}{BC} \;\Longrightarrow\; AC = BC \times \sin 30^\circ = 8 \times \dfrac{1}{2} = 4 \text{ cm}$$

#### Exercice 4

Une échelle de $5$ m est appuyée contre un mur. Elle fait un angle de $60^\circ$ avec le sol. À quelle hauteur $h$ le haut de l'échelle touche-t-il le mur ?

#### Solution

L'échelle est l'hypoténuse ($5$ m), la hauteur $h$ est le côté opposé à l'angle de $60^\circ$ :
$$\sin 60^\circ = \dfrac{h}{5} \;\Longrightarrow\; h = 5 \times \sin 60^\circ = 5 \times \dfrac{\sqrt{3}}{2} = \dfrac{5\sqrt{3}}{2} \approx 4{,}33 \text{ m}$$
