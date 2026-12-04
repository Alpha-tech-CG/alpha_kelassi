<!-- chapter: Fonction affine -->
# Fonction affine

Une fonction affine transforme un nombre $x$ en $ax + b$. Sa représentation graphique est une **droite**. On apprend à la reconnaître, à la représenter et à retrouver son expression.

## Fonction linéaire et fonction affine

> **📘 Définitions**
>
> - Une **fonction linéaire** est une fonction de la forme $f(x) = ax$. Elle traduit une **situation de proportionnalité** (coefficient $a$).
> - Une **fonction affine** est une fonction de la forme $f(x) = ax + b$.
> - $a$ est le **coefficient directeur**, $b$ est l'**ordonnée à l'origine**.
>
> Une fonction linéaire est une fonction affine particulière (avec $b = 0$).

> **✏ Exemple**
>
> $f(x) = 3x$ est linéaire ; $g(x) = 3x - 2$ est affine ; $h(x) = 5$ est **constante** ($a = 0$).

## Représentation graphique

{{fig:aff-graph|Droites de la fonction linéaire (b=0) et d'une fonction affine}}

> **🏛️ Propriété**
>
> La représentation graphique d'une fonction affine $f(x) = ax + b$ est une **droite** d'équation $y = ax + b$.
> - La droite d'une fonction **linéaire** passe par l'**origine** ($b = 0$).
> - $b$ est l'ordonnée du point où la droite coupe l'axe des ordonnées.

## Calculer le coefficient directeur

> **📐 Formule**
>
> Connaissant deux valeurs $f(x_1)$ et $f(x_2)$ :
> $$a = \dfrac{f(x_2) - f(x_1)}{x_2 - x_1}$$

> **✏ Exemple**
>
> Une fonction affine vérifie $f(1) = 5$ et $f(3) = 11$.
> $$a = \dfrac{11 - 5}{3 - 1} = \dfrac{6}{2} = 3$$
> Puis $b$ : $f(1) = 3 \times 1 + b = 5$, donc $b = 2$. Ainsi $f(x) = 3x + 2$.

## Sens de variation

> **🏛️ Propriété**
>
> Pour une fonction affine $f(x) = ax + b$ :
> - si $a > 0$, $f$ est **croissante** ;
> - si $a < 0$, $f$ est **décroissante** ;
> - si $a = 0$, $f$ est **constante**.

## À retenir

> **🎯 L'essentiel**
>
> - Affine : $f(x) = ax + b$ ; linéaire : $f(x) = ax$ (proportionnalité).
> - Graphe : une droite ; $b$ = ordonnée à l'origine.
> - $a = \dfrac{f(x_2) - f(x_1)}{x_2 - x_1}$.
> - $a > 0$ croissante, $a < 0$ décroissante.

## Exercices

#### Exercice 1

Soit $f(x) = -2x + 5$.
1. Calcule $f(0)$, $f(3)$ et $f(-1)$.
2. La fonction est-elle croissante ou décroissante ?

#### Solution

1. $f(0) = 5$ ; $f(3) = -2 \times 3 + 5 = -1$ ; $f(-1) = -2 \times (-1) + 5 = 7$.
2. Le coefficient directeur $a = -2 < 0$ : la fonction est **décroissante**.

#### Exercice 2

Une fonction affine $f$ vérifie $f(2) = 7$ et $f(5) = 16$. Détermine son expression $f(x) = ax + b$.

#### Solution

$$a = \dfrac{f(5) - f(2)}{5 - 2} = \dfrac{16 - 7}{3} = \dfrac{9}{3} = 3$$
On remplace dans $f(2) = 3 \times 2 + b = 7$, donc $b = 1$. Ainsi $f(x) = 3x + 1$.

#### Exercice 3

Un taxi facture $500$ F de prise en charge, puis $200$ F par kilomètre.
1. Exprime le prix $p(x)$ payé pour $x$ kilomètres.
2. Combien paie-t-on pour $8$ km ?
3. Pour quelle distance paie-t-on $2\,500$ F ?

#### Solution

1. $p(x) = 200x + 500$ (fonction affine).
2. $p(8) = 200 \times 8 + 500 = 1600 + 500 = 2100$ F.
3. On résout $200x + 500 = 2500 \Rightarrow 200x = 2000 \Rightarrow x = 10$. On paie $2\,500$ F pour **$10$ km**.

#### Exercice 4

On donne la fonction linéaire $f(x) = \dfrac{3}{4}x$. Calcule l'image de $8$, puis l'antécédent de $6$.

#### Solution

Image de $8$ : $f(8) = \dfrac{3}{4} \times 8 = 6$.
Antécédent de $6$ : on résout $\dfrac{3}{4}x = 6 \Rightarrow x = 6 \times \dfrac{4}{3} = 8$. L'antécédent de $6$ est $8$.
