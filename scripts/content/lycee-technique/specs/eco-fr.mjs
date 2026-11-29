// Corrections ciblées du lot Économie + Français (appliquées avant la remise en forme).
// Les en-têtes de fiche égarés en fin de leçon sont traités par la règle générale de tool.mjs.
const img = (key) => `\n\n{{img:${key}}}\n\n`

export default {
  // ── Économie G2 (= BG, copies liées en G3) ──
  // Chap. I : deux parties « III » → la seconde devient IV ; portrait de Marx au mode de production.
  d49f17f4: [
    ['### III- Formation économique et sociale (F.E.S)', '### IV – Formation économique et sociale (F.E.S)'],
    ['### III – Le mode de production\n', `### III – Le mode de production\n${img('eco-marx')}`],
  ],
  // Chap. II : images de la société primitive et de la société féodale.
  ee5155a2: [
    ['### I – La société primitive\n', `### I – La société primitive\n${img('eco-lascaux')}`],
    ['### III – La société féodale\n', `### III – La société féodale\n${img('eco-feodal')}`],
  ],
  // Chap. III : Adam Smith (capitalisme libéral), chute du mur de Berlin (fin du bloc socialiste).
  f6a4b678: [
    ['### I – Le système capitaliste\n', `### I – Le système capitaliste\n${img('eco-smith')}`],
    ['### II – Le système socialiste\n', `### II – Le système socialiste\n${img('eco-mur-berlin')}`],
  ],
  // Chap. IV : parties numérotées 1-, 2-, III- → I, II, III ; carte Nord / Sud.
  '4bef5382': [
    ['1-Les facteurs externes ou exogènes du sous-développement', `${img('eco-nord-sud')}### I – Les facteurs externes ou exogènes du sous-développement`],
    ['2-Les facteurs internes ou les facteurs endogènes du sous-développement', '### II – Les facteurs internes ou endogènes du sous-développement'],
    ['### III- les mécanismes du sous-développement', '### III – Les mécanismes du sous-développement'],
  ],
  // Chap. V : la leçon se terminait par les pages de crédits du polycopié METPFQE
  // (institution, partenaires, opérateurs de saisie, bibliographie) ; carte de l'IDH.
  '8b229616': [
    [/\nSUPERVISION ET COORDINATION\n[\s\S]*$/, '\n'],
    ['II-Les caractéristiques sociales et démographiques', `${img('eco-idh')}II-Les caractéristiques sociales et démographiques`],
  ],

  // ── Économie BG : comptabilité nationale (rédigée au propre le 27/11 : images seulement) ──
  '53054679': [
    ['Exemples au Congo : les pêcheries maritimes, Agri-Congo, les sociétés d\'exploitation forestière.\n', `Exemples au Congo : les pêcheries maritimes, Agri-Congo, les sociétés d'exploitation forestière.\n${img('cn-bois')}`],
    ['Exemples : les supermarchés, les banques, les transports, les assurances.\n', `Exemples : les supermarchés, les banques, les transports, les assurances.\n${img('cn-marche')}`],
  ],
  '60e5c322': [
    ['### I. Définition\n', `${img('cn-quesnay')}### I. Définition\n${img('cn-leontief')}`],
  ],
  __keep: ['53054679', '60e5c322'],
  __skip: ['de4cb954', '6138ff6d'],

  // ── Français G3 / BG / R ──
  // Chap. I argumentation : « Arg. » du point 3 avait glissé sous la fraction de « Thèse ».
  '60e73026': [
    [String.raw`- 2. $\frac{Thèse}{Arg .}$ Le statut`, '- 2. Thèse : Le statut'],
    ['- 3. 1 : il ne requiert', '- 3. Arg. 1 : il ne requiert'],
  ],
}
