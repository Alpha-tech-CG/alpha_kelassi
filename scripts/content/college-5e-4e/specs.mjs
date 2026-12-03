/**
 * Compléments des cours de 5e et 4e :
 *  - MISSING_SOLUTIONS : corrigés absents de la source (constructions, schémas) ;
 *    clé « fichier-classe#numéro de leçon#numéro d'exercice ».
 *  - ILLUSTRATIONS : images de chaque leçon (clé « classe/fichier/numéro »).
 *    { img, near? } : l'image est placée après le paragraphe qui contient `near`
 *    dans « Je retiens » (ou « J'observe »), sinon à la fin de « Je retiens ».
 *    Les images viennent de images-sources.mjs (Wikimedia Commons) ou de figures.mjs (dessinées).
 */

export const MISSING_SOLUTIONS = {
  'mathematiques-5e#9#2': `On trace [EF] de 5 cm, puis, au rapporteur, l'angle EFG = 60° et [FG] de 3 cm. On complète en traçant par E la parallèle à (FG) et par G la parallèle à (EF) : elles se coupent en H. (On peut aussi reporter EH = FG = 3 cm et GH = EF = 5 cm au compas.)

{{img:m5-construction-efgh}}`,
  'physique-chimie-5e#6#1': `La pile, l'interrupteur et les deux lampes forment **une seule boucle** : on les dessine les uns à la suite des autres.

{{img:p5-serie}}`,
  'physique-chimie-5e#6#2': `Chaque lampe est sur **sa propre branche** ; l'interrupteur est placé sur la partie commune du circuit (entre la pile et le premier nœud), si bien qu'il commande les deux lampes à la fois.

{{img:p5-derivation}}`,
  'svt-4e#11#1': `De bas en haut : la **chambre magmatique** (réservoir de magma en profondeur), la **cheminée** (conduit par où monte le magma), le **cratère** (ouverture au sommet), la **coulée de lave** (sur les flancs) et le **panache** de gaz et de cendres (au-dessus du cratère).

{{img:s4-volcan-schema}}`,
}

const L = (...imgs) => imgs.map((x) => (typeof x === 'string' ? { img: x } : x))

