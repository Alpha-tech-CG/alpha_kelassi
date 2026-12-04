// Corrections ciblées du lot 3 (comptabilité analytique, comptabilité financière, statistiques).
//
// Ces cours viennent des polycopiés « Mes cours à la maison » (METPFQE) convertis depuis le PDF :
// les schémas techniques y étaient devenus des tableaux de fragments, et une partie des tableaux
// de calcul (plusieurs lignes empilées dans une case) est illisible. Les tableaux dont on retrouve
// à coup sûr l'original dans le PDF (mêmes nombres) sont remplacés par l'image de ce tableau
// (specs/lot3-tables.json, figures-lot3.json) ; les autres restent en texte.
import { readFileSync } from 'fs'

const tables = JSON.parse(readFileSync(new URL('./lot3-tables.json', import.meta.url), 'utf8'))
const NOTE = '\n\n> **💡 Tableaux de calcul**  \n> Les tableaux de calcul présentés en image sont reproduits depuis le polycopié « Mes cours à la maison » (METPFQE) : leur mise en page ne résistait pas à la conversion en texte.\n'

const spec = {
  // ── Comptabilité analytique, chap. I : schémas techniques des applications 1 à 3 ──
  ba631a10: [
    [/\| Achat MP « \| {2}\| M » \|[\s\S]*?PF : Produit fini \|\n/, '{{img:cag-st-1}}\n'],
    [/\| Achat MP « \| P » \|[\s\S]*?\| \(PF « \| TALK »\) \|[^\n]*\n\nStockage PF\nPF «TALK »\n/, '{{img:cag-st-2}}\n\n'],
    [/Je présente le schéma technique\nStockage Stockage Stockage Stockage\nsucre farine beurre chocolat\n\n[\s\S]*?\| Vente M Cho au Gabon \| {2}\| Vente M Cho au Tchad \|\n/, 'Je présente le schéma technique\n\n{{img:cag-st-3}}\n'],
  ],
  // chap. II : schéma technique de l'exercice de synthèse
  '71985ac5': [
    ['Je présente le schéma technique\n\nStockage A Stockage B\nATELIER N° 1\nStockage PSF\nATELIER N° 2\nStockage X Stockage Y\nVente X Vente Y\n', 'Je présente le schéma technique\n\n{{img:cag-st-4}}\n'],
  ],
  // chap. III : le graphique du seuil de rentabilité avait disparu (seules ses étiquettes restaient)
  '1aa6cb84': [
    [String.raw`Exemple $: Y_{1}$ = 0,4375x $et Y_{2}$ = 2.100.000`, String.raw`Exemple : $Y_{1} = 0{,}4375x$ et $Y_{2} = 2\,100\,000$`],
    [String.raw`0,4375x = 2.100.000 ; X = $\frac{2 . 100 . 000}{0 , 4375}$ ; X = 4.800.000`, String.raw`$0{,}4375x = 2\,100\,000$, d’où $x = \dfrac{2\,100\,000}{0{,}4375} = 4\,800\,000$.`],
    ['coûts\nM/CV\nZone de profit\nO SR qtés\n', '\n{{img:cag-sr-1}}\n\n'],
    ['Coûts\nm/cv\n2M\n1M cf\n0 1M 2M 3M 4M 5M CA\n', '\n{{img:cag-sr-2}}\n\n'],
  ],
  // chap. V : schéma technique (sur deux pages dans le polycopié)
  a925eca8: [
    [/Schéma technique\nStockage M Stockage N\n\n[\s\S]*?\nStockage PF\nR 66\n/, '**Schéma technique**\n\n{{img:cag-st-5}}\n'],
  ],
}

// tableaux remplacés par leur image (+ une note en fin de leçon)
for (const [k, list] of Object.entries(tables)) {
  spec[k] = [...(spec[k] ?? []), ...list, [/\s*$/, NOTE]]
}

export default spec
