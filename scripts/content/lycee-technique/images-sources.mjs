// Images libres (Wikimedia Commons) ajoutées aux cours du lycée technique. Licence et auteur
// sont relus au téléchargement (fetch-images.mjs) dans les métadonnées Commons et affichés
// sous chaque image. On n'utilise que le domaine public, CC0, CC BY et CC BY-SA.
export const SOURCES = {
  // ---------- Économie G2 / G3 / BG ----------
  'eco-marx': { file: 'File:Karl Marx 001.jpg', caption: 'Karl Marx (1818-1883) : pour lui, le mode de production — forces productives et rapports de production — façonne toute la société' },
  'eco-lascaux': { file: 'File:Lascaux painting.jpg', caption: 'Peinture de la grotte de Lascaux (vers 17 000 ans avant notre ère) : les chasseurs-cueilleurs de la société primitive' },
  'eco-feodal': { file: 'File:Les Très Riches Heures du duc de Berry mars.jpg', caption: 'Des paysans travaillent la terre au pied du château du seigneur (Très Riches Heures du duc de Berry, XVe siècle)' },
  'eco-smith': { file: 'File:Adam Smith The Muir portrait (cropped).jpg', caption: 'Adam Smith (1723-1790), père du libéralisme économique' },
  'eco-mur-berlin': { file: 'File:Berlin-Mauerfall-3-10-November-1989.jpg', caption: 'La chute du mur de Berlin (novembre 1989) annonce la fin du bloc socialiste en Europe' },
  'eco-nord-sud': { file: 'File:Global North and Global South.svg', caption: 'Les pays développés du « Nord » et les pays en développement du « Sud »' },
  'eco-idh': { file: 'File:Countries by Human Development Index (2021) 2.png', caption: "L'indice de développement humain (IDH) par pays en 2021 : les valeurs les plus faibles se concentrent en Afrique subsaharienne" },
  // ---------- Économie BG : comptabilité nationale ----------
  'cn-quesnay': { file: 'File:Quesnay Tableau.jpg', caption: 'Le « Tableau économique » de François Quesnay (1758), ancêtre de la comptabilité nationale' },
  'cn-leontief': { file: 'File:Wassily Leontief 1973.jpg', caption: "Wassily Leontief (1906-1999), inventeur du tableau des échanges interindustriels, prix Nobel d'économie 1973" },
  'cn-bois': { file: 'File:Timber for export at the Port of Pointe-Noire, Republic of Congo.jpg', caption: "Secteur primaire : grumes de bois destinées à l'exportation au port de Pointe-Noire" },
  'cn-marche': { file: 'File:Brazzaville-Le Marché.jpg', caption: 'Secteur tertiaire : le marché de Brazzaville (carte postale ancienne)' },

  // ---------- Droit commercial ----------
  'droit-ohada': { file: 'File:SubSaharanAfrica-OHADA.svg', caption: "Les 17 États membres de l'OHADA (en vert ; en vert foncé, la RDC, dernier pays à y adhérer, en 2012)" },

  // ---------- Géographie G2 / G3 / BG ----------
  'geo-guerre-froide': { file: 'File:Cold War alliances mid-1975.svg', caption: 'Le monde partagé en deux blocs vers 1975 : pays capitalistes (OTAN et alliés, en bleu) et pays socialistes (pacte de Varsovie et alliés, en rouge)' },
  'geo-ligne-brandt': { file: 'File:The Brandt Line.png', caption: 'La ligne Brandt sépare les pays développés du « Nord » et les pays en développement du « Sud »' },
  'geo-porte-conteneurs': { file: 'File:MAERSK HANOI Container Ship (Port Koper SIKOP, 2023).jpg', caption: 'Un porte-conteneurs : le transport maritime est le moteur des échanges mondiaux' },
  'geo-bassin-congo': { file: 'File:Map of the Congo River Basin.jpg', caption: 'Le bassin du fleuve Congo : un immense réseau de cours d’eau' },
  'geo-pyramide-congo': { file: 'File:Republic of the Congo single age population pyramid 2020.png', caption: 'Pyramide des âges du Congo en 2020 (hommes en bleu, femmes en rouge) : la base très large montre une population majoritairement jeune' },
  'geo-manioc': { file: "File:Champ de Manioc à Ondolea en territoire d'Aru.jpg", caption: 'Un champ de manioc, principale culture vivrière de l’agriculture traditionnelle en Afrique centrale' },
  'geo-cfco': { file: 'File:Brazzaville-Congo-Ocean Railway-1932.jpg', caption: 'Le Chemin de fer Congo-Océan (CFCO) à Brazzaville en 1932' },
  'geo-odzala': { file: 'File:Loxodonta cyclotis, Odzala-Kokoua National Park, Republic of the Congo 53146541.jpg', caption: "Éléphant de forêt dans le parc national d'Odzala-Kokoua, un atout du tourisme congolais" },

  // ---------- Histoire ----------
  'hist-atlantique': { file: 'File:President Roosevelt and Winston Churchill seated on the quarterdeck of HMS PRINCE OF WALES for a Sunday service during the Atlantic Conference, 10 August 1941. A4811.jpg', caption: 'Roosevelt et Churchill à bord du HMS Prince of Wales lors de la conférence de l’Atlantique (août 1941)' },
  'hist-yalta': { file: 'File:Yalta Conference (Churchill, Roosevelt, Stalin) (B&W).jpg', caption: 'Les « Trois Grands » à Yalta (février 1945) : Churchill, Roosevelt et Staline' },
  'hist-assemblee': { file: 'File:United Nations General Assembly Hall (3).jpg', caption: "La salle de l'Assemblée générale des Nations unies à New York" },
  'hist-conseil': { file: 'File:United Nations Headquarters - Security Council chamber, angled view (cropped).jpg', caption: 'La salle du Conseil de sécurité des Nations unies' },
  'hist-casques-bleus': { file: 'File:MINUSCA peacekeepers in Bangui, April 2018.png', caption: "Casques bleus de la MINUSCA, mission de maintien de la paix de l'ONU, à Bangui (Centrafrique) en 2018" },
  'hist-pont-aerien': { file: 'File:C-54 landing at Tempelhof.jpg', caption: 'Blocus de Berlin (1948-1949) : un avion du pont aérien atterrit à Tempelhof sous le regard des Berlinois' },
  'hist-vienne-1961': { file: 'File:Kennedy and Khrushchev at Vienna Meeting - NARA - 193203.jpg', caption: 'Kennedy et Khrouchtchev au sommet de Vienne (juin 1961)' },
  'hist-decolonisation': { file: 'File:Africa independence dates.svg', caption: "Les dates d'indépendance des pays africains" },

  // ---------- Vie d'entreprise ----------
  've-offre-demande': { file: 'File:Offre-demande-equilibre.svg', caption: "L'équilibre du marché : le prix d'équilibre se lit à l'intersection de la courbe d'offre et de la courbe de demande" },

  // ---------- Comptabilité analytique : schémas du polycopié (cache/<clé>.png, découpés dans le PDF) ----------
  'cag-st-1': { local: 'cag-st-1', caption: 'Schéma technique de l’application 1 : une matière M, un atelier, un produit fini A' },
  'cag-st-2': { local: 'cag-st-2', caption: 'Schéma technique de l’application 2 : le produit « TALK »' },
  'cag-st-3': { local: 'cag-st-3', caption: 'Schéma technique de l’application 3 : les biscuits de la société « JBM »' },
  'cag-st-4': { local: 'cag-st-4', caption: 'Schéma technique : matières A et B, ateliers 1 et 2, produits X et Y' },
  'cag-st-5': { local: 'cag-st-5', caption: 'Schéma technique : matières M et N, ateliers 1, 2 et 3, produit fini R' },
  'cag-sr-1': { local: 'cag-sr-1', caption: 'Détermination graphique du seuil de rentabilité : la marge sur coût variable couvre les charges fixes à partir de SR = 4 800 000', credit: 'Graphique : d’après l’exemple du cours (M/CV = 0,4375 CA ; charges fixes = 2 100 000)' },
  'cag-sr-2': { local: 'cag-sr-2', caption: 'Graphique de l’exemple 2 (polycopié d’origine)' },

  // ---------- Philosophie G2 : planches de portraits ----------
  'philo-g2-1': { planche: ['aristote', 'kant', 'hegel'], caption: 'Penseurs cités dans ce chapitre : Aristote, Kant, Hegel' },
  'philo-g2-2': { planche: ['descartes', 'spinoza', 'hegel', 'freud'], caption: 'Penseurs cités dans ce chapitre : Descartes, Spinoza, Hegel, Freud' },
  'philo-g2-3': { planche: ['descartes', 'locke', 'hume', 'kant'], caption: 'Penseurs cités dans ce chapitre : Descartes (rationalisme), Locke et Hume (empirisme), Kant (criticisme)' },
  'philo-g2-4': { planche: ['aristote', 'marx', 'heidegger'], caption: 'Penseurs cités dans ce chapitre : Aristote, Marx, Heidegger' },
  'philo-g2-5': { planche: ['hegel', 'marx'], caption: "Deux visions du sens de l'histoire : Hegel (l'Esprit) et Marx (la lutte des classes)" },
  // ---------- Mathématiques générales : nombres complexes ----------
  'cplx-modarg': { file: 'File:Complex number illustration modarg.svg', caption: 'Le point M d’affixe z = a + ib : son module r = OM et son argument φ, angle entre l’axe réel et OM' },
  'cplx-conjugue': { file: 'File:Complex conjugate picture.svg', caption: 'Un nombre complexe z et son conjugué : leurs images sont symétriques par rapport à l’axe réel' },
  'cplx-euler': { file: "File:Euler's formula.svg", author: 'Gunther, adapté par Wereon', caption: 'Sur le cercle de rayon 1, le point d’argument φ a pour affixe e^(iφ) = cos φ + i sin φ' },
  'cplx-racines': { file: 'File:3rd roots of unity on the complex plane.svg', caption: 'Les trois racines cubiques de 1 : sur un même cercle, elles forment un triangle équilatéral' },
  // ---------- Mathématiques générales : algèbre linéaire ----------
  'al-sous-espaces': { file: 'File:Linear subspaces with shading.svg', caption: 'Dans l’espace, les droites et les plans passant par l’origine sont des sous-espaces vectoriels ; deux plans se coupent selon une droite vectorielle' },
  'al-noyau-image': { file: 'File:Kernel and image of map f in real plane.svg', caption: 'Pour f(x ; y) = (−3x + 3y ; x − y), le noyau est la droite dirigée par (1 ; 1) et l’image la droite dirigée par (−3 ; 1)' },
  'al-produit': { file: 'File:Matrix multiplication diagram 2.svg', caption: 'Produit de deux matrices : le coefficient de la ligne i et de la colonne j s’obtient en combinant la ligne i de la première matrice avec la colonne j de la seconde' },

  'trigo-cercle': { file: 'File:Unit circle angles color.svg', caption: 'Le cercle trigonométrique : angles remarquables en degrés et en radians, avec leurs cosinus et sinus' },

  'philo-g2-6': { planche: ['hobbes', 'rousseau', 'montesquieu', 'weber'], caption: 'Penseurs cités dans ce chapitre : Hobbes, Rousseau, Montesquieu, Weber' },
}

