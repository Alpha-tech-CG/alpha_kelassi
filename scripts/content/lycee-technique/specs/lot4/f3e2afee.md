## I. Primitives

### 1. Définition et théorèmes

> **📘 Définition**
>
> Soit $f$ une fonction continue sur un intervalle $I$. Une fonction $F$ dérivable sur $I$ est une **primitive** de $f$ sur $I$ si, pour tout $x$ de $I$, $F'(x) = f(x)$.

> **✏️ Exemple**
>
> $F(x) = x^{3} + 3x^{2} - 5x + 20$ est une primitive de $f(x) = 3x^{2} + 6x - 5$ sur $\mathbb{R}$, car $F'(x) = 3x^{2} + 6x - 5 = f(x)$.

> **🏛️ Théorèmes**
>
> 1. Toute fonction continue sur un intervalle $I$ admet des primitives sur $I$.
> 2. Si $F$ est une primitive de $f$ sur $I$, les autres primitives sont les fonctions $x \mapsto F(x) + C$, $C$ réel.
> 3. Pour tout $x_0$ de $I$ et tout réel $y_0$, il existe **une seule** primitive $F$ de $f$ telle que $F(x_0) = y_0$.

### 2. Primitives usuelles

| Fonction $f$ | Primitive $F$ ($C$ réel) |
|---|---|
| $a$ (constante) | $ax + C$ |
| $x^{n}$ ($n \neq -1$) | $\dfrac{x^{n+1}}{n + 1} + C$ |
| $\dfrac{1}{x^{n}}$ ($n \neq 1$) | $-\dfrac{1}{(n - 1)\,x^{n-1}} + C$ |
| $(ax + b)^{n}$ ($n \neq -1$) | $\dfrac{(ax + b)^{n+1}}{a\,(n + 1)} + C$ |
| $U'\,U^{n}$ ($n \neq -1$) | $\dfrac{U^{n+1}}{n + 1} + C$ |
| $\dfrac{U'}{U^{n}}$ ($n \neq 1$) | $-\dfrac{1}{(n - 1)\,U^{n-1}} + C$ |
| $\dfrac{U'}{\sqrt{U}}$ | $2\sqrt{U} + C$ |
| $\dfrac{U'}{U}$ | $\ln\lvert U \rvert + C$ |
| $U'\,e^{U}$ | $e^{U} + C$ |
| $\cos(ax + b)$ | $\dfrac{1}{a}\sin(ax + b) + C$ |
| $\sin(ax + b)$ | $-\dfrac{1}{a}\cos(ax + b) + C$ |
| $1 + \tan^{2} x = \dfrac{1}{\cos^{2} x}$ | $\tan x + C$ |

**Exercice 1.** Trouver les primitives de $f(x) = 4x^{3} - 6x^{2} + 4x + 19$, puis de $g(x) = \dfrac{1}{2}x^{4} + 5x^{3} - 4x^{2} + x + 1$.

**Exercice 2.** Trouver toutes les primitives de $f(x) = 3x^{2} + 2x + 4$, puis celle qui vaut 8 en $x = -2$.

> **✏️ Réponses**
>
> 1. $F(x) = x^{4} - 2x^{3} + 2x^{2} + 19x + C$ ; $G(x) = \dfrac{x^{5}}{10} + \dfrac{5x^{4}}{4} - \dfrac{4x^{3}}{3} + \dfrac{x^{2}}{2} + x + C$.
> 2. $F(x) = x^{3} + x^{2} + 4x + C$ ; $F(-2) = -12 + C = 8$, donc $C = 20$.

## II. Intégrale d'une fonction continue

### 1. Définition

> **📘 Définition**
>
> Soit $f$ continue sur $[a\,;b]$ et $F$ une primitive de $f$. L'**intégrale** de $f$ sur $[a\,;b]$ est
>
> $$\int_a^b f(x)\,dx = \Big[F(x)\Big]_a^b = F(b) - F(a)$$

### 2. Propriétés

Soient $f$ et $g$ continues sur un intervalle $I$, et $a$, $b$, $c$ des éléments de $I$.

> **🏛️ Propriétés**
>
> - $\displaystyle\int_b^a f(x)\,dx = -\int_a^b f(x)\,dx$ et $\displaystyle\int_a^a f(x)\,dx = 0$.
> - **Linéarité** : $\displaystyle\int_a^b k\,f(x)\,dx = k\int_a^b f(x)\,dx$ et $\displaystyle\int_a^b (f + g)(x)\,dx = \int_a^b f(x)\,dx + \int_a^b g(x)\,dx$.
> - **Relation de Chasles** : $\displaystyle\int_a^b f(x)\,dx + \int_b^c f(x)\,dx = \int_a^c f(x)\,dx$.
> - **Positivité** ($a \leq b$) : si $f \geq 0$ sur $[a\,;b]$, alors $\displaystyle\int_a^b f(x)\,dx \geq 0$ ; si $f \leq g$, alors $\displaystyle\int_a^b f \leq \int_a^b g$ ; et $\left|\displaystyle\int_a^b f(x)\,dx\right| \leq \displaystyle\int_a^b |f(x)|\,dx$.
> - **Inégalité de la moyenne** : si $m \leq f(x) \leq M$ sur $[a\,;b]$, alors $m(b - a) \leq \displaystyle\int_a^b f(x)\,dx \leq M(b - a)$. Le réel $\dfrac{1}{b - a}\displaystyle\int_a^b f(x)\,dx$ est la **valeur moyenne** de $f$ sur $[a\,;b]$.
> - **Parité** (sur un intervalle $[-a\,;a]$) : si $f$ est paire, $\displaystyle\int_{-a}^{a} f(x)\,dx = 2\int_0^a f(x)\,dx$ ; si $f$ est impaire, $\displaystyle\int_{-a}^{a} f(x)\,dx = 0$.

> **✏️ Exemples**
>
> $\displaystyle\int_{-\pi/2}^{\pi/2} \cos 3x\,dx = 2\int_0^{\pi/2} \cos 3x\,dx$ (fonction paire) et $\displaystyle\int_{-\pi}^{\pi} \sin x\,dx = 0$ (fonction impaire).

### 3. Méthodes d'intégration

#### a) Intégration par parties

> **📐 Formule**
>
> Si $U$ et $V$ sont dérivables sur $I$, de dérivées continues :
>
> $$\int_a^b U(x)\,V'(x)\,dx = \Big[U(x)\,V(x)\Big]_a^b - \int_a^b U'(x)\,V(x)\,dx$$

> **✏️ Exemple 1** — $I_1 = \displaystyle\int_1^e x\ln x\,dx$
>
> On pose $U = \ln x$ et $V' = x$, donc $U' = \dfrac{1}{x}$ et $V = \dfrac{x^{2}}{2}$ :
>
> $$I_1 = \left[\frac{x^{2}}{2}\ln x\right]_1^e - \int_1^e \frac{x}{2}\,dx = \frac{e^{2}}{2} - \left[\frac{x^{2}}{4}\right]_1^e = \frac{e^{2}}{2} - \frac{e^{2} - 1}{4} = \frac{e^{2} + 1}{4}$$

> **✏️ Exemple 2** — $I_2 = \displaystyle\int_0^1 (-2x + 3)\,e^{-2x}\,dx$
>
> On pose $U = -2x + 3$ et $V' = e^{-2x}$, donc $U' = -2$ et $V = -\dfrac{1}{2}e^{-2x}$ :
>
> $$I_2 = \left[-\frac{1}{2}(-2x + 3)\,e^{-2x}\right]_0^1 - \int_0^1 e^{-2x}\,dx = \left(-\frac{e^{-2}}{2} + \frac{3}{2}\right) - \left(\frac{1}{2} - \frac{e^{-2}}{2}\right) = 1$$

#### b) Reconnaître une forme $U'U^{n}$, $\dfrac{U'}{U}$ ou $U'e^{U}$

> **✏️ Exemples**
>
> - $\dfrac{x^{2}}{x^{3} + 2} = \dfrac{1}{3} \times \dfrac{3x^{2}}{x^{3} + 2}$ a pour primitive $\dfrac{1}{3}\ln\lvert x^{3} + 2 \rvert + C$.
> - $\dfrac{x}{x^{2} + 1}$ a pour primitive $\dfrac{1}{2}\ln(x^{2} + 1) + C$, donc $\displaystyle\int_0^1 \frac{x}{x^{2} + 1}\,dx = \frac{\ln 2}{2}$.
> - $(x + 2)\,e^{x^{2} + 4x + 3} = \dfrac{1}{2}(2x + 4)\,e^{x^{2} + 4x + 3}$ a pour primitive $\dfrac{1}{2}e^{x^{2} + 4x + 3} + C$.

#### c) Intégration par décomposition

> **✏️ Exemple 1**
>
> Pour $x \neq -3$ : $\dfrac{2x + 4}{x + 3} = 2 - \dfrac{2}{x + 3}$ ($a = 2$, $b = -2$). Donc
>
> $$\int_1^2 \frac{2x + 4}{x + 3}\,dx = \Big[2x - 2\ln(x + 3)\Big]_1^2 = 2 - 2\ln\frac{5}{4}$$

> **✏️ Exemple 2**
>
> $\dfrac{1}{x(x^{2} + 1)} = \dfrac{a}{x} + \dfrac{bx + c}{x^{2} + 1}$ : en réduisant au même dénominateur, $1 = a(x^{2} + 1) + (bx + c)\,x$, d'où $a = 1$, $b = -1$, $c = 0$. Donc
>
> $$\int_1^3 \frac{dx}{x(x^{2} + 1)} = \left[\ln x - \frac{1}{2}\ln(x^{2} + 1)\right]_1^3 = \ln 3 - \frac{1}{2}\ln 5$$

## III. Application au calcul d'aires

> **📐 Aires** (en unités d'aire, $a < b$)
>
> - Courbe $(C_f)$ **au-dessus** de l'axe des abscisses sur $[a\,;b]$ : $\mathcal{A} = \displaystyle\int_a^b f(x)\,dx$.
> - Courbe **en dessous** de l'axe : $\mathcal{A} = -\displaystyle\int_a^b f(x)\,dx$.
> - Entre $(C_f)$ et une droite $(D) : y = mx + p$ (par exemple une asymptote) : $\mathcal{A} = \displaystyle\int_a^b \big|f(x) - (mx + p)\big|\,dx$, soit $\displaystyle\int_a^b \big(f(x) - (mx + p)\big)\,dx$ si la courbe est au-dessus de la droite.
> - Entre deux courbes, $(C_f)$ au-dessus de $(C_g)$ : $\mathcal{A} = \displaystyle\int_a^b \big(f(x) - g(x)\big)\,dx$.

> **💡 L'unité d'aire**
>
> Dans un repère orthonormé d'unité 1 cm, 1 u.a. = 1 cm² ; d'unité 2 cm, 1 u.a. = 2 cm × 2 cm = 4 cm².

## IV. Exercices d'entraînement

1. Soit $f(x) = \dfrac{1}{2}x + \ln(x - 1)$ sur $]1\,;+\infty[$. Calculer $f'(x)$, puis en déduire $I = \displaystyle\int_2^3 \frac{x + 1}{4(x - 1)}\,dx$.
2. On pose $I = \displaystyle\int_0^{\pi/2} (e^{x}\cos x)^{2}\,dx$ et $J = \displaystyle\int_0^{\pi/2} (e^{x}\sin x)^{2}\,dx$. Calculer $I + J$. Soit $f(x) = \dfrac{1}{4}e^{2x}(\cos 2x + \sin 2x)$ : calculer $f'(x)$, en déduire $I - J$, puis $I$ et $J$.
3. On pose $A = \displaystyle\int_0^{\pi/2} x^{2}\cos^{2} x\,dx$ et $B = \displaystyle\int_0^{\pi/2} x^{2}\sin^{2} x\,dx$. Calculer $A + B$ et $A - B$, puis $A$ et $B$.
4. On pose $I_n = \displaystyle\int_0^1 x^{n}e^{x}\,dx$ ($n \in \mathbb{N}$). Calculer $I_0$ et $I_1$, établir une relation entre $I_{n+1}$ et $I_n$, puis en déduire $I_5$.
5. On pose $I_n = \displaystyle\int_0^1 x^{n}\sqrt{1 - x}\,dx$. Démontrer que $(2n + 5)\,I_{n+1} = 2(n + 1)\,I_n$.
6. On pose $I = \displaystyle\int_0^{\pi/2} \frac{\cos x}{1 + 2\sin x}\,dx$, $J = \displaystyle\int_0^{\pi/2} \frac{\sin 2x}{1 + 2\sin x}\,dx$ et $K = I + J$. Calculer $K$, puis $I$ et $J$.
7. Soit $f(x) = \dfrac{5x^{4} + x^{2} + 3}{x^{2}}$. Montrer que pour $x \neq 0$, $f(x) = 5x^{2} + 1 + \dfrac{3}{x^{2}}$, puis déterminer la primitive de $f$ sur $]0\,;+\infty[$ qui s'annule en 2.
8. Calculer $I_1 = \displaystyle\int_0^1 \frac{x}{1 + x^{2}}\,dx$. Soit $I_2 = \displaystyle\int_0^1 \frac{x^{3}}{1 + x^{2}}\,dx$ : calculer $I_1 + I_2$, puis $I_2$.
9. On pose $I = \displaystyle\int_0^{\pi/2} \cos^{4} x\,dx$, $J = \displaystyle\int_0^{\pi/2} \sin^{4} x\,dx$ et $K = \displaystyle\int_0^{\pi/2} 2\sin^{2} x\cos^{2} x\,dx$. Calculer $I - J$ et $I + J + K$ ; exprimer $\cos 4x$ en fonction de $\cos x$ et $\sin x$ ; en déduire $I + J - 3K$, puis $I$, $J$ et $K$.
10. On pose $I_n = \displaystyle\int_{-1}^{1} (x^{2} - 1)^{n}\,dx$. Montrer que $I_n = -\dfrac{2n}{2n + 1}\,I_{n-1}$.
11. Soit $f(x) = (x - 3)\,e^{x}$. Déterminer $a$ et $b$ pour que $F(x) = (ax + b)\,e^{x}$ soit une primitive de $f$, puis calculer $\displaystyle\int_0^3 f(x)\,dx$.
12. On pose $I_n = \displaystyle\int_0^{\pi/2} x^{n}\sin x\,dx$. Calculer $I_0$ et $I_1$, puis établir une relation entre $I_n$ et $I_{n-2}$.

> **✏️ Quelques réponses**
>
> 1. $f'(x) = \dfrac{x + 1}{2(x - 1)}$, donc $I = \dfrac{1}{2}\big[f(3) - f(2)\big] = \dfrac{1}{4} + \dfrac{\ln 2}{2}$.
> 4. $I_0 = e - 1$, $I_1 = 1$ et $I_{n+1} = e - (n + 1)\,I_n$.
> 6. $K = \displaystyle\int_0^{\pi/2} \cos x\,dx = 1$ ; $I = \dfrac{1}{2}\ln 3$ ; $J = 1 - \dfrac{1}{2}\ln 3$.
> 8. $I_1 = \dfrac{\ln 2}{2}$ ; $I_1 + I_2 = \displaystyle\int_0^1 x\,dx = \dfrac{1}{2}$, donc $I_2 = \dfrac{1 - \ln 2}{2}$.
> 9. $I - J = 0$, $I + J + K = \dfrac{\pi}{2}$, $I + J - 3K = 0$ ; d'où $K = \dfrac{\pi}{8}$ et $I = J = \dfrac{3\pi}{16}$.
> 11. $a = 1$, $b = -4$ ; $\displaystyle\int_0^3 f(x)\,dx = \Big[(x - 4)\,e^{x}\Big]_0^3 = 4 - e^{3}$.
