<!-- QCM de fin de chapitre — Terminale C Physique. Format : voir scripts/seed-qcm-chapitres.mjs -->

## f984958ea2 | bac_c | Physique | Chapitre 0 : Outils mathématiques utiles pour la physique
? Quelles sont les quatre caractéristiques d'un vecteur ?
+ Le point d'application, la direction, le sens et l'intensité
- La masse, la vitesse, le temps et la couleur
- L'origine, la fin, la couleur et la longueur seule
- La pente, l'ordonnée, l'abscisse et la date
= L'intensité est aussi appelée norme ou module.
? Deux vecteurs colinéaires de même sens ont pour normes $u = 3$ et $v = 4$. Quelle est la norme de leur somme ?
+ $7$
- $1$
- $5$
- $12$
= Pour deux vecteurs de même sens, les normes s'additionnent.
? Deux vecteurs colinéaires de sens contraires ont pour normes 3 et 4. Quelle est la norme de leur somme ?
+ $1$
- $7$
- $5$
- $12$
= $F = |v - u|$ ; la somme a le sens du plus grand.
? Deux vecteurs perpendiculaires ont pour normes 3 et 4. Quelle est la norme de leur somme ?
+ $5$
- $7$
- $1$
- $12$
= $S = \sqrt{3^2 + 4^2}$ car $\cos 90° = 0$.
? Quelle règle permet de construire la somme de deux vecteurs de directions quelconques ?
+ La règle du parallélogramme
- La règle de trois
- La règle de la main gauche
- Le théorème de Thalès
= La somme est la diagonale du parallélogramme.
? Comment s'exprime le produit scalaire $\vec{u} \cdot \vec{v}$ ?
+ $u\,v\cos\theta$
- $u\,v\sin\theta$
- $u + v$
- $\dfrac{u}{v}$
= $\theta$ est l'angle entre les deux vecteurs.
? Que vaut le produit scalaire de deux vecteurs perpendiculaires ?
+ $0$
- $1$
- $u \times v$
- $-1$
= $\cos 90° = 0$.
? Quelle est la dérivée de $x(t) = 3t^2 + 2t$ par rapport au temps ?
+ $6t + 2$
- $3t + 2$
- $6t$
- $t^3 + t^2$
= En physique, la dérivée de la position donne la vitesse.
? Quelle est une primitive de $v(t) = 4t$ ?
+ $2t^2$
- $4$
- $4t^2$
- $t^4$
= En intégrant la vitesse, on retrouve la position (à une constante près).
? Un vecteur $\vec{F}$ de norme 10 N fait un angle de 60° avec l'axe $(Ox)$. Quelle est sa composante sur $(Ox)$ ?
+ $5\ \text{N}$
- $10\ \text{N}$
- $8{,}66\ \text{N}$
- $0\ \text{N}$
= $F_x = F\cos 60° = 10 \times 0{,}5$.

## abef6c9708 | bac_c | Physique | Chapitre 1 : Incertitudes sur les mesures des grandeurs physiques
? Qu'est-ce qu'une grandeur physique ?
+ Tout ce qui peut prendre une valeur mesurable dans des conditions définies
- Une unité de mesure
- Un appareil de mesure
- Une erreur de calcul
= La masse, la température ou la tension sont des grandeurs physiques.
? Que signifie mesurer une grandeur ?
+ La comparer à une grandeur de même espèce choisie comme unité
- La deviner
- La calculer sans instrument
- La diviser par deux
= La mesure nécessite un instrument.
? Comment obtient-on la valeur approchée à partir de plusieurs mesures $x_1, \dots, x_n$ ?
+ En calculant leur moyenne
- En prenant la plus grande
- En prenant la plus petite
- En faisant leur produit
= $x_0 = \dfrac{1}{n}\sum x_i$.
? Peut-on connaître exactement la valeur exacte d'une grandeur ?
+ Non, à cause des erreurs de mesure
- Oui, toujours
- Oui, avec une seule mesure
- Oui, si on mesure deux fois
= On ne peut qu'en donner un encadrement.
? Qu'est-ce que l'erreur absolue ?
+ La différence entre la valeur mesurée et la valeur exacte
- Le quotient de deux mesures
- La valeur exacte elle-même
- Le nombre de mesures
= $\delta x = x - x_e$.
? Qu'est-ce que l'incertitude absolue $\Delta x$ ?
+ Une borne supérieure de la valeur absolue de l'erreur
- La valeur exacte
- La moyenne des mesures
- L'unité de la grandeur
= On écrit le résultat sous la forme $x = x_0 \pm \Delta x$.
? Comment calcule-t-on l'incertitude relative ?
+ $\dfrac{\Delta x}{x}$
- $\Delta x \times x$
- $x - \Delta x$
- $\Delta x + x$
= Elle s'exprime souvent en pourcentage et indique la précision.
? Une longueur vaut $L = 20{,}0 \pm 0{,}2$ cm. Quelle est l'incertitude relative ?
+ $1\,\%$
- $0{,}2\,\%$
- $10\,\%$
- $20\,\%$
= $\dfrac{0{,}2}{20} = 0{,}01$.
? Pour une somme $S = a + b$, que vaut l'incertitude absolue ?
+ $\Delta S = \Delta a + \Delta b$
- $\Delta S = \Delta a \times \Delta b$
- $\Delta S = \Delta a - \Delta b$
- $\Delta S = 0$
= Les incertitudes absolues s'ajoutent.
? Pour un produit $P = ab$, que vaut l'incertitude relative ?
+ $\dfrac{\Delta P}{P} = \dfrac{\Delta a}{a} + \dfrac{\Delta b}{b}$
- $\dfrac{\Delta P}{P} = \Delta a \times \Delta b$
- $\dfrac{\Delta P}{P} = \dfrac{\Delta a}{\Delta b}$
- $\dfrac{\Delta P}{P} = 0$
= Les incertitudes relatives s'ajoutent pour un produit ou un quotient.

