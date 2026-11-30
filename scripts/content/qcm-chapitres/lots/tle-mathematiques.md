<!-- QCM de fin de chapitre — Terminales C/D Mathématiques. Format : voir scripts/seed-qcm-chapitres.mjs -->

## 7074138ad6 | bac_c | Mathématiques | Fonctions numériques
? Quel est l'ensemble de définition de $f(x) = \dfrac{1}{x - 3}$ ?
+ $\mathbb{R} \setminus \{3\}$
- $\mathbb{R}$
- $]3\,;\,+\infty[$
- $\mathbb{R} \setminus \{-3\}$
= Le dénominateur ne doit pas s'annuler.
? Quel est l'ensemble de définition de $f(x) = \sqrt{x + 2}$ ?
+ $[-2\,;\,+\infty[$
- $]-2\,;\,+\infty[$
- $\mathbb{R}$
- $]-\infty\,;\,-2]$
= Il faut $x + 2 \geq 0$.
? Que vaut $\displaystyle\lim_{x \to +\infty} \dfrac{3x^2 + 1}{x^2 - 5}$ ?
+ $3$
- $+\infty$
- $0$
- $-\dfrac{1}{5}$
= À l'infini, une fraction rationnelle a la limite du quotient de ses termes de plus haut degré : $\dfrac{3x^2}{x^2} = 3$.
? Laquelle de ces expressions est une forme indéterminée ?
+ $\dfrac{0}{0}$
- $\dfrac{1}{+\infty}$
- $+\infty + \infty$
- $2 \times (+\infty)$
= Les formes indéterminées sont $\infty - \infty$, $0 \times \infty$, $\dfrac{\infty}{\infty}$ et $\dfrac{0}{0}$.
? Que vaut $\displaystyle\lim_{x \to 0} \dfrac{\sin x}{x}$ ?
+ $1$
- $0$
- $+\infty$
- $-1$
= C'est une limite trigonométrique de référence.
? Si $g(x) \leq f(x) \leq h(x)$ et si $g$ et $h$ tendent vers $\ell$, que peut-on dire de $f$ ?
+ $f$ tend aussi vers $\ell$
- $f$ tend vers $0$
- $f$ n'a pas de limite
- $f$ tend vers $+\infty$
= C'est le théorème des gendarmes.
? Que vaut $\displaystyle\lim_{x \to +\infty} \left(\sqrt{x+1} - \sqrt{x}\right)$ ?
+ $0$
- $1$
- $+\infty$
- $\dfrac{1}{2}$
= On multiplie par la quantité conjuguée : $\dfrac{1}{\sqrt{x+1} + \sqrt{x}} \to 0$.
? La droite $x = 2$ est asymptote verticale à la courbe de $f$ si :
+ $\displaystyle\lim_{x \to 2} f(x) = \pm\infty$
- $\displaystyle\lim_{x \to +\infty} f(x) = 2$
- $f(2) = 0$
- $f'(2) = 0$
= Une asymptote horizontale $y = \ell$ correspond à $\displaystyle\lim_{x \to \pm\infty} f(x) = \ell$.
? Quelle est la dérivée de $f(x) = x^3 - 4x$ ?
+ $3x^2 - 4$
- $3x^2 - 4x$
- $x^2 - 4$
- $3x - 4$
= $(x^n)' = n x^{n-1}$.
? Une fonction continue et strictement croissante sur $[a\,;\,b]$, avec $f(a) < 0 < f(b)$, s'annule :
+ Exactement une fois sur $[a\,;\,b]$
- Jamais
- Exactement deux fois
- Une infinité de fois
= C'est une conséquence du théorème des valeurs intermédiaires (bijection).

## 65ee7dd2ca | bac_c | Mathématiques | Fonction logarithme népérien
? Sur quel ensemble la fonction $\ln$ est-elle définie ?
+ $]0\,;\,+\infty[$
- $\mathbb{R}$
- $[0\,;\,+\infty[$
- $]-\infty\,;\,0[$
= Le logarithme n'existe que pour les réels strictement positifs.
? Quelle est la dérivée de $\ln x$ ?
+ $\dfrac{1}{x}$
- $\ln x$
- $x$
- $e^x$
= $\ln$ est la primitive de $\dfrac{1}{x}$ qui s'annule en 1.
? Que vaut $\ln 1$ ?
+ $0$
- $1$
- $e$
- Il n'existe pas
= $\ln 1 = 0$ et $\ln e = 1$.
? À quoi est égal $\ln(ab)$ pour $a > 0$ et $b > 0$ ?
+ $\ln a + \ln b$
- $\ln a \times \ln b$
- $\ln a - \ln b$
- $\dfrac{\ln a}{\ln b}$
= Le logarithme transforme les produits en sommes.
? À quoi est égal $\ln(a^n)$ pour $a > 0$ ?
+ $n \ln a$
- $(\ln a)^n$
- $\ln n + \ln a$
- $\dfrac{\ln a}{n}$
= Par exemple, $\ln 8 = 3 \ln 2$.
? Quel est l'ensemble de définition de $f(x) = \ln(x - 1)$ ?
+ $]1\,;\,+\infty[$
- $[1\,;\,+\infty[$
- $\mathbb{R}$
- $]0\,;\,+\infty[$
= Il faut $x - 1 > 0$.
? Quelle est la dérivée de $\ln(u(x))$ avec $u > 0$ ?
+ $\dfrac{u'(x)}{u(x)}$
- $\dfrac{1}{u(x)}$
- $u'(x) \ln u(x)$
- $\ln u'(x)$
= Par exemple, $(\ln(x^2 + 1))' = \dfrac{2x}{x^2 + 1}$.
? Que vaut $\displaystyle\lim_{x \to 0^+} \ln x$ ?
+ $-\infty$
- $0$
- $+\infty$
- $1$
= La droite $x = 0$ est asymptote verticale.
? Que vaut $\displaystyle\lim_{x \to +\infty} \dfrac{\ln x}{x}$ ?
+ $0$
- $+\infty$
- $1$
- $-\infty$
= À l'infini, $x$ l'emporte sur $\ln x$ (croissances comparées).
? Quelle est la solution de $\ln x = 2$ ?
+ $x = e^2$
- $x = 2e$
- $x = \ln 2$
- $x = \sqrt{2}$
= $\ln x = a \iff x = e^a$.

## 3c4e4fa01d | bac_c | Mathématiques | Fonction exponentielle
? Sur quel ensemble la fonction exponentielle est-elle définie ?
+ $\mathbb{R}$
- $]0\,;\,+\infty[$
- $[0\,;\,+\infty[$
- $\mathbb{R}^*$
= Elle est définie sur $\mathbb{R}$ et toujours strictement positive.
? Quelle est la dérivée de $e^x$ ?
+ $e^x$
- $x e^{x-1}$
- $\dfrac{1}{x}$
- $\ln x$
= L'exponentielle est égale à sa propre dérivée.
? À quoi est égal $e^{a + b}$ ?
+ $e^a \times e^b$
- $e^a + e^b$
- $e^{ab}$
- $\dfrac{e^a}{e^b}$
= L'exponentielle transforme les sommes en produits.
? Que vaut $\ln(e^x)$ ?
+ $x$
- $e^x$
- $1$
- $\dfrac{1}{x}$
= $\ln$ et $\exp$ sont des fonctions réciproques.
? Que vaut $e^{\ln 5}$ ?
+ $5$
- $\ln 5$
- $e^5$
- $1$
= $e^{\ln x} = x$ pour $x > 0$.
? Quelle est la dérivée de $e^{u(x)}$ ?
+ $u'(x)\,e^{u(x)}$
- $e^{u'(x)}$
- $u(x)\,e^{u(x)-1}$
- $e^{u(x)}$
= Par exemple, $(e^{3x})' = 3e^{3x}$.
? Que vaut $\displaystyle\lim_{x \to -\infty} e^x$ ?
+ $0$
- $-\infty$
- $1$
- $+\infty$
= L'axe des abscisses est asymptote en $-\infty$.
? Que vaut $\displaystyle\lim_{x \to +\infty} \dfrac{e^x}{x}$ ?
+ $+\infty$
- $0$
- $1$
- $e$
= L'exponentielle l'emporte sur toute puissance de $x$.
? Quelle est la solution de $e^{2x} = 1$ ?
+ $x = 0$
- $x = 1$
- $x = \dfrac{1}{2}$
- $x = e$
= $e^{2x} = e^0$ donne $2x = 0$.
? Pour tous réels $a$ et $b$, $e^a < e^b$ équivaut à :
+ $a < b$
- $a > b$
- $a = b$
- $a + b < 0$
= L'exponentielle est strictement croissante sur $\mathbb{R}$.

## f4413af3e2 | bac_c | Mathématiques | Intégrale d'une fonction continue
? Qu'est-ce qu'une primitive $F$ de $f$ sur un intervalle ?
+ Une fonction dérivable telle que $F' = f$
- Une fonction telle que $F = f'$
- L'aire sous la courbe de $f$
- La fonction réciproque de $f$
= Deux primitives de $f$ diffèrent d'une constante.
? Quelle est une primitive de $f(x) = x^2$ ?
+ $\dfrac{x^3}{3}$
- $2x$
- $x^3$
- $\dfrac{x^2}{2}$
= $\dfrac{x^{n+1}}{n+1}$ est une primitive de $x^n$ ($n \neq -1$).
? Quelle est une primitive de $\dfrac{1}{x}$ sur $]0\,;\,+\infty[$ ?
+ $\ln x$
- $-\dfrac{1}{x^2}$
- $e^x$
- $x\ln x$
= C'est la définition du logarithme népérien.
? Quelle est une primitive de $\dfrac{u'}{u}$ avec $u > 0$ ?
+ $\ln u$
- $\dfrac{1}{u}$
- $u'\ln u$
- $\dfrac{u^2}{2}$
= On reconnaît la dérivée de $\ln u$.
? Comment calcule-t-on $\displaystyle\int_a^b f(x)\,dx$ avec une primitive $F$ ?
+ $F(b) - F(a)$
- $F(a) - F(b)$
- $F(a) + F(b)$
- $F'(b) - F'(a)$
= On écrit $\big[F(x)\big]_a^b = F(b) - F(a)$.
? Que vaut $\displaystyle\int_0^2 x\,dx$ ?
+ $2$
- $4$
- $1$
- $0$
= $\left[\dfrac{x^2}{2}\right]_0^2 = 2$.
? Que vaut $\displaystyle\int_0^1 e^x\,dx$ ?
+ $e - 1$
- $e$
- $1$
- $e + 1$
= $\big[e^x\big]_0^1 = e - 1$.
? Si $f \geq 0$ sur $[a\,;\,b]$ avec $a \leq b$, que représente $\displaystyle\int_a^b f(x)\,dx$ ?
+ L'aire du domaine entre la courbe, l'axe des abscisses et les droites $x = a$ et $x = b$
- La pente de la courbe
- La longueur de la courbe
- La valeur maximale de $f$
= L'aire est exprimée en unités d'aire.
? Quelle est la valeur moyenne de $f$ sur $[a\,;\,b]$ ?
+ $\dfrac{1}{b - a}\displaystyle\int_a^b f(x)\,dx$
- $\displaystyle\int_a^b f(x)\,dx$
- $\dfrac{f(a) + f(b)}{2}$ toujours
- $(b - a)\displaystyle\int_a^b f(x)\,dx$
= C'est la hauteur du rectangle de même aire.
? Quelle formule exprime l'intégration par parties ?
+ $\displaystyle\int_a^b u v' = \big[uv\big]_a^b - \int_a^b u' v$
- $\displaystyle\int_a^b u v' = u'v$
- $\displaystyle\int_a^b u v' = \int_a^b u \times \int_a^b v'$
- $\displaystyle\int_a^b u v' = \big[uv\big]_a^b + \int_a^b u' v$
= Elle sert par exemple à calculer $\displaystyle\int x e^x\,dx$.

## 04d8d954f1 | bac_c | Mathématiques | Équations différentielles
? Qu'est-ce qu'une équation différentielle ?
+ Une équation dont l'inconnue est une fonction, liée à ses dérivées
- Une équation du second degré
- Une équation sans solution
- Une équation entre deux nombres
= Exemple : $y' = 2y$.
? Quelles sont les solutions de $y' = a y$ ?
+ $y = C e^{a x}$, avec $C$ réel
- $y = a x + C$
- $y = C e^{-a x}$
- $y = C x^a$
= C'est l'équation différentielle de référence du premier ordre.
? Quelles sont les solutions de $y' = 3y$ ?
+ $y = C e^{3x}$
- $y = 3x + C$
- $y = C e^{-3x}$
- $y = 3 e^{x}$ uniquement
= On applique $y = Ce^{ax}$ avec $a = 3$.
? Quelle est la solution de $y' = 2y$ telle que $y(0) = 5$ ?
+ $y = 5 e^{2x}$
- $y = 2 e^{5x}$
- $y = 5 e^{-2x}$
- $y = e^{2x} + 5$
= $y(0) = C = 5$.
? Quelles sont les solutions de $2y' + y = 0$ ?
+ $y = C e^{-x/2}$
- $y = C e^{2x}$
- $y = C e^{x/2}$
- $y = -2x + C$
= $y' = -\dfrac{1}{2} y$.
? Quelle est l'équation caractéristique de $y'' + 4y = 0$ ?
+ $r^2 + 4 = 0$
- $r + 4 = 0$
- $r^2 + 4r = 0$
- $4r^2 + 1 = 0$
= On remplace $y''$ par $r^2$, $y'$ par $r$ et $y$ par $1$.
? Quelles sont les solutions de $y'' + \omega^2 y = 0$ ?
+ $y = A\cos(\omega x) + B\sin(\omega x)$
- $y = A e^{\omega x}$
- $y = A x + B$
- $y = A e^{\omega x} + B e^{-\omega x}$
= L'équation caractéristique a deux racines imaginaires $\pm i\omega$.
? Quelles sont les solutions de $y'' = 0$ ?
+ $y = Ax + B$
- $y = A e^x$
- $y = A\cos x$
- $y = 0$ uniquement
= On intègre deux fois.
? L'équation caractéristique de $y'' - 3y' + 2y = 0$ a pour racines $1$ et $2$. Quelles sont les solutions ?
+ $y = A e^{x} + B e^{2x}$
- $y = A\cos x + B\sin 2x$
- $y = (Ax + B)e^{x}$
- $y = A x + B x^2$
= Deux racines réelles distinctes $r_1$, $r_2$ donnent $Ae^{r_1 x} + Be^{r_2 x}$.
? Si l'équation caractéristique a une racine double $r$, les solutions sont :
+ $y = (Ax + B)e^{rx}$
- $y = A e^{rx} + B e^{rx}$ seulement
- $y = A\cos(rx) + B\sin(rx)$
- $y = Ax + B$
= C'est le cas où le discriminant est nul.

## e71d90d137 | bac_c | Mathématiques | Courbes paramétrées
? Qu'est-ce qu'une courbe paramétrée ?
+ L'ensemble des points $M(t)$ de coordonnées $(x(t)\,;\,y(t))$ quand $t$ varie
- Le graphe d'une fonction $y = f(x)$ uniquement
- Un cercle de rayon 1
- Une droite passant par l'origine
= Le paramètre $t$ peut être vu comme le temps.
? Quelle courbe décrit $x = \cos t$, $y = \sin t$ pour $t \in [0\,;\,2\pi]$ ?
+ Le cercle de centre O et de rayon 1
- Une droite
- Une parabole
- Une ellipse de demi-axes 2 et 1
= On a $x^2 + y^2 = 1$.
? Quelle courbe décrit $x = 2\cos t$, $y = \sin t$ ?
+ Une ellipse
- Un cercle de rayon 2
- Une droite
- Une hyperbole
= On a $\dfrac{x^2}{4} + y^2 = 1$.
? Quel vecteur dirige la tangente au point $M(t)$ quand il n'est pas nul ?
+ $\vec{V}(x'(t)\,;\,y'(t))$
- $\vec{V}(x(t)\,;\,y(t))$
- $\vec{V}(t\,;\,1)$
- $\vec{V}(y'(t)\,;\,x'(t))$
= C'est le vecteur vitesse.
? Si $x'(t_0) = 0$ et $y'(t_0) \neq 0$, comment est la tangente en $M(t_0)$ ?
+ Verticale
- Horizontale
- Inexistante
- Parallèle à la première bissectrice
= Le vecteur directeur est $(0\,;\,y'(t_0))$.
? Si $y'(t_0) = 0$ et $x'(t_0) \neq 0$, comment est la tangente en $M(t_0)$ ?
+ Horizontale
- Verticale
- Inexistante
- Oblique
= Le vecteur directeur est $(x'(t_0)\,;\,0)$.
? Si $x$ et $y$ sont $2\pi$-périodiques, sur quel intervalle suffit-il d'étudier la courbe ?
+ Un intervalle de longueur $2\pi$
- $\mathbb{R}$ entier
- Un intervalle de longueur $\pi/4$ toujours
- $[0\,;\,1]$
= La courbe se répète ensuite.
? Si $x(-t) = x(t)$ et $y(-t) = -y(t)$, quelle symétrie présente la courbe ?
+ Une symétrie par rapport à l'axe des abscisses
- Une symétrie par rapport à l'axe des ordonnées
- Une symétrie par rapport à l'origine
- Aucune symétrie
= $M(-t)$ est le symétrique de $M(t)$ par rapport à $(Ox)$.
? Comment paramétrer le segment $[AB]$ avec $A(1\,;\,0)$ et $B(3\,;\,4)$ ?
+ $x = 1 + 2t$, $y = 4t$, $t \in [0\,;\,1]$
- $x = t$, $y = t$, $t \in [0\,;\,1]$
- $x = 3t$, $y = 4$, $t \in [0\,;\,1]$
- $x = 1 + 4t$, $y = 2t$, $t \in [0\,;\,1]$
= $M = A + t\overrightarrow{AB}$ avec $\overrightarrow{AB}(2\,;\,4)$.
? Que dresse-t-on pour étudier une courbe paramétrée ?
+ Un tableau de variations commun pour $x(t)$ et $y(t)$
- Uniquement le tableau de $x$
- Un tableau de signes de $t$
- Un arbre de probabilités
= On y lit les variations conjointes des deux coordonnées.

## 1232bcb624 | bac_c | Mathématiques | Nombres complexes
? Quelle est la valeur de $i^2$ ?
+ $-1$
- $1$
- $i$
- $0$
= C'est la propriété qui définit le nombre $i$.
? Quel est le conjugué de $z = 3 - 2i$ ?
+ $3 + 2i$
- $-3 + 2i$
- $-3 - 2i$
- $2 - 3i$
= On change le signe de la partie imaginaire.
? Quel est le module de $z = 3 + 4i$ ?
+ $5$
- $7$
- $25$
- $1$
= $|z| = \sqrt{3^2 + 4^2}$.
? Quelle est la forme algébrique de $(1 + i)^2$ ?
+ $2i$
- $2$
- $1 + i^2$
- $2 + 2i$
= $1 + 2i + i^2 = 2i$.
? Quel est un argument de $z = i$ ?
+ $\dfrac{\pi}{2}$
- $0$
- $\pi$
- $-\dfrac{\pi}{2}$
= Le point d'affixe $i$ est sur l'axe imaginaire, au-dessus de O.
? Comment écrire $\dfrac{1}{1 + i}$ sous forme algébrique ?
+ $\dfrac{1 - i}{2}$
- $1 - i$
- $\dfrac{1 + i}{2}$
- $1 + i$
= On multiplie numérateur et dénominateur par le conjugué $1 - i$.
? Quelle est la forme exponentielle de $z = 2i$ ?
+ $2e^{i\pi/2}$
- $2e^{i\pi}$
- $e^{2i}$
- $2e^{0}$
= $|z| = 2$ et $\arg z = \dfrac{\pi}{2}$.
? À quoi est égal $\arg(z_1 z_2)$ ?
+ $\arg z_1 + \arg z_2$ (à $2\pi$ près)
- $\arg z_1 \times \arg z_2$
- $\arg z_1 - \arg z_2$
- $|z_1| + |z_2|$
= Les arguments s'additionnent et les modules se multiplient.
? Que donne la formule de Moivre : $(\cos\theta + i\sin\theta)^n$ ?
+ $\cos(n\theta) + i\sin(n\theta)$
- $n\cos\theta + i\,n\sin\theta$
- $\cos^n\theta + i\sin^n\theta$
- $\cos\theta + i\sin(n\theta)$
= En forme exponentielle : $(e^{i\theta})^n = e^{in\theta}$.
? Quelles sont les solutions de $z^2 + 4 = 0$ dans $\mathbb{C}$ ?
+ $2i$ et $-2i$
- $2$ et $-2$
- $4i$ et $-4i$
- Il n'y en a pas
= $z^2 = -4 = (2i)^2$.

## 92b6953cca | bac_c | Mathématiques | Arithmétique
? Quel est le reste de la division euclidienne de 47 par 5 ?
+ $2$
- $7$
- $9$
- $5$
= $47 = 5 \times 9 + 2$ et $0 \leq 2 < 5$.
? Que vaut $\text{PGCD}(84\,;\,36)$ ?
+ $12$
- $6$
- $36$
- $4$
= Algorithme d'Euclide : $84 = 2 \times 36 + 12$ et $36 = 3 \times 12$.
? Quand dit-on que deux entiers sont premiers entre eux ?
+ Quand leur PGCD vaut 1
- Quand ils sont tous les deux premiers
- Quand l'un divise l'autre
- Quand ils sont pairs
= Exemple : 8 et 15 sont premiers entre eux.
? Que dit le théorème de Bézout ?
+ $a$ et $b$ sont premiers entre eux si et seulement s'il existe $u$ et $v$ entiers tels que $au + bv = 1$
- $a$ divise toujours $b$
- $\text{PGCD}(a\,;\,b) = ab$
- Tout entier est premier
= C'est un outil clé pour les équations diophantiennes.
? Que dit le théorème de Gauss ?
+ Si $a$ divise $bc$ et si $a$ est premier avec $b$, alors $a$ divise $c$
- Si $a$ divise $b$, alors $b$ divise $a$
- Si $a$ divise $bc$, alors $a$ divise $b$ et $c$
- $a + b$ divise toujours $ab$
= L'hypothèse « premier avec $b$ » est indispensable.
? L'équation $6x + 9y = 4$ a-t-elle des solutions entières ?
+ Non, car $\text{PGCD}(6\,;\,9) = 3$ ne divise pas 4
- Oui, une infinité
- Oui, une seule
- On ne peut pas savoir
= $ax + by = c$ a des solutions si et seulement si $\text{PGCD}(a\,;\,b)$ divise $c$.
? Quel est le reste de $10$ dans la division par $3$, c'est-à-dire $10 \equiv ? \pmod 3$ ?
+ $1$
- $0$
- $2$
- $3$
= $10 = 3 \times 3 + 1$.
? Si $a \equiv 2 \pmod 5$, à quoi est congru $a^2$ modulo 5 ?
+ $4$
- $2$
- $0$
- $1$
= Les congruences sont compatibles avec la multiplication : $2^2 = 4$.
? Lequel de ces nombres est premier ?
+ $29$
- $27$
- $33$
- $51$
= $27 = 3^3$, $33 = 3 \times 11$, $51 = 3 \times 17$.
? Quelle relation lie PGCD et PPCM de deux entiers naturels $a$ et $b$ ?
+ $\text{PGCD}(a\,;\,b) \times \text{PPCM}(a\,;\,b) = ab$
- $\text{PGCD} + \text{PPCM} = a + b$
- $\text{PGCD} = \text{PPCM}$
- $\text{PPCM} = a + b$
= Par exemple, pour 4 et 6 : $2 \times 12 = 24$.

## 28917190f5 | bac_c | Mathématiques | Algèbre linéaire
? Qu'est-ce qu'un sous-espace vectoriel ?
+ Une partie non vide stable par addition et par multiplication par un réel
- N'importe quelle partie de l'espace
- Un ensemble qui ne contient pas le vecteur nul
- Un ensemble de nombres premiers
= Un sous-espace vectoriel contient toujours le vecteur nul.
? Qu'est-ce qu'une combinaison linéaire de $\vec{u}$ et $\vec{v}$ ?
+ Un vecteur de la forme $a\vec{u} + b\vec{v}$, avec $a$ et $b$ réels
- Le produit $\vec{u} \times \vec{v}$
- Le vecteur $\vec{u} - \vec{u}$ seulement
- Un nombre réel
= Exemple : $2\vec{u} - 3\vec{v}$.
? Quand une famille de vecteurs est-elle libre ?
+ Quand la seule combinaison linéaire nulle est celle dont tous les coefficients sont nuls
- Quand elle contient le vecteur nul
- Quand deux de ses vecteurs sont colinéaires
- Quand elle a une infinité de vecteurs
= Aucun vecteur n'est alors combinaison des autres.
? Qu'est-ce qu'une base d'un espace vectoriel ?
+ Une famille libre et génératrice
- Une famille liée
- Une famille contenant le vecteur nul
- Un seul vecteur quelconque
= Le nombre de vecteurs d'une base est la dimension.
? Quelle est la dimension de $\mathbb{R}^3$ ?
+ $3$
- $1$
- $2$
- Infinie
= La base canonique compte trois vecteurs.
? Deux vecteurs $\vec{u}(a\,;\,b)$ et $\vec{v}(c\,;\,d)$ de $\mathbb{R}^2$ forment une base si :
+ $ad - bc \neq 0$
- $ad - bc = 0$
- $a = c$
- $ac + bd = 0$
= Leur déterminant doit être non nul.
? La famille $\{(1\,;\,2)\,;\,(2\,;\,4)\}$ est-elle libre ?
+ Non, car $(2\,;\,4) = 2(1\,;\,2)$
- Oui, toujours
- Oui, car les vecteurs sont non nuls
- On ne peut pas savoir
= Les deux vecteurs sont colinéaires.
? Qu'est-ce qu'une application linéaire $f$ ?
+ Une application telle que $f(a\vec{u} + b\vec{v}) = af(\vec{u}) + bf(\vec{v})$
- Une application qui vaut toujours 0
- Une application telle que $f(\vec{u} + \vec{v}) = f(\vec{u}) \times f(\vec{v})$
- Une fonction affine quelconque
= Elle respecte les combinaisons linéaires.
? Qu'est-ce que le noyau d'une application linéaire $f$ ?
+ L'ensemble des vecteurs $\vec{u}$ tels que $f(\vec{u}) = \vec{0}$
- L'ensemble des images de $f$
- Le vecteur nul seulement, toujours
- La dimension de l'espace
= $f$ est injective si et seulement si son noyau est réduit à $\{\vec{0}\}$.
? Quelle est la matrice de l'application identité de $\mathbb{R}^2$ dans la base canonique ?
+ $\begin{pmatrix} 1 & 0 \\ 0 & 1 \end{pmatrix}$
- $\begin{pmatrix} 0 & 0 \\ 0 & 0 \end{pmatrix}$
- $\begin{pmatrix} 1 & 1 \\ 1 & 1 \end{pmatrix}$
- $\begin{pmatrix} 0 & 1 \\ 1 & 0 \end{pmatrix}$
= La matrice identité laisse chaque vecteur inchangé.
