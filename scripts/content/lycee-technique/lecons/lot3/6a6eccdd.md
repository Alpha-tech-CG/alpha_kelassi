## Les indices composés : formulaire et applications

### 1. Définition et propriétés

On appelle **indices composés**, ou synthétiques, les indices qui font intervenir plusieurs grandeurs caractérisant l'évolution des phénomènes économiques, financiers et sociaux. On utilise le plus souvent les quantités et les prix.

Les indices composés obéissent aux mêmes propriétés que les indices simples : identité, réversibilité et transférabilité.

Ils sont déterminés selon deux méthodes :

- les **indices des moyennes arithmétiques** (IMA) ;
- la **moyenne arithmétique des indices** (MAI).

Dans toutes les formules, $G$ désigne la variable étudiée (prix ou quantité), $t$ la période courante, $0$ la période de base, $K$ le coefficient de pondération et $n$ le nombre d'articles ou de produits. Les indices sont exprimés en base 100.

### 2. Les indices des moyennes arithmétiques (IMA)

On distingue deux catégories.

**L'indice des moyennes arithmétiques simples (IMAS)**

$I_{t/0} = \dfrac{\sum G_t}{\sum G_0} \times 100$

**L'indice des moyennes arithmétiques pondérées (IMAP)**

$I_{t/0} = \dfrac{\sum G_t \times K}{\sum G_0 \times K} \times 100$

### 3. La moyenne arithmétique des indices (MAI)

On distingue deux catégories.

**La moyenne arithmétique des indices simples (MAIS)**

$I_{t/0} = \dfrac{\sum \dfrac{G_t}{G_0}}{n} \times 100$

**La moyenne arithmétique pondérée des indices simples (MAPIS)**

$I_{t/0} = \dfrac{\sum \dfrac{G_t}{G_0} \times K}{\sum K} \times 100$

### 4. Les autres indices synthétiques

Certains économistes ont mis en évidence d'autres indices synthétiques, parmi lesquels les indices de Laspeyres, de Paasche et de Fisher, l'indice de la valeur globale, l'indice du pouvoir d'achat et le taux de variation. On note $p$ les prix et $q$ les quantités.

**Les indices de Laspeyres (L)** : les pondérations sont celles de la période de base.

- Laspeyres des prix : $L_p = \dfrac{\sum p_t\,q_0}{\sum p_0\,q_0} \times 100$
- Laspeyres des quantités : $L_q = \dfrac{\sum q_t\,p_0}{\sum q_0\,p_0} \times 100$

**Les indices de Paasche (P)** : les pondérations sont celles de la période courante.

- Paasche des prix : $P_p = \dfrac{\sum p_t\,q_t}{\sum p_0\,q_t} \times 100$
- Paasche des quantités : $P_q = \dfrac{\sum q_t\,p_t}{\sum q_0\,p_t} \times 100$

**L'indice de Fisher (F)** : c'est la moyenne géométrique des indices de Laspeyres et de Paasche.

- Fisher des prix : $F_p = \sqrt{L_p \times P_p}$
- Fisher des quantités : $F_q = \sqrt{L_q \times P_q}$

**L'indice de la valeur globale (IVG)**

$IVG = \dfrac{\sum p_t\,q_t}{\sum p_0\,q_0} \times 100$

C'est aussi le produit du Laspeyres des prix par le Paasche des quantités, et inversement :

$100 \times IVG = L_p \times P_q = L_q \times P_p$

**L'indice du pouvoir d'achat (IPA)** : c'est le rapport de l'indice du revenu à l'indice des prix.

$IPA = \dfrac{I(\text{revenu})}{I(\text{prix})} \times 100$

**Le taux de variation (V)** : c'est le rapport de la variation du prix au prix initial.

$V_{t/0} = \dfrac{p_t - p_0}{p_0} \times 100$
