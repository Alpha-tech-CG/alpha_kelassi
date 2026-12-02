<!-- chapter: Fonctions rationnelles -->
# Fonctions rationnelles

Une fonction rationnelle est un **quotient de deux polynômes**. L'essentiel est de savoir où elle est **définie** (dénominateur non nul), de la **simplifier** et de calculer **images** et **antécédents**.

## Définition

> **📘 Définition**
>
> Une **fonction rationnelle** est une fonction de la forme
> $$q(x) = \dfrac{f(x)}{g(x)}$$
> où $f$ et $g$ sont deux polynômes, avec $g(x) \ne 0$.

> **✏ Exemple**
>
> $q(x) = \dfrac{x + 3}{x - 1}$ est une fonction rationnelle. Elle n'a pas de sens pour $x = 1$, car le dénominateur $x - 1$ serait nul.

## Ensemble de définition

> **📘 Définition**
>
> L'**ensemble de définition** d'une fonction rationnelle est l'ensemble des réels pour lesquels le **dénominateur n'est pas nul**.

> **🧭 Méthode**
>
> On cherche les valeurs qui **annulent le dénominateur**, puis on les **exclut** de $\mathbb{R}$.

> **✏ Exemple**
>
> Pour $q(x) = \dfrac{x + 3}{x - 1}$ : on résout $x - 1 = 0$, soit $x = 1$.
> L'ensemble de définition est $D_q = \mathbb{R} \setminus \{1\} = \,]{-\infty}\,;\,1[\,\cup\,]1\,;\,{+\infty}[$.

## Simplifier une fonction rationnelle

> **🧭 Méthode**
>
> 1. déterminer d'abord l'ensemble de définition ;
> 2. factoriser le numérateur et le dénominateur ;
> 3. simplifier les facteurs communs (valable uniquement sur l'ensemble de définition).

> **✏ Exemple**
>
> $q(x) = \dfrac{x^2 - 9}{x^2 + 6x + 9}$. Le dénominateur $x^2 + 6x + 9 = (x + 3)^2$ s'annule pour $x = -3$, donc $D_q = \mathbb{R} \setminus \{-3\}$.
> On factorise : $\dfrac{(x - 3)(x + 3)}{(x + 3)^2} = \dfrac{x - 3}{x + 3}$ (pour $x \ne -3$).

## Images et antécédents

> **📘 Définitions**
>
> - L'**image** d'un réel $a$ est le nombre $q(a)$ (on remplace $x$ par $a$).
> - Un **antécédent** de $b$ est un réel $x$ tel que $q(x) = b$ (on résout une équation).

> **✏ Exemple**
>
> Pour $q(x) = \dfrac{x + 3}{x - 1}$, l'image de $0$ est $q(0) = \dfrac{0 + 3}{0 - 1} = \dfrac{3}{-1} = -3$.

## À retenir

> **🎯 L'essentiel**
>
> - Fonction rationnelle : $q(x) = \dfrac{f(x)}{g(x)}$ avec $g(x) \ne 0$.
> - Ensemble de définition : on exclut les valeurs qui **annulent le dénominateur**.
> - Pour simplifier : factoriser puis simplifier (sur l'ensemble de définition).
> - Image : on calcule $q(a)$ ; antécédent : on résout $q(x) = b$.

## Exercices

#### Exercice 1

Détermine l'ensemble de définition de chaque fonction :
1. $f(x) = \dfrac{2x + 1}{x + 4}$ ;
2. $g(x) = \dfrac{5}{x^2 - 4}$.

#### Solution

1. $x + 4 = 0 \iff x = -4$, donc $D_f = \mathbb{R} \setminus \{-4\}$.
2. $x^2 - 4 = (x - 2)(x + 2) = 0 \iff x = 2$ ou $x = -2$, donc $D_g = \mathbb{R} \setminus \{-2\,;\,2\}$.

#### Exercice 2

Soit $q(x) = \dfrac{3x - 6}{x^2 - 4}$.
1. Donne l'ensemble de définition de $q$.
2. Simplifie $q(x)$.

#### Solution

1. $x^2 - 4 = 0 \iff x = 2$ ou $x = -2$, donc $D_q = \mathbb{R} \setminus \{-2\,;\,2\}$.
2. $q(x) = \dfrac{3(x - 2)}{(x - 2)(x + 2)} = \dfrac{3}{x + 2}$ (pour $x \ne 2$ et $x \ne -2$).

#### Exercice 3

Soit $q(x) = \dfrac{x + 5}{x - 3}$.
1. Calcule l'image de $-5$ et de $0$.
2. Détermine l'antécédent de $1$.

#### Solution

1. $q(-5) = \dfrac{-5 + 5}{-5 - 3} = \dfrac{0}{-8} = 0$ ; $q(0) = \dfrac{0 + 5}{0 - 3} = -\dfrac{5}{3}$.
2. On résout $\dfrac{x + 5}{x - 3} = 1$ (avec $x \ne 3$) : $x + 5 = x - 3$, soit $5 = -3$, ce qui est **impossible**. Donc $1$ n'a **aucun antécédent** par $q$.