// Portraits des planches (domaine public ou CC BY-SA ; nom affiché sous chaque portrait)
export const PORTRAITS = {
  socrate: { file: 'File:Socrates Louvre.jpg', name: 'Socrate' },
  aristote: { file: 'File:Aristotle Altemps Inv8575.jpg', name: 'Aristote' },
  descartes: { file: 'File:Frans Hals - Portret van René Descartes.jpg', name: 'Descartes' },
  spinoza: { file: 'File:Spinoza.jpg', name: 'Spinoza' },
  hobbes: { file: 'File:Thomas Hobbes (portrait).jpg', name: 'Hobbes' },
  locke: { file: 'File:John Locke by Sir Godfrey Kneller, Bt.jpg', name: 'Locke' },
  hume: { file: 'File:David Hume Ramsay.jpg', name: 'Hume' },
  montesquieu: { file: 'File:Montesquieu 1.png', name: 'Montesquieu' },
  rousseau: { file: 'File:Jean-Jacques Rousseau (painted portrait).jpg', name: 'Rousseau' },
  kant: { file: 'File:Immanuel Kant (portrait).jpg', name: 'Kant' },
  hegel: { file: 'File:Hegel portrait by Schlesinger 1831.jpg', name: 'Hegel' },
  marx: { file: 'File:Karl Marx 001.jpg', name: 'Marx' },
  freud: { file: 'File:Sigmund Freud, by Max Halberstadt (cropped).jpg', name: 'Freud' },
  weber: { file: 'File:Max Weber, 1918.jpg', name: 'Weber' },
  heidegger: { file: 'File:Heidegger 4 (1960) cropped.jpg', name: 'Heidegger' },
}
