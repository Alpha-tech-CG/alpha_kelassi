// QCM de fin de chapitre — ÉCONOMIE Terminale BG, première partie « Initiation à la
// comptabilité nationale ». Questions rédigées uniquement à partir du cours
// (scripts/content/economie-bg/comptabilite-nationale.md) et de son TEI de référence :
//   B1 200/150/300, B2 300/900/600, B3 125/1000/625 ; DF 375/950/975 ; VA 350/1200/750 ;
//   PT 1000/3000/2500 ; PI 4200, PIB 2300, PN 6500.
// Texte simple, sans LaTeX ni Markdown : le mobile affiche énoncés et propositions en
// texte natif. Indices en Unicode (x₃₂, TCI₂).
// Publication : node scripts/seed-qcm-economie-bg-cn.mjs [--dry-run]

export const QUIZZES = [
  {
    chapter: 'b1081490-5f29-47f4-9e87-327580e948ac',
    title: 'Comptabilité nationale I — Le découpage de l’activité économique',
    time_limit_sec: 600,
    questions: [
      {
        prompt: 'La comptabilité nationale est :',
        options: [
          'Le budget annuel de l’État',
          'Le registre des entreprises d’un pays',
          'La représentation simplifiée et chiffrée de toutes les opérations économiques réalisées pendant une année dans un pays, ou entre ce pays et le reste du monde',
          'Le recensement de la population active',
        ],
        correct_index: 2,
        explanation: 'C’est la définition du cours : une représentation simplifiée et chiffrée de toutes les opérations économiques d’une année, à l’intérieur du pays ou avec le reste du monde.',
      },
      {
        prompt: 'Quel est le but de la comptabilité nationale ?',
        options: [
          'Fournir une représentation quantifiée de l’économie d’un pays',
          'Fixer les prix des produits de première nécessité',
          'Collecter les impôts des entreprises',
          'Contrôler la gestion des sociétés publiques',
        ],
        correct_index: 0,
        explanation: 'Le but (ou objet) de la comptabilité nationale est de fournir une représentation quantifiée de l’économie d’un pays.',
      },
      {
        prompt: 'Lequel de ces éléments N’EST PAS un rôle de la comptabilité nationale ?',
        options: [
          'Calculer le taux de croissance d’un pays',
          'Suivre l’évolution de la consommation et de l’épargne',
          'Informer sur le niveau d’endettement et de richesse du pays',
          'Fixer le taux d’intérêt pratiqué par les banques',
        ],
        correct_index: 3,
        explanation: 'La comptabilité nationale mesure et informe (développement, croissance, consommation, épargne, investissement, dette, richesse) ; elle ne fixe aucun taux d’intérêt.',
      },
      {
        prompt: 'Une branche est un ensemble d’entreprises (ou de parties d’entreprises) qui :',
        options: [
          'Ont la même activité principale',
          'Fabriquent le même type de produit',
          'Appartiennent au même propriétaire',
          'Sont installées dans la même région',
        ],
        correct_index: 1,
        explanation: 'La branche regroupe les productions d’un même type de produit. « Même activité principale » est la définition du secteur.',
      },
      {
        prompt: 'Une brasserie fabrique surtout de la bière, mais aussi de l’eau minérale. Comment la comptabilité nationale la classe-t-elle ?',
        options: [
          'Dans deux secteurs différents',
          'Dans le seul secteur et la seule branche de la bière',
          'Dans un seul secteur (celui de son activité principale), ses deux productions relevant de deux branches différentes',
          'Dans aucune branche, puisqu’elle fabrique plusieurs produits',
        ],
        correct_index: 2,
        explanation: 'Une entreprise appartient à un seul secteur, celui de son activité principale ; chacune de ses productions est rangée dans la branche du produit correspondant.',
      },
      {
        prompt: 'L’exploitation pétrolière appartient au secteur :',
        options: ['Primaire', 'Secondaire', 'Tertiaire', 'Quaternaire'],
        correct_index: 0,
        explanation: 'Le secteur primaire englobe les activités du sol et du sous-sol ; l’exploitation pétrolière et minière sont des activités du sous-sol.',
      },
      {
        prompt: 'La Brasco et les Grands Moulins du Kouilou sont des exemples d’entreprises du secteur :',
        options: ['Primaire', 'Tertiaire', 'Quaternaire', 'Secondaire'],
        correct_index: 3,
        explanation: 'Ce sont des entreprises industrielles qui transforment des produits du secteur primaire : elles relèvent du secteur secondaire.',
      },
      {
        prompt: 'À qui doit-on la classification de l’activité économique en secteurs primaire, secondaire et tertiaire ?',
        options: ['Jean Fourastié', 'Colin Clark', 'Wassily Leontief', 'François Quesnay'],
        correct_index: 1,
        explanation: 'C’est l’économiste australien Colin Clark qui l’a proposée ; elle a ensuite été reprise par Jean Fourastié (travaux élaborés entre 1930 et 1950).',
      },
      {
        prompt: 'Sur quel critère Jean Fourastié classe-t-il les secteurs d’activité ?',
        options: [
          'La nature de l’activité',
          'La taille des entreprises',
          'Le degré de progrès technique',
          'L’origine des capitaux',
        ],
        correct_index: 2,
        explanation: 'Fourastié reprend les trois secteurs de Clark mais les classe selon le degré de progrès technique. Le critère de Clark, lui, est la nature de l’activité.',
      },
      {
        prompt: 'Selon Jean Fourastié, quel secteur connaît le progrès technique le plus élevé ?',
        options: ['Le secondaire', 'Le primaire', 'Le tertiaire', 'Les trois secteurs au même degré'],
        correct_index: 0,
        explanation: 'Pour Fourastié : primaire = progrès technique moyen, secondaire = élevé, tertiaire = faible ou nul.',
      },
      {
        prompt: 'Pourquoi le secteur tertiaire congolais est-il appelé « secteur refuge » ?',
        options: [
          'Parce qu’il est réservé aux réfugiés',
          'Parce qu’il est le plus moderne de l’économie',
          'Parce qu’il ne paie pas d’impôts',
          'Parce qu’il occupe une grande part de la population, souvent dans de petits métiers informels',
        ],
        correct_index: 3,
        explanation: 'Il accueille une part importante de la population en dehors du transport, du commerce et de l’administration, avec des petits boulots et petits métiers qui échappent au contrôle de l’État.',
      },
      {
        prompt: 'Laquelle de ces causes du faible développement du secteur secondaire au Congo est ENDOGÈNE ?',
        options: [
          'Une conjoncture internationale défavorable',
          'La mauvaise gestion et les détournements',
          'La baisse des prix mondiaux',
          'La crise économique dans les pays voisins',
        ],
        correct_index: 1,
        explanation: 'Une cause endogène vient de l’intérieur : mauvaise gestion, mauvais choix des investissements, détournements, pléthore des effectifs, laxisme, impunité. La conjoncture internationale est une cause exogène.',
      },
      {
        prompt: 'Pourquoi dit-on que le secteur tertiaire est un « fourre-tout » ?',
        options: [
          'Parce qu’on y range toutes les activités qui ne sont ni primaires ni secondaires, ce qui le rend hétérogène',
          'Parce qu’il vend tous les produits fabriqués dans le pays',
          'Parce qu’il emploie le moins de travailleurs',
          'Parce qu’il n’utilise aucune technique',
        ],
        correct_index: 0,
        explanation: 'C’est l’une des limites de la classification : le tertiaire regroupe des activités de natures très différentes, il est hétérogène.',
      },
      {
        prompt: 'Le secteur quaternaire regroupe :',
        options: [
          'L’agriculture et l’élevage modernisés',
          'Les industries lourdes',
          'La communication, la recherche-développement, l’informatique et l’information',
          'Le commerce de détail',
        ],
        correct_index: 2,
        explanation: 'Les nouveaux domaines propres à l’ère post-industrielle justifient leur regroupement dans un nouveau secteur, le quaternaire.',
      },
      {
        prompt: 'Selon quels critères la comptabilité nationale regroupe-t-elle les agents en secteurs institutionnels ?',
        options: [
          'Leur taille et leur chiffre d’affaires',
          'Leur région et leur date de création',
          'Le produit qu’ils fabriquent',
          'Leur fonction principale et leurs ressources principales',
        ],
        correct_index: 3,
        explanation: 'Ménages, sociétés non financières, sociétés financières, administrations publiques et institutions sans but lucratif sont distingués par leur fonction principale et l’origine de leurs ressources.',
      },
    ],
  },
  {
    chapter: 'd12948e8-b0bf-4e89-b8d6-85901897e305',
    title: 'Comptabilité nationale II — Le tableau des échanges interindustriels (TEI)',
    time_limit_sec: 900,
    questions: [
      {
        prompt: 'Qui a mis au point le tableau des échanges interindustriels (TEI) en 1939 ?',
        options: ['François Quesnay', 'Wassily Leontief', 'Jean Fourastié', 'Colin Clark'],
        correct_index: 1,
        explanation: 'Wassily Leontief l’a développé en 1939 (prix Nobel d’économie 1973). L’idée remonte au Tableau économique de François Quesnay (1758).',
      },
      {
        prompt: 'Dans la notation xij d’une case du TEI (ligne i, colonne j), que désigne l’indice i ?',
        options: ['La branche qui achète', 'L’année d’observation', 'La branche qui vend', 'La valeur ajoutée de la branche'],
        correct_index: 2,
        explanation: 'i est le numéro de la ligne : la branche qui vend. j est le numéro de la colonne : la branche qui achète.',
      },
      {
        prompt: 'Dans le TEI de référence du cours, x₃₂ = 600. Cela signifie que :',
        options: [
          'La branche 2 achète à la branche 3 des produits pour 600',
          'La branche 3 achète à la branche 2 des produits pour 600',
          'La branche 2 produit 600 au total',
          'La demande finale de la branche 3 vaut 600',
        ],
        correct_index: 0,
        explanation: 'Ligne 3 = la branche 3 vend ; colonne 2 = la branche 2 achète. La branche 2 achète donc 600 de produits à la branche 3.',
      },
      {
        prompt: 'Dans le TEI de référence, la colonne de la branche 2 contient 300, 900 et 600. Que vaut TCI₂ ?',
        options: ['2 050', '1 200', '3 000', '1 800'],
        correct_index: 3,
        explanation: 'TCI₂ = x₁₂ + x₂₂ + x₃₂ = 300 + 900 + 600 = 1 800. (2 050 est TEI₂, la somme de la ligne 2.)',
      },
      {
        prompt: 'Comment calcule-t-on la valeur ajoutée d’une branche ?',
        options: ['VA = PT + TCI', 'VA = PT − TCI', 'VA = TE − TEI', 'VA = TEI − TCI'],
        correct_index: 1,
        explanation: 'La valeur ajoutée est la production totale moins les consommations intermédiaires : VAj = PTj − TCIj. (TE − TEI donne la demande finale.)',
      },
      {
        prompt: 'À quoi sert la valeur ajoutée d’une branche ?',
        options: [
          'À rémunérer les facteurs de production : salaires, impôts et taxes, intérêts, dividendes…',
          'À acheter les matières premières aux autres branches',
          'À payer les importations',
          'À constituer les stocks',
        ],
        correct_index: 0,
        explanation: 'La valeur ajoutée est l’ensemble des dépenses directement liées à la production : elle sert à rémunérer les facteurs de production.',
      },
      {
        prompt: 'Le total des emplois intermédiaires (TEI) d’une branche est :',
        options: [
          'La somme de sa colonne : ses achats aux branches',
          'Sa production totale',
          'La somme de sa ligne : ses ventes à elle-même et aux autres branches',
          'Sa demande finale',
        ],
        correct_index: 2,
        explanation: 'Le TEI se lit en ligne (les ventes). Il ne faut pas le confondre avec le TCI, qui se lit en colonne (les achats).',
      },
      {
        prompt: 'Lequel de ces éléments NE FAIT PAS partie de la demande finale ?',
        options: [
          'La consommation des ménages',
          'La formation brute de capital fixe',
          'La variation des stocks',
          'Les consommations intermédiaires',
        ],
        correct_index: 3,
        explanation: 'La demande finale comprend la consommation des ménages, la consommation publique, la FBCF, la variation des stocks et, en économie ouverte, les exportations. Les consommations intermédiaires sont utilisées par les branches.',
      },
      {
        prompt: 'Une branche avait un stock initial de 400 et termine l’année avec un stock final de 250. Quelle est la variation des stocks ?',
        options: ['+150', '−150', '650', '−650'],
        correct_index: 1,
        explanation: 'Δ = SF − SI = 250 − 400 = −150 : le stock a diminué.',
      },
      {
        prompt: 'Dans le TEI de référence, TE₁ = 1 000 et TEI₁ = 625. Que vaut la demande finale DF₁ ?',
        options: ['375', '1 625', '625', '350'],
        correct_index: 0,
        explanation: 'DF₁ = TE₁ − TEI₁ = 1 000 − 625 = 375. (350 est la valeur ajoutée VA₁.)',
      },
      {
        prompt: 'Pourquoi la production intermédiaire (PI) est-elle appelée « somme des sommes » ?',
        options: [
          'Parce qu’elle additionne les productions totales',
          'Parce qu’elle additionne les valeurs ajoutées',
          'Parce qu’elle additionne les exportations et les importations',
          'Parce qu’elle est égale à la fois à la somme des TCI et à la somme des TEI',
        ],
        correct_index: 3,
        explanation: 'PI = ΣTCI = ΣTEI : c’est la valeur qui équilibre le total des colonnes et le total des lignes des consommations intermédiaires (4 200 dans le TEI de référence).',
      },
      {
        prompt: 'En économie fermée, le PIB est égal à :',
        options: [
          'La somme des valeurs ajoutées, qui est aussi la somme des demandes finales',
          'La somme des productions totales',
          'La somme des consommations intermédiaires',
          'La production nationale plus la production intermédiaire',
        ],
        correct_index: 0,
        explanation: 'En économie fermée, PIB = ΣVA = ΣDF (2 300 dans le TEI de référence).',
      },
      {
        prompt: 'Dans le TEI de référence, la production nationale vaut 6 500 et la production intermédiaire 4 200. Que vaut le PIB ?',
        options: ['10 700', '2 300', '4 200', '6 500'],
        correct_index: 1,
        explanation: 'PIB = PN − PI = 6 500 − 4 200 = 2 300, ce qui est bien la somme des valeurs ajoutées (350 + 1 200 + 750).',
      },
      {
        prompt: 'Dans le TEI de référence, x₁₂ = 300 et X₂ = 3 000. Que vaut le coefficient technique a₁₂ ?',
        options: ['10', '0,3', '0,1', '0,01'],
        correct_index: 2,
        explanation: 'a₁₂ = x₁₂ / X₂ = 300 / 3 000 = 0,1. Un coefficient technique est toujours compris entre 0 et 1.',
      },
      {
        prompt: 'Le coefficient technique a₂₁ vaut 0,15. Cela signifie que :',
        options: [
          'La branche 2 vend 15 % de sa production à la branche 1',
          'La branche 1 représente 15 % de la production nationale',
          'La valeur ajoutée de la branche 1 vaut 0,15',
          'Pour produire une unité de la branche 1, on utilise 0,15 unité des produits de la branche 2',
        ],
        correct_index: 3,
        explanation: 'aij est la quantité de produit i nécessaire pour produire une unité du produit j : a₂₁ = 150 / 1 000 = 0,15.',
      },
      {
        prompt: 'La branche 1 a une valeur ajoutée de 350 et la somme de ses coefficients techniques (a₁₁ + a₂₁ + a₃₁) vaut 0,65. Quelle est sa production totale X₁ ?',
        options: ['1 000', '538', '227,5', '350'],
        correct_index: 0,
        explanation: 'X₁ = VA₁ / (1 − Σai1) = 350 / (1 − 0,65) = 350 / 0,35 = 1 000.',
      },
      {
        prompt: 'Fusionner les branches 2 et 3 d’un TEI consiste à :',
        options: [
          'Supprimer la plus petite des deux branches',
          'Additionner leurs deux colonnes, puis leurs deux lignes',
          'Diviser la branche 2 en deux sous-branches',
          'Céder la moitié de la branche 2 à la branche 3',
        ],
        correct_index: 1,
        explanation: 'La fusion regroupe deux branches en une seule : on additionne les colonnes (achats) puis les lignes (ventes). PI, PIB et PN ne changent pas.',
      },
      {
        prompt: 'On scinde une branche en deux sous-branches A et B, avec B = 2/3 de A. Quelle part de chaque valeur revient à A ?',
        options: ['2/3', '1/2', '3/5', '2/5'],
        correct_index: 2,
        explanation: 'A + 2/3 A = 5/3 A, donc A reçoit 3/5 de chaque valeur et B les 2/5. Par exemple x₁₂ = 300 donne A = 180 et B = 120.',
      },
      {
        prompt: 'En économie ouverte, les ressources Rj d’une branche sont égales à :',
        options: ['PTj − Mj', 'PTj + Ej', 'PTj + Mj', 'TEIj + VAj'],
        correct_index: 2,
        explanation: 'On ajoute les importations à la production totale : R = PT + M. Les exportations, elles, entrent dans la demande finale.',
      },
      {
        prompt: 'Un pays exporte pour 780 et importe pour 1 000. Sa balance commerciale est :',
        options: ['Excédentaire de 220', 'Équilibrée', 'Déficitaire de 1 780', 'Déficitaire de 220'],
        correct_index: 3,
        explanation: 'S = ΣE − ΣM = 780 − 1 000 = −220 : le solde est négatif, la balance commerciale est déficitaire.',
      },
    ],
  },
]