## cc431af2f4 | bac_c | Physique | Chapitre 2 : Grandeurs cinematique du mouvement
? Qu'étudie la cinématique ?
+ Le mouvement des corps en fonction du temps, indépendamment de ses causes
- Les causes du mouvement
- L'électricité
- La chaleur
= Les causes du mouvement relèvent de la dynamique.
? Quel référentiel convient pour étudier le mouvement des planètes autour du Soleil ?
+ Le référentiel héliocentrique
- Le référentiel terrestre
- Le référentiel géocentrique
- Le référentiel du laboratoire
= Il est aussi appelé référentiel de Copernic.
? Quel référentiel convient pour étudier un satellite autour de la Terre ?
+ Le référentiel géocentrique
- Le référentiel héliocentrique
- Le référentiel terrestre lié à une route
- Aucun référentiel
= Son origine est le centre de la Terre.
? Qu'est-ce que la trajectoire d'un mobile ?
+ L'ensemble des positions successives qu'il occupe
- Sa vitesse
- Son accélération
- La durée de son mouvement
= Elle est rectiligne ou curviligne.
? Comment s'écrit le vecteur position dans un repère $(O, \vec{i}, \vec{j}, \vec{k})$ ?
+ $\overrightarrow{OM} = x\vec{i} + y\vec{j} + z\vec{k}$
- $\overrightarrow{OM} = x + y + z$
- $\overrightarrow{OM} = \vec{v} \times t$
- $\overrightarrow{OM} = m\vec{a}$
= $x$, $y$ et $z$ sont les coordonnées de $M$.
? Comment s'obtient le vecteur vitesse à partir du vecteur position ?
+ En le dérivant par rapport au temps
- En l'intégrant
- En le multipliant par la masse
- En le divisant par la distance
= $\vec{v} = \dfrac{d\overrightarrow{OM}}{dt}$.
? Comment s'obtient le vecteur accélération ?
+ En dérivant le vecteur vitesse par rapport au temps
- En intégrant la position
- En multipliant la vitesse par le temps
- En divisant la masse par la vitesse
= $\vec{a} = \dfrac{d\vec{v}}{dt}$.
? Qu'est-ce qu'une durée ?
+ Le temps écoulé entre le début et la fin d'un événement : $\Delta t = t_2 - t_1$
- Un instant précis
- L'origine des temps
- Une distance
= L'origine des temps $t = 0$ est choisie arbitrairement.
? Quelle est la vitesse si $x(t) = 5t + 2$ (en mètres) ?
+ $5\ \text{m/s}$
- $2\ \text{m/s}$
- $7\ \text{m/s}$
- $5t\ \text{m/s}$
= $v = \dfrac{dx}{dt} = 5$.
? Qu'est-ce qu'une équation horaire ?
+ L'expression des coordonnées du mobile en fonction du temps
- L'heure de départ du mobile
- Le nom de la trajectoire
- Une équation sans le temps
= Exemple : $x(t) = vt + x_0$.

