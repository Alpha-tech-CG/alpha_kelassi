// Chapitre 6 — Réactions d'estérification, d'hydrolyse et de saponification
const T_ESTER = `| | Acide | Alcool | Ester | Eau |
|:---|:---:|:---:|:---:|:---:|
| À $t = 0$ | $n_0$ | $n_0$ | $0$ | $0$ |
| À l'équilibre | $n_0 - x_{\\text{éq}}$ | $n_0 - x_{\\text{éq}}$ | $x_{\\text{éq}}$ | $x_{\\text{éq}}$ |`
const T_HYDRO = `$$\\text{Ester} + \\text{H}_2\\text{O} \\rightleftharpoons \\text{Acide carboxylique} + \\text{Alcool}$$

| | Ester | Eau | Acide carboxylique | Alcool |
|:---|:---:|:---:|:---:|:---:|
| À $t = 0$ | $n^0_{\\text{est}}$ | $n^0_{\\text{H}_2\\text{O}}$ | $0$ | $0$ |
| À l'équilibre | $n^0_{\\text{est}} - x$ | $n^0_{\\text{H}_2\\text{O}} - x$ | $x$ | $x$ |`

export default {
  h: {
    1: '## I- Réaction d\'estérification',
    7: '### 1) Définition',
    16: '### 2) Équation générale bilan',
    38: '(acide éthanoïque + éthanol $\\rightleftharpoons$ éthanoate d\'éthyle + eau)',
    43: '### 3) Caractéristiques de la réaction',
    50: '- lente ;',
    53: '- limitée ;',
    56: '- athermique.',
    61: '### 4) Constante d\'équilibre',
    78: '**a) Valeurs de la constante d\'équilibre (mélange équimolaire)**',
    83: '**Alcool primaire ($I^{\\text{er}}$) :**',
    88: '**Alcool secondaire ($II^{\\text{e}}$) :**',
    93: '**Alcool tertiaire ($III^{\\text{e}}$) :**',
    100: '### 5) Rendement d\'une réaction d\'estérification',
    102: '**a) Définition et expression du rendement**',
    119: '**b) Influence des proportions initiales des réactifs (mélange non équimolaire)**',
    125: '**c) Influence de l\'élimination au fur et à mesure d\'un des produits**',
    128: 'En éliminant l\'eau formée (par distillation ou à l\'aide d\'un déshydratant), on déplace l\'équilibre dans le sens direct (loi de modération ou de Le Chatelier), ce qui permet d\'augmenter considérablement le rendement de la réaction.',
    132: '### 6) Relation entre la constante d\'équilibre $K$ et le rendement $r$',
    137: T_ESTER,
    167: '**Remarques :**',
    170: '**R1 :** pour un mélange équimolaire, le rendement dépend de la classe de l\'alcool utilisé :',
    173: '- si l\'alcool utilisé est primaire ($I^{\\text{er}}$) : $r \\simeq 67\\%$ ;',
    176: '- si l\'alcool utilisé est secondaire ($II^{\\text{e}}$) : $r \\simeq 60\\%$ ;',
    179: '- si l\'alcool utilisé est tertiaire ($III^{\\text{e}}$) : $r \\simeq 5\\%$.',
    182: '**R2 :** pour un mélange non équimolaire, les rendements obtenus sont supérieurs à ceux d\'un mélange équimolaire :',
    185: '- si l\'alcool utilisé est primaire ($I^{\\text{er}}$) : $r > 67\\%$ ;',
    188: '- si l\'alcool utilisé est secondaire ($II^{\\text{e}}$) : $r > 60\\%$ ;',
    191: '- si l\'alcool utilisé est tertiaire ($III^{\\text{e}}$) : $r > 10\\%$.',
    194: '## II- Réaction d\'hydrolyse',
    203: '### 1) Équation de la réaction',
    207: '$$\\text{R-COO-R\'} + \\text{H}_2\\text{O} \\rightleftharpoons \\text{R-COOH} + \\text{R\'-OH}$$\n\n(ester + eau $\\rightleftharpoons$ acide carboxylique + alcool)',
    213: '### 2) Caractéristiques d\'une réaction d\'hydrolyse d\'un ester',
    216: 'Les réactions d\'hydrolyse d\'un ester ont les mêmes caractéristiques que les réactions d\'estérification : elles sont lentes, athermiques, réversibles ou limitées.',
    219: '### 3) Rendement d\'une réaction d\'hydrolyse\n\n' + T_HYDRO,
    245: 'Pour un mélange initial équimolaire ($n^0_{\\text{est}} = n^0_{\\text{H}_2\\text{O}}$) :',
    248: '- $r\' = 33\\%$ si l\'alcool formé est primaire ;\n- $r\' = 40\\%$ si l\'alcool formé est secondaire ;',
    251: '- $r\' = 95\\%$ si l\'alcool formé est tertiaire.',
    254: '## III- Réaction de saponification',
    257: '### 1) Définition',
    260: 'Une réaction de saponification est une réaction entre un ester et une base forte, conduisant à la formation d\'un sel (carboxylate) et d\'un alcool.',
    263: '### 2) Équation de la réaction',
    279: '(propanoate de méthyle $\\longrightarrow$ propanoate de sodium + méthanol)',
    282: '### 3) Obtention du glycérol\n\nLe glycérol ou propanetriol est fabriqué par saponification des huiles ou des graisses. Parmi ces huiles, la palmitine a pour formule :',
    288: '**Équation de la saponification**',
  },
  box: [
    [73, 73, '📐 Constante d\'estérification'],
    [110, 115, '📐 Rendement'],
    [150, 150, '📐 Relation entre $K$ et $r$'],
    [242, 242, '📐 Rendement d\'hydrolyse'],
  ],
}
