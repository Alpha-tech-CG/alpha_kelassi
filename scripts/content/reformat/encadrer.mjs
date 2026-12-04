/**
 * Présentation des formules et des démonstrations d'une leçon en Markdown (sans toucher au fond).
 *  1. Une ligne qui ne contient QU'UNE formule « $…$ » devient une formule centrée « $$…$$ ».
 *  2. Une suite de formules centrées (au moins 2), avec les petites phrases de liaison
 *     (« or », « d'où », « En intégrant : »…), est mise dans un encadré :
 *       - « 🧭 Démonstration » si c'est un raisonnement (⇒, « = » en tête, mots de liaison) ;
 *       - « ✏ Calcul » si elle est dans la solution d'un exercice ;
 *       - « 📐 Formules » si c'est une liste de formules indépendantes.
 *  3. Une formule « $$\boxed{…}$$ » isolée devient un encadré « 📐 Formule ».
 *  4. « Remarque : », « NB : », « Exemple : » en début de ligne passent en gras.
 * Les lignes déjà dans un encadré (« > ») ne sont pas touchées.
 */
const DISPLAY = /^\$\$.+\$\$$/
const INLINE_ONLY = /^\$([^$]+)\$\s*[.;,]?$/
const STRONG_LINK = /^(or|donc|soit|d['’]où|alors|on obtient|posons|en intégrant|en dérivant|en remplaçant|il vient|on en déduit|par analogie)\b/i
const LINK = /^(or|ou|et|donc|soit|d['’]où|alors|avec|on a|on obtient|posons|en intégrant|en dérivant|en remplaçant|par analogie|de même|ainsi|il vient|on sait que|à t\s*=|si\b|an\b|application numérique|en joules?|en mev|en ev|en module|autre expression|on pose|on note|sachant que|car|comme|or,|on en déduit|d['’]après)/i
const REASONING = /\\implies|\\Rightarrow|\\Longrightarrow|\\longrightarrow|\\iff|^\$\$\s*=|^\$\$\s*\\text\{(AN|D'où|or|soit)/
const LABEL = /^(Remarques?|NB|N\.B\.?|Exemples?|exemple|Rappel|Attention)\s*:\s*/

export function encadrer(md) {
  const lines = md.replace(/\r/g, '').split('\n').map((l) => {
    const s = l.trim()
    if (s.startsWith('>') || s.startsWith('|') || s.startsWith('#')) return l
    if (s.includes('$')) l = l.replace(/(?<![\\a-zA-Z{])cotan/g, '\\operatorname{cotan}')
    const m = INLINE_ONLY.exec(l.trim())
    if (m && !/\$/.test(m[1])) return `$$${m[1].trim()}$$`
    const lab = LABEL.exec(s)
    if (lab && !s.startsWith('**')) {
      const name = lab[1].replace(/^e/, 'E').replace(/^N\.?B\.?$/, 'NB')
      return `**${name} :** ${s.slice(lab[0].length)}`.trimEnd()
    }
    if (/^(Remarques?|Exemples?|exemple)\s*:?$/.test(s)) return `**${s.replace(/\s*:?$/, '').replace(/^e/, 'E')} :**`
    return l
  })

  // découpe en paragraphes (séparés par des lignes vides)
  const paras = []
  let cur = []
  for (const l of lines) {
    if (l.trim() === '') { if (cur.length) paras.push(cur), (cur = []) } else cur.push(l)
  }
  if (cur.length) paras.push(cur)
  // « **Remarque :** » seul : on le colle au paragraphe de texte qui suit
  for (let i = 0; i < paras.length - 1; i++) {
    const p = paras[i], n = paras[i + 1]
    if (p.length === 1 && /^\*\*(Remarques?|NB|Exemples?) :\*\*$/.test(p[0].trim()) && !/^(>|#|\||!|-|\$\$|\*\*|\d+\.)/.test(n[0].trim())) {
      n[0] = `${p[0].trim()} ${n[0].trim()}`
      paras.splice(i, 1)
    }
  }

  const isDisplay = (p) => p.length === 1 && DISPLAY.test(p[0].trim()) && !p[0].trim().startsWith('>')
  const isLink = (p) => p.length === 1 && !p[0].startsWith('>') && !p[0].startsWith('#') && !p[0].startsWith('|') && !p[0].startsWith('!') && !p[0].startsWith('-') && !/^\*\*/.test(p[0]) && p[0].length <= 90 && (LINK.test(p[0].trim()) || /^à\s/i.test(p[0].trim()) || /[:,]\s*$/.test(p[0].trim()) || /^\$[^$]+\$(\s*(et|,|;)\s*\$[^$]+\$)*\s*[:.]?$/.test(p[0].trim()))
  const out = []
  let inSolution = false
  for (let i = 0; i < paras.length; i++) {
    const p = paras[i]
    const head = p[0].trim()
    if (/^#{2,4} /.test(head)) inSolution = false
    if (/^\*\*(Solution|Corrig|Exemple)/.test(head) || /^#{2,4} Solution/.test(head)) inSolution = true
    else if (/^\*\*(Remarque|NB|Démonstration|Temps|Pour une|Expression|Relation|Énoncé)/.test(head) || /^> \*\*/.test(head)) inSolution = false
    if (!isDisplay(p)) { out.push(p.join('\n')); continue }
    // un intitulé en gras juste avant (« **Théorème de Pythagore** ») devient le titre de l'encadré
    let label = null
    const prev = out[out.length - 1]
    if (prev && /^\*\*[^*]{2,60}\*\*$/.test(prev.trim()) && !/Solution|Corrig|Exemple|^\*\*\d|^\*\*[a-h]\)/.test(prev)) {
      label = prev.trim().slice(2, -2).replace(/\s*:$/, '')
      out.pop()
    }
    const unbox = (f) => f.replace(/^\$\$\s*(\\implies\s*)?\\boxed\{(.+)\}\s*\$\$$/, '$$$$$2$$$$')
    // grouper : formules + phrases de liaison, tant qu'il reste au moins une formule après
    let j = i
    const group = []
    while (j < paras.length && (isDisplay(paras[j]) || (isLink(paras[j]) && j + 1 < paras.length && isDisplay(paras[j + 1])))) {
      group.push(paras[j][0].trim())
      j++
    }
    const formulas = group.filter((g) => DISPLAY.test(g))
    if (formulas.length < 2) {
      const f = formulas[0]
      const boxed = /\\boxed\{/.test(f)
      if (boxed || label) out.push(`> **📐 ${label ?? 'Formule'}**\n>\n> ${unbox(f)}`)
      else out.push(f)
      i = j - 1
      continue
    }
    // raisonnement : mot de liaison fort, flèche d'implication, ou membres qui se répètent d'une ligne à l'autre
    const sides = formulas.map((f) => f.slice(2, -2).replace(/\\text\{([^}]*)\}/g, '$1').replace(/\\[,;!]|\s+/g, '').split('='))
    const seen = new Set()
    let repeated = false
    for (const parts of sides) for (const side of [parts[0], parts[parts.length - 1]]) {
      if (side && side.length > 1) { if (seen.has(side)) repeated = true; seen.add(side) }
    }
    const reasoning = repeated || group.some((g) => !DISPLAY.test(g) && STRONG_LINK.test(g)) || formulas.some((f) => REASONING.test(f))
    const kind = inSolution ? 'calc' : reasoning ? 'demo' : 'formules'
    const icon = kind === 'calc' ? '✏' : kind === 'demo' ? '🧭' : '📐'
    const title = label ? `${icon} ${label}` : kind === 'calc' ? '✏ Calcul' : kind === 'demo' ? '🧭 Démonstration' : '📐 Formules'
    const body = kind === 'formules' ? group.map(unbox) : group
    out.push(`> **${title}**\n>\n` + body.map((g) => `> ${g}`).join('\n>\n'))
    i = j - 1
  }
  return out.join('\n\n').replace(/\n{3,}/g, '\n\n').trim() + '\n'
}