## cc8a45478e | bac_c | Physique | Chapitre 3: ETUDE DE QUELQUES MOUVEMENTS CINÉMATIQUES
? Quand un mouvement est-il rectiligne uniforme ?
+ Quand le vecteur vitesse est constant
- Quand l'accélération est constante et non nulle
- Quand la trajectoire est un cercle
- Quand la vitesse augmente
= Alors $\vec{a} = \vec{0}$.
? Quelle est l'équation horaire d'un mouvement rectiligne uniforme ?
+ $x = v t + x_0$
- $x = \dfrac{1}{2}at^2$
- $x = x_0 \cos(\omega t)$
- $x = v^2 t$
= $x_0$ est l'abscisse à $t = 0$.
? Un mobile en MRU passe de $x_1 = 10$ m à $x_2 = 40$ m en 6 s. Quelle est sa vitesse ?
+ $5\ \text{m/s}$
- $6\ \text{m/s}$
- $30\ \text{m/s}$
- $50\ \text{m/s}$
= $v = \dfrac{\Delta x}{\Delta t} = \dfrac{30}{6}$.
? Quand un mouvement est-il rectiligne uniformément varié ?
+ Quand le vecteur accélération est constant et la trajectoire rectiligne
- Quand la vitesse est constante
- Quand l'accélération est nulle
- Quand la trajectoire est circulaire
= La vitesse varie alors de façon linéaire avec le temps.
? Quelle est l'expression de la vitesse dans un MRUV ?
+ $v = at + v_0$
- $v = \dfrac{1}{2}at^2$
- $v = x_0 + t$
- $v = a$
= On l'obtient en intégrant l'accélération.
? Quand dit-on qu'un MRUV est accéléré ?
+ Quand $\vec{a}$ et $\vec{v}$ ont le même sens
- Quand $\vec{a}$ et $\vec{v}$ sont de sens contraires
- Quand $a = 0$
- Quand $v = 0$
= S'ils sont de sens contraires, le mouvement est retardé (décéléré).
? Un mobile part du repos avec $a = 2\ \text{m/s}^2$. Quelle distance parcourt-il en 3 s ?
+ $9\ \text{m}$
- $6\ \text{m}$
- $18\ \text{m}$
- $3\ \text{m}$
= $x = \dfrac{1}{2} \times 2 \times 3^2$.
? Dans un mouvement circulaire uniforme, que reste constant ?
+ La valeur de la vitesse
- Le vecteur vitesse
- La direction de la vitesse
- La position
= La direction de la vitesse change en permanence.
? Dans un mouvement circulaire uniforme de rayon $R$, que vaut l'accélération ?
+ $\dfrac{v^2}{R}$, dirigée vers le centre
- $0$
- $vR$, tangente au cercle
- $\dfrac{R}{v}$
= C'est une accélération centripète.
? Quelle relation lie la période $T$ et la vitesse angulaire $\omega$ ?
+ $T = \dfrac{2\pi}{\omega}$
- $T = 2\pi\omega$
- $T = \dfrac{\omega}{2\pi}$
- $T = \omega^2$
= La fréquence vaut $f = \dfrac{1}{T}$.

## 9da6a6b761 | bac_c | Physique | Chapitre 4: DYNAMIQUE
? Qu'étudie la dynamique ?
+ Les relations entre les mouvements des corps et leurs causes
- Le mouvement sans ses causes
- Les réactions chimiques
- La lumière
= Les causes du mouvement sont les forces.
? Qu'est-ce qu'un point matériel ?
+ Une portion de matière assimilable à un point
- Un point sans masse
- Un vecteur
- Une force
= On peut négliger ses dimensions.
? Qu'est-ce qu'une force intérieure à un système ?
+ Une force exercée par un élément du système sur un autre élément du même système
- Une force exercée par le milieu extérieur sur le système
- Le poids seulement
- Une force nulle
= Les forces intérieures se compensent deux à deux.
? Qu'est-ce qu'une force extérieure ?
+ Une force exercée par un élément du milieu extérieur sur le système
- Une force entre deux parties du système
- Une force toujours horizontale
- Une force sans point d'application
= Le poids est une force extérieure exercée par la Terre.
? Un solide est accroché à un ressort. Pour le système « solide », la tension du ressort est :
+ Une force extérieure
- Une force intérieure
- Une force nulle
- Le poids du solide
= Le ressort ne fait pas partie du système « solide ».
? Pour le système « solide + Terre », le poids du solide est :
+ Une force intérieure
- Une force extérieure
- Inexistant
- Une force de frottement
= La Terre fait alors partie du système.
? Qu'est-ce qu'un système indéformable ?
+ Un système dont la distance entre deux points quelconques reste constante
- Un système qui change de forme
- Un gaz
- Un liquide
= Un solide parfait est indéformable.
? Que dit le principe d'inertie ?
+ Un système soumis à des forces qui se compensent est au repos ou en mouvement rectiligne uniforme
- Un système soumis à des forces est toujours au repos
- Un système accélère toujours
- La vitesse dépend uniquement de la masse
= C'est la première loi de Newton.
? Que dit le principe des actions réciproques ?
+ Si A exerce une force sur B, B exerce sur A une force opposée de même intensité
- A et B exercent des forces de même sens
- Seul A exerce une force
- Les forces s'additionnent toujours
= C'est la troisième loi de Newton.
? Qu'est-ce que le centre d'inertie d'un solide ?
+ Le point dont le mouvement est le plus simple, confondu avec le centre de gravité
- Le point le plus haut du solide
- Le point d'application de toutes les forces
- Un point extérieur au solide toujours
= Pour un solide isolé, son mouvement est rectiligne uniforme.