export const ILLUSTRATIONS = {
  // ---------- Mathématiques 5e ----------
  '5e/mathematiques/1': L({ img: 'm5-droite-graduee', near: 'droite graduée' }, 'm5-repere'),
  '5e/mathematiques/2': L({ img: 'm5-addition-relatifs', near: 'Signes contraires' }),
  '5e/mathematiques/3': L({ img: 'm5-fractions-egales', near: 'On ne change pas une fraction' }),
  '5e/mathematiques/4': L({ img: 'm5-fractions-somme', near: 'Même dénominateur' }),
  '5e/mathematiques/5': L({ img: 'm5-fraction-produit', near: 'Produit de deux fractions' }),
  '5e/mathematiques/6': L('m5-distributivite'),
  '5e/mathematiques/7': L('m5-proportionnalite'),
  '5e/mathematiques/8': L('m5-symetrie-centrale'),
  '5e/mathematiques/9': L({ img: 'm5-parallelogramme', near: 'les angles opposés sont' }, 'm5-quadrilateres'),
  '5e/mathematiques/10': L('m5-triangle-angles', 'm5-mediatrices'),
  '5e/mathematiques/11': L({ img: 'm5-aires', near: 'Périmètre du cercle' }, 'm5-solides'),
  '5e/mathematiques/12': L('m5-diagrammes'),
  // ---------- Mathématiques 4e ----------
  '4e/mathematiques/1': L({ img: 'm4-regle-signes', near: 'Produit de deux relatifs' }),
  '4e/mathematiques/3': L({ img: 'm4-puissances-10', near: 'Puissances de 10' }),
  '4e/mathematiques/4': L({ img: 'm4-double-distributivite', near: 'Double distributivité' }),
  '4e/mathematiques/5': L({ img: 'm4-balance', near: 'Règles' }),
  '4e/mathematiques/6': L('m4-distance-duree'),
  '4e/mathematiques/7': L({ img: 'm4-pythagore', near: 'Théorème de Pythagore' }),
  '4e/mathematiques/8': L({ img: 'm4-droite-milieux', near: 'coupe le troisième côté en son milieu' }, 'm4-thales'),
  '4e/mathematiques/9': L({ img: 'm4-cosinus', near: 'côté adjacent' }),
  '4e/mathematiques/10': L({ img: 'm4-cercle-rectangle', near: 'médiane' }, 'm4-distance-tangente'),
  '4e/mathematiques/11': L('m4-pyramide-cone'),
  '4e/mathematiques/12': L('m4-mediane'),
  // ---------- Physique-chimie 5e ----------
  '5e/physique-chimie/1': L('p5-changements-etat', 'p5-paliers'),
  '5e/physique-chimie/2': L({ img: 'p5-eprouvette', near: 'Volume d\'un solide' }, 'p5-balance'),
  '5e/physique-chimie/3': L('p5-flotte-coule'),
  '5e/physique-chimie/4': L({ img: 'p5-decantation-filtration', near: 'Techniques de séparation' }),
  '5e/physique-chimie/5': L({ img: 'p5-circuit-simple', near: 'boucle fermée' }, { img: 'p5-symboles', near: 'Symboles normalisés' }),
  '5e/physique-chimie/6': L('p5-serie', 'p5-derivation'),
  '5e/physique-chimie/7': L('p5-amperemetre'),
  '5e/physique-chimie/8': L('p5-voltmetre'),
  '5e/physique-chimie/9': L('p5-faisceaux'),
  '5e/physique-chimie/10': L('p5-ombres', 'p5-phases-lune', 'p5-eclipses'),
  '5e/physique-chimie/11': L('p5-joint'),
  '5e/physique-chimie/12': L({ img: 'p5-bougie', section: 'observe' }, 'p5-triangle-feu'),
  // ---------- Physique-chimie 4e ----------
  '4e/physique-chimie/1': L({ img: 'p4-modele-etats', near: 'Modèle moléculaire des états' }, 'p4-molecules'),
  '4e/physique-chimie/2': L({ img: 'p4-composition-air', near: 'Composition de l\'air' }, 'p4-barometre'),
  '4e/physique-chimie/3': L('p4-reaction-methane'),
  '4e/physique-chimie/4': L('p4-echelle-ph', 'p4-papier-ph'),
  '4e/physique-chimie/5': L('p4-resistances', 'p4-loi-ohm'),
  '4e/physique-chimie/6': L('p4-compteur'),
  '4e/physique-chimie/7': L('p4-tension-alternative', 'p4-oscilloscope'),
  '4e/physique-chimie/8': L('p4-aimant', 'p4-limaille'),
  '4e/physique-chimie/9': L('p4-chronophotographie'),
  '4e/physique-chimie/10': L('p4-poids', 'p4-dynamometre'),
  '4e/physique-chimie/11': L('p4-lentille', 'p4-loupe'),
  '4e/physique-chimie/12': L('p4-prisme', 'p4-arc-en-ciel'),
  // ---------- SVT 5e ----------
  '5e/svt/1': L({ img: 's5-foret', section: 'situation' }, { img: 's5-chaine-alimentaire', near: 'Algues → têtard' }, 's5-elephant'),
  '5e/svt/2': L('s5-branchies', 's5-trachees'),
  '5e/svt/3': L('s5-appareil-respiratoire'),
  '5e/svt/4': L('s5-echanges-plante'),
  '5e/svt/6': L('s5-fleur'),
  '5e/svt/7': L('s5-germination'),
  '5e/svt/8': L('s5-manioc', 's5-fraisier'),
  '5e/svt/9': L('s5-profil-sol'),
  '5e/svt/11': L('s5-laterite', 's5-granite', 's5-gres', 's5-calcaire'),
  '5e/svt/12': L('s5-anophele', 's5-moustiquaire'),
  // ---------- SVT 4e ----------
  '4e/svt/1': L('s4-assiette'),
  '4e/svt/2': L({ img: 's4-digestif', near: 'Le tube digestif' }),
  '4e/svt/3': L('s4-villosite'),
  '4e/svt/4': L('s4-coeur', 's4-double-circulation'),
  '4e/svt/5': L('s4-sang'),
  '4e/svt/6': L('s4-urinaire'),
  '4e/svt/7': L('s4-genital-f'),
  '4e/svt/9': L('s4-nerveux', 's4-oeil'),
  '4e/svt/11': L('s4-volcan-schema', 's4-nyiragongo'),
  '4e/svt/12': L('s4-seisme', 's4-sismogramme'),
  // ---------- Français 5e ----------
  '5e/francais/1': L({ img: 'f5-griot', section: 'situation' }, { img: 'f5-schema-narratif', near: 'Le schéma narratif' }),
  '5e/francais/2': L('f5-fonctions'),
  '5e/francais/3': L('f5-temps-recit'),
  '5e/francais/5': L({ img: 'f5-rimes', near: 'rimes croisées' }),
  '5e/francais/6': L({ img: 'f5-propositions', near: 'subordonnées' }),
  '5e/francais/8': L('f5-lettre-officielle'),
  '5e/francais/10': L('f5-participe-passe'),
  '5e/francais/11': L({ img: 'f5-formation-mots', near: 'Une **famille de mots**' }),
  '5e/francais/12': L({ img: 'f5-pirogue', section: 'situation' }),
  // ---------- Français 4e ----------
  '4e/francais/1': L({ img: 'f4-marche', section: 'situation' }),
  '4e/francais/2': L('f4-relative'),
  '4e/francais/4': L('f4-resume'),
  '4e/francais/5': L({ img: 'f4-etudiant-noir', near: 'La Négritude' }, { img: 'f4-senghor', near: 'La Négritude' }),
  '4e/francais/7': L('f4-discours'),
  '4e/francais/8': L('f4-argumentation'),
  '4e/francais/9': L({ img: 'f4-romanciers', near: 'roman africain francophone' }),
  '4e/francais/11': L('f4-voix-passive'),
  '4e/francais/12': L('f4-plan-argumentatif'),
  // ---------- Anglais ----------
  '5e/anglais/2': L('a5-routine'),
  '5e/anglais/3': L({ img: 'a5-marche', section: 'situation' }),
  '5e/anglais/5': L({ img: 'a5-brazzaville', section: 'situation' }, 'a5-directions'),
  '5e/anglais/7': L({ img: 'a5-train', section: 'situation' }),
  '5e/anglais/8': L('a5-gorille'),
  '4e/anglais/1': L('a4-present-perfect'),
  '4e/anglais/2': L('a4-past-continuous'),
  '4e/anglais/6': L({ img: 'a4-deforestation', section: 'situation' }),
  '4e/anglais/11': L('a4-email'),
  // ---------- Histoire-géographie 5e ----------
  '5e/histoire-geographie/1': L('h5-kaaba', 'h5-expansion-islam'),
  '5e/histoire-geographie/2': L('h5-mali-carte', 'h5-mansa-moussa', 'h5-djinguereber'),
  '5e/histoire-geographie/3': L('g5-relief'),
  '5e/histoire-geographie/4': L('g5-climats'),
  '5e/histoire-geographie/5': L('h5-kongo-carte', 'h5-mbanza-kongo'),
  '5e/histoire-geographie/6': L('h5-loango-carte', 'h5-bateke'),
  '5e/histoire-geographie/7': L('g5-densite'),
  '5e/histoire-geographie/8': L('g5-cacao'),
  '5e/histoire-geographie/9': L('h5-caravelle', 'h5-padrao'),
  '5e/histoire-geographie/10': L({ img: 'h5-commerce-triangulaire', near: 'Le commerce triangulaire' }, 'h5-brookes'),
  '5e/histoire-geographie/11': L('g5-cuivre'),
  '5e/histoire-geographie/12': L('g5-cemac'),
  // ---------- Histoire-géographie 4e ----------
  '4e/histoire-geographie/1': L('h4-vitruve', 'h4-gutenberg', 'h4-luther'),
  '4e/histoire-geographie/2': L('h4-bastille', 'h4-ddhc'),
  '4e/histoire-geographie/3': L('g4-europe-relief'),
  '4e/histoire-geographie/4': L('g4-ue'),
  '4e/histoire-geographie/5': L('h4-vapeur'),
  '4e/histoire-geographie/6': L('h4-brazza', 'h4-stanley'),
  '4e/histoire-geographie/7': L('g4-usa-relief', 'g4-new-york'),
  '4e/histoire-geographie/8': L('g4-bresil-relief', 'g4-amazonie', 'g4-sao-paulo'),
  '4e/histoire-geographie/9': L('h4-berlin', 'h4-afrique-1913'),
  '4e/histoire-geographie/10': L({ img: 'h4-aef', near: 'Afrique-Équatoriale française' }, { img: 'h4-cfco', near: 'Congo-Océan' }),
  '4e/histoire-geographie/11': L('g4-chine-relief', 'g4-shanghai'),
  '4e/histoire-geographie/12': L('g4-tokyo'),
}
