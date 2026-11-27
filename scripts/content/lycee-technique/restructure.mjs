/**
 * Remise en forme des leçons du lycée technique importées depuis des PDF.
 *
 * Défauts traités (la présentation seulement, jamais le fond) :
 *  - lignes coupées au milieu des phrases (largeur de page du PDF) → paragraphes rejoints ;
 *  - mots coupés en fin de ligne (« ri-\nchesse ») → recollés ;
 *  - sous-titres numérotés restés en texte (« 2.1. Le plan explicatif », « 3-Les caractéristiques… »)
 *    → vrais titres, au niveau qui suit le titre parent ;
 *  - intitulés « Exemple : », « Remarque : », « NB : »… → en gras en début de paragraphe
 *    (le site et l'appli en font alors un encadré) ;
 *  - énumérations « … : » puis lignes terminées par « ; » → liste à puces ;
 *  - fausses formules du convertisseur PDF : un titre souligné pris pour une fraction
 *    (« $\frac{Thème}{:}$ ») ou un « $…$ » qui avale du texte (« c'est-à-$dire … XX^{e}$ »).
 *
 * Garde-fou : `sameWords(avant, après)` vérifie que la suite des lettres et des chiffres est
 * identique ; un écart signifie que la transformation a touché au fond.
 */

const MARKER = /^(#{1,6}\s|\||>|!\[|\$\$|```|[-*+•]\s|\d{1,2}[.)]\s|[a-h]\)\s|<|\{\{img:)/
const LABEL = /^(Exemples?|Remarques?|N\.?\s?B\.?|Nota bene|Définitions?|À retenir|A retenir|Attention|Rappel|Important|Consigne|Méthode|Conseil)\s*:\s*/i
const KEEP_HYPHEN = /(?:^|[\s'’(])(?:sous|non|auto|contre|demi|semi|néo|post|pré|anti|inter|extra|mi|vice|ex|après|avant|arrière|peut|lui|elle|eux|soi|moi|toi|nous|vous|au|là|c['’]est-à|c['’]est|celui|celle|ceux|grand|petit|porte|Nord|Sud|Est|Ouest|socio|politico|technico|économico|franco|afro|euro|est-à|ci|par|bien|mal|libre|chef|sud|nord|néo|quasi|soi-disant)-$/i
const WORDS_IN_MATH = /[A-Za-zÀ-ÿ]{4,}/g

/** Lettres et chiffres seulement : ce qui doit rester identique. */
// \times compte comme « x » (« 1 200 x 20 » → « 1\,200 \times 20 »), \Delta comme « Δ », « ^{o} » (n°) sans lettre
export const letters = (s) => s.normalize('NFC').replace(/\\times\b/g, 'x').replace(/\\Delta\b/g, 'Δ').replace(/\^\{o\}/g, '').toLowerCase().replace(/\\(?:frac|text|mathrm|quad|infty|cdot|left|right|dfrac)\b/g, '').replace(/[^\p{L}\p{N}]/gu, '')
export const sameWords = (a, b) => letters(a) === letters(b)

/** Un « $…$ » qui n'est pas une formule : titre souligné pris pour une fraction, ou texte avalé. */
function fixFakeMath(md) {
  // $\frac{Titre}{La}$ : le convertisseur a pris un titre souligné pour un numérateur, et le
  // début de la ligne suivante pour le dénominateur. On remet le titre à sa place et on rend
  // le fragment à la phrase qu'il commence (la suite des mots ne change pas).
  const FAKE = /\$\\frac\{([^{}$]*[A-Za-zÀ-ÿ]{3,}[^{}$]*)\}\{([^{}$]*)\}\$/
  const isFake = (num) => (num.match(WORDS_IN_MATH) || []).some((w) => !/^(frac|text|times|infty|sqrt)$/.test(w)) && !/[=+×÷^_\\]/.test(num)
  const lines = md.split('\n')
  for (let i = 0; i < lines.length; i++) {
    let m
    while ((m = FAKE.exec(lines[i])) && isFake(m[1])) {
      const [all, num, den] = m
      const before = lines[i].slice(0, m.index), after = lines[i].slice(m.index + all.length)
      const d = den.trim()
      if (!after.trim() && d) {
        // fragment orphelin : il commence la prochaine ligne non vide
        lines[i] = (before + num.trim()).trimEnd()
        let j = i + 1
        while (j < lines.length && !lines[j].trim()) j++
        if (j < lines.length) lines[j] = lines[j].replace(/^(\s*(?:[-*]\s+)?)/, `$1${d} `)
        else lines[i] += ` ${d}`
      } else {
        const rest = after.replace(/^\s+/, '')
        const glue = /^[:;,.]+$/.test(d) && rest.startsWith(d) ? '' : d
        lines[i] = `${before}**${num.trim()}**${glue ? ' ' + glue : ''}${rest ? ' ' + rest : ''}`
      }
    }
  }
  md = lines.join('\n')
  // « $1^{ère}$ partie », « $XX^{e}$ siècle » : un ordinal n'est pas une formule
  md = md.replace(/\$(\d{1,3}|[IVXLC]{1,6})\s*\^\{\s*(ères|èmes|ers|ère|ème|er|eres|emes|ere|eme|e|re|nd|nde)\s*\}\$/g, '$1$2')
  // $ … $ qui contient au moins trois mots français : on retire les dollars, on garde les exposants simples
  // (toutes les paires sont lues dans l'ordre, même courtes : sinon le texte ENTRE deux
  // formules serait pris pour une formule)
  md = md.replace(/(?<!\$)\$(?!\$)([^$\n]{1,300}?)\$(?!\$)/g, (all, inner) => {
    if (inner.length < 8) return all
    const plain = inner.replace(/\\[a-zA-Z]+/g, '')
    const words = (plain.match(/\p{L}{3,}/gu) || []).filter((w) => !/^(frac|text|lim|sin|cos|tan|ln|log|exp|max|min|infty|times)$/.test(w))
    // du texte avec un ordinal en exposant (« Tout au long du XX^{e} ») ou au moins trois mots
    const ordinal = /\^\{(e|er|ère|ème|re|ères|ers|ere)\}/.test(inner)
    // un mot d'au moins 5 lettres, sans indice (« $\Delta ° stocks M/ses$ », « $Atelier N^{o}$ ») : du texte
    const long = !inner.includes('_') && words.some((w) => w.length >= 5)
    if (words.length < (ordinal ? 1 : 3) && !long) return all
    if (/\\(frac|sqrt|sum|int|lim|text)|[=<>]/.test(inner)) return all
    return inner.replace(/\\Delta\s*/g, 'Δ').replace(/\^\{o\}/g, '°').replace(/\^\{(e|er|ère|ème|re|ères|ers|ere)\}/g, '$1').replace(/\^\{([^{}]+)\}/g, '$1').replace(/_\{([^{}]+)\}/g, '$1')
  })
  // dans les formules restantes : KaTeX retire les espaces (« 1 200 000 » → « 1200000 ») et
  // affiche « x » comme une lettre : séparateur de milliers « \, » et vrai signe ×
  md = md.replace(/(?<!\$)\$(?!\$)([^$\n]{1,300}?)\$(?!\$)/g, (all, inner) => {
    let f = inner
    for (let k = 0; k < 4; k++) f = f.replace(/(\d) (\d{3})(?!\d)/g, '$1\\,$2')
    f = f.replace(/(\d|\))\s+x\s+(?=[\d(])/g, '$1 \\times ')
    if (/(^|[^A-Za-z])[A-Za-z] x [A-Za-z] x [A-Za-z]([^A-Za-z]|$)/.test(f)) f = f.replace(/ x /g, ' \\times ')
    // mots français dans une formule (« quantité vendue ») : en texte droit, espaces gardés
    if (!/\\text\{/.test(f)) f = f.replace(/(?<![\\\p{L}{_^])((?:\p{L}[\p{L}’']{2,}\s+)+\p{L}[\p{L}’']{2,}|\p{L}*[À-ÿ]\p{L}*)(?![\p{L}}])/gu, (w) => (/^(times|frac|dfrac|sqrt|cdot|Delta|left|right|text|sum|prod|infty|quad)$/.test(w) ? w : `\\text{${w}}`))
    return `$${f}$`
  })
  // « dé-but » : coupure de mot restée dans la ligne après le retrait des dollars
  md = md.replace(/\b(dé|re|pro|ma|con|com|in|ex|tra|pré)-(but|veloppement|ment|tion|sion|rique|tique|nomique)\b/gu, '$1$2')
  return md
}

/**
 * Export d'un traitement de texte : puces « \t•\t », « ♣︎ », « ◆ », numéros « \t1.\t »,
 * séparateurs « ⸻ » et tableaux à tabulations (« Subject\tVerb\tExample ») → Markdown.
 * `english` : cours d'anglais bilingues (encadrés d'exemples et d'avertissements).
 */
function normalizeExport(md, { english = false } = {}) {
  let L = md.split('\n').map((l) => l
    .replace(/^[ \t]*[•♣♠◆●▪■➢➤]︎?️?[ \t]*/, '- ')
    .replace(/^~\s+(?=[A-ZÀ-Ý])/, '- ')
    .replace(/^[ \t]+(\d{1,2})[.)][ \t]+/, '$1. ')
    .replace(/^(#{1,6}\s+\d{1,2}[.)])\t+/, '$1 '))
  // « FICHE DE RÉVISION — Chapitre 5 : … » resté en texte → titre de partie, comme ailleurs
  L = L.flatMap((l) => {
    const f = /^(?:FICHE DE RÉVISION|Fiche de révision)\s*[—:–-]\s*(.+)$/u.exec(l.trim())
    return f ? ['', '## Fiche de révision', '', `**${f[1].trim()}**`, ''] : [l]
  })
  // exercices : « 1. » seul sur sa ligne, puis la question → « **1.** question » (sinon un
  // élément de liste vide) ; choix « a) … b) … c) … » sur des lignes qui se suivent → liste
  for (let i = 0; i < L.length; i++) {
    if (!/^\d{1,2}\.$/.test(L[i].trim())) continue
    let j = i + 1
    while (j < L.length && !L[j].trim()) j++
    if (j < L.length && !/^(#|>|\||- |\d{1,2}\.)/.test(L[j].trim())) { L[i] = `**${L[i].trim()}** ${L[j].trim()}`; L.splice(i + 1, j - i) }
  }
  L = L.map((l, i) => (/^[a-h]\)\s/.test(l.trim()) && (/^[a-h]\)\s/.test((L[i - 1] ?? '').trim()) || /^[a-h]\)\s/.test((L[i + 1] ?? '').trim())) ? `- ${l.trim()}` : l))
  // « 1ère étape : … », « 2ème étape : … » sur des lignes qui se suivent → liste
  const ORD = /^\d{1,2}(ère|er|ème|e|re)\s+\p{L}/u
  L = L.map((l, i) => (ORD.test(l.trim()) && (ORD.test((L[i - 1] ?? '').trim()) || ORD.test((L[i + 1] ?? '').trim())) ? `- ${l.trim()}` : l))
  // exercices résolus : « ### Solution » (un titre par corrigé encombre le sommaire), « Application 2 »,
  // « Travail à faire : » / « TAF : » → intitulés en gras
  if (!english) L = L.map((l) => {
    const t = l.trim()
    let m = /^(?:#{1,6}\s+)?(Solution|Corrigé)\s*(\d{0,2})\s*(?:[:-]\s*(.*))?$/.exec(t)
    if (m && (t.startsWith('#') || t.length <= 14)) return m[3] ? `**${m[1]}${m[2] ? ' ' + m[2] : ''} :** ${m[3]}` : `**${m[1]}${m[2] ? ' ' + m[2] : ''}**`
    m = /^(?:#{1,6}\s+)?(Application|Exemple d[’']application|Cas pratique)\s*(n°\s*)?(\d{0,2})\s*:?$/i.exec(t)
    if (m) return `**${t.replace(/^#{1,6}\s+/, '').replace(/\s*:$/, '')}**`
    m = /^(Travail à faire|TAF)\s*:\s*(.*)$/.exec(t)
    if (m) return `**${m[1]} :** ${m[2]}`.trimEnd()
    return l
  })
  if (english) L = englishCallouts(L)
  L = L.map((l) => l.replace(/^\s*⸻\s*$/, ''))

  // tableaux : au moins deux lignes consécutives avec le même nombre de cellules
  const cells = (l) => (!l || !l.includes('\t') || /^(#|>|\||- |\d{1,2}\. )/.test(l) ? 0 : l.replace(/\t+$/, '').split('\t').length)
  const out = []
  for (let i = 0; i < L.length; i++) {
    const k = cells(L[i])
    if (k >= 2) {
      let j = i
      while (j < L.length && cells(L[j]) === k) j++
      if (j - i >= 2) {
        const rows = L.slice(i, j).map((l) => l.replace(/\t+$/, '').split('\t').map((c) => c.trim().replace(/\|/g, '\\|')))
        if (out.length && out[out.length - 1].trim()) out.push('')
        out.push(`| ${rows[0].join(' | ')} |`, `|${rows[0].map(() => ' --- ').join('|')}|`, ...rows.slice(1).map((r) => `| ${r.join(' | ')} |`), '')
        i = j - 1
        continue
      }
    }
    out.push(L[i].includes('\t') && !/^(- |\d{1,2}\. )/.test(L[i]) ? L[i].replace(/\t+/g, ' ') : L[i])
  }
  return out.join('\n')
}

const EX_LABEL = /^(Examples?|Exemples?)\s*:?$/i
const SIGN = /^(⚠️?|⭐|🧠|📌|💡|🎯)\s*(.+)$/u
const isTranslation = (t) => /^\(.+\)$/.test(t) && !t.includes('*')
// ⭐ 🧠 📌 ne sont pas des encadrés reconnus par le site et l'appli : « à retenir » = 🎯
const toCallout = (t) => t.replace(/^(⭐|🧠|📌)️?\s*/u, '🎯 ')

/** Lignes d'un encadré : une phrase anglaise et sa traduction « (…) » sur la ligne suivante. */
function quoteBody(body) {
  const out = []
  for (const b of body) {
    const t = b.trim()
    if (!t) { if (out.length && out[out.length - 1] !== '>') out.push('>'); continue }
    const prev = out[out.length - 1]
    if (isTranslation(t) && prev && prev !== '>' && !/^> (- |\d{1,2}\. |\|)/.test(prev)) {
      // retour à la ligne forcé « \ » : deux espaces finales seraient retirées plus loin
      out[out.length - 1] = `${prev}\\`
      out.push(`> *${t}*`)
    } else {
      if (prev && prev !== '>' && !/^(- |\d{1,2}\. |\|)/.test(t)) out.push('>')
      out.push(`> ${t}`)
    }
  }
  while (out[out.length - 1] === '>') out.pop()
  return out
}

/**
 * Cours d'anglais : « Examples: » suivi des exemples, « ⚠️ Règle essentielle » suivi de la règle
 * → encadrés (jusqu'au prochain titre ou séparateur « ⸻ ») ; « ⚠️ phrase. » → encadré d'une ligne.
 */
function englishCallouts(L) {
  const out = []
  const stop = (l) => /^#{1,6}\s/.test(l) || /^\s*⸻\s*$/.test(l) || EX_LABEL.test(l.trim()) || SIGN.test(l.trim()) || /\t/.test(l)
  for (let i = 0; i < L.length; i++) {
    const t = L[i].trim()
    const sign = SIGN.exec(t)
    let title = null
    if (EX_LABEL.test(t)) title = `✏️ ${t.replace(/\s*:$/, '')}`
    else if (sign && sign[2].length <= 80 && !/[.!?]$/.test(sign[2])) title = toCallout(t).replace(/\s*:$/, '')
    else if (sign) { out.push('', `> ${toCallout(t)}`, ''); continue }
    if (!title) { out.push(L[i]); continue }
    let j = i + 1
    const body = []
    while (j < L.length && !stop(L[j])) body.push(L[j++])
    while (body.length && !body[0].trim()) body.shift()
    while (body.length && !body[body.length - 1].trim()) body.pop()
    if (!body.length) { out.push(L[i]); continue }
    out.push('', `> **${title}**`, '>', ...quoteBody(body), '')
    i = j - 1
  }
  return out
}

/** Largeur des lignes du PDF : 90e centile des lignes de prose. */
function wrapWidth(lines) {
  const prose = lines.map((l) => l.trim()).filter((l) => l && !MARKER.test(l)).map((l) => l.length).sort((a, b) => a - b)
  return prose.length ? prose[Math.floor(prose.length * 0.9)] : 0
}

/** Le texte a-t-il été coupé à la largeur d'une page ? */
export function looksWrapped(md) {
  const lines = md.split('\n')
  let prose = 0, cut = 0
  for (let i = 0; i < lines.length - 1; i++) {
    const a = lines[i].trim(), b = lines[i + 1].trim()
    if (!a || MARKER.test(a)) continue
    prose++
    if (b && /^[a-zàâçéèêëîïôûùüÿœ(]/.test(b) && !/[.:;!?»)]$/.test(a)) cut++
  }
  return prose > 5 && cut / prose > 0.05
}

const ROMAN_HEAD = /^(I{1,3}|IV|VI{0,3}|IX|X)\s*[-–.)]\s*([A-ZÉÈÀÂ«a-zé].{2,100})$/
const INTRO = /^-?\s*(INTRODUCTION|CONCLUSION)\s*:?\s*(.*)$/

const SUBHEAD = /^(\d{1,2}(?:[.-]\d{1,2}){0,2})\s*[-.)]?\s*[-–]?\s*([A-ZÉÈÊÀÂÎÔÛÇ«(][^]{1,110})$/
const headingLevel = (l) => /^(#{1,6})\s/.exec(l)?.[1].length
// « II-1 Le cycle d'exploitation », « II-3-1 Les fonctions », « IV– 1-1) Le coût d'achat »
const ROMAN_SUB = /^([IVX]{1,4}(?:\s*[-–]\s*\d{1,2}){1,2})\s*\)?\s*[-–]?\s*\/?\s*([A-ZÉÈÊÀÂÎÔÛÇ«(][^]{2,100})$/
// « V-/ Détermination graphique », « 2-/ Le seuil », « 5- / La marge »
const SLASH_HEAD = /^([IVX]{1,4}|\d{1,2})\s*[-–]\s*\/\s*([A-ZÉÈÊÀÂÎÔÛÇ«(][^]{2,100})$/
// « Section I : … », « Paragraphe 2 : … » (cours de droit)
const LEGAL_HEAD = /^(Section|Sous-section|Paragraphe)\s+([IVXLC]+|\d{1,2})(?:er|ère|e)?\s*[:.–—-]\s*(.{2,110})$/i
// « A) La preuve en matière civile », « a. Comment définir la conscience ? »
const LETTER_HEAD = /^([A-H]|[a-h])\s?[.)]\s+([A-ZÉÈÊÀÂÎÔÛÇ«].{2,110})$/
const LETTER_ITEM = /^([A-Ha-h])\s?[.)]\s/
// « A) … » puis « B) … » (même casse, lettres qui se suivent, sans texte entre) : une liste, pas des titres
const seqLetters = (a, b) => {
  const x = LETTER_ITEM.exec(a)?.[1], y = LETTER_ITEM.exec(b)?.[1]
  return Boolean(x && y && y.charCodeAt(0) === x.charCodeAt(0) + 1)
}
// une phrase qui commence par un connecteur n'est pas un élément d'énumération
const CONNECTOR = /^(Par ailleurs|Ainsi|En effet|Toutefois|Cependant|De toute évidence|Par contre|En outre|Donc|C['’]est pourquoi|Mais|Or|Enfin,|En revanche|Néanmoins|De plus|Grâce à|En somme|Bref)\b/
const LONE_LABEL = /^(Exemples?|Remarques?|Conséquences?|N\.?\s?B\.?|Définitions?|À retenir|A retenir|Attention|Rappel|Important|Méthode|Conseil)\s*:?$/i
const headKind = (t) => {
  const m = LEGAL_HEAD.exec(t)
  if (m) return m[1].toLowerCase()
  const l = LETTER_HEAD.exec(t)
  if (l) return /[A-H]/.test(l[1]) ? 'upper' : 'lower'
  return null
}
/** Une ligne de texte qui est en fait un sous-titre « Paragraphe 1 : … », « A) … », « a. … ». */
const isLetterHead = (t, next, before = '') => {
  if (seqLetters(before, t)) return null // choix d'un QCM « A) … B) … C) … »
  const kind = headKind(t)
  if (!kind) return null
  if (kind === 'upper' || kind === 'lower') {
    const body = LETTER_HEAD.exec(t)[2]
    if (/[.;,:]$/.test(body) || /[.;:!]\s+\S/.test(body) || seqLetters(t, next)) return null
  }
  return kind
}
const headingish = (t, next = '') => isLetterHead(t, next)
  || (ROMAN_HEAD.test(t) && !/[.;,:]$/.test(t))
  || ((ROMAN_SUB.test(t) || SLASH_HEAD.test(t)) && !/[.;,]$/.test(t))
  || (SUBHEAD.test(t) && t.length <= 110 && !/[.;,]$/.test(t) && !/\d\s*[x×*+=]\s*\d/.test(t))

/**
 * Restructure une leçon. `wrapped` force (ou interdit) le recollage des lignes ;
 * par défaut, il est décidé d'après le texte. `english` : cours d'anglais bilingue
 * (traduction « (…) » sous chaque phrase, encadrés d'exemples).
 */
export function restructure(md, { wrapped, english = false } = {}) {
  md = normalizeExport(fixFakeMath(md.replace(/\r\n/g, '\n')), { english })
  wrapped ??= looksWrapped(md)
  const lines = md.split('\n').map((l) => l.replace(/[ \t ‭‬‪]+$/, ''))
  const width = wrapWidth(lines)
  const out = []
  // niveau de titre associé à une profondeur de numérotation (« 2 » → 4 si « #### 2. … » existe)
  const depthLevel = {}
  let lastHeading = 2

  // Texte non coupé (une ligne = un paragraphe) : les lignes qui suivent un « … : » sont
  // une énumération (« Ses caractéristiques sont :\nUne économie…\nUn État… »).
  if (!wrapped) {
    for (let i = 0; i < lines.length; i++) {
      const t = lines[i].trim()
      if (!/:$/.test(t) || MARKER.test(t) || LONE_LABEL.test(t) || EX_LABEL.test(t)) continue
      const items = []
      let j = i + 1
      while (j < lines.length) {
        const c = lines[j].trim()
        if (!c || MARKER.test(c) || /:$/.test(c) || c.length > 250 || LABEL.test(c) || LONE_LABEL.test(c) || headingish(c, (lines[j + 1] ?? '').trim()) || isTranslation(c) || CONNECTOR.test(c)) break
        items.push(j++)
      }
      if (items.length >= 2) for (const k of items) lines[k] = `- ${lines[k].trim()}`
      i = Math.max(i, j - 1)
    }
  }

  const push = (...s) => out.push(...s)
  const prev = () => out[out.length - 1] ?? ''

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i]
    let t = line.trim()
    const next = (lines[i + 1] ?? '').trim()

    if (!t) { push(''); continue }

    // « Paragraphe 1 : … », « A) … », « a. … » : sous-titres restés en texte
    let b = i - 1
    while (b >= 0 && !lines[b].trim()) b--
    const kind = isLetterHead(t, next, (lines[b] ?? '').trim())
    if (kind) {
      // grandes parties « A. … » d'un cours qui a déjà un « ## Introduction » : au même niveau qu'elle
      const top = kind === 'upper' && depthLevel.intro && !depthLevel.roman && !depthLevel.section && !depthLevel.paragraphe ? depthLevel.intro : null
      const lvl = Math.min(6, depthLevel[kind] ?? top ?? lastHeading + 1)
      depthLevel[kind] = lvl
      lastHeading = lvl
      const title = t.replace(/\s+/g, ' ')
      push('', `${'#'.repeat(lvl)} ${kind === 'lower' ? title : title.charAt(0).toUpperCase() + title.slice(1)}`, '')
      continue
    }
    // « Exemple » seul sur sa ligne : intitulé du paragraphe suivant
    const lone = LONE_LABEL.exec(t)
    if (lone && !english) {
      const name = lone[1].replace(/^n\.?\s?b\.?$/i, 'NB')
      let j = i + 1
      while (j < lines.length && !lines[j].trim()) j++
      const n = (lines[j] ?? '').trim()
      const label = `**${name.charAt(0).toUpperCase() + name.slice(1)} :**`
      if (n && !MARKER.test(n) && !headingish(n, (lines[j + 1] ?? '').trim()) && !LONE_LABEL.test(n) && !LABEL.test(n)) { push('', `${label} ${n}`); i = j; continue }
      push('', label); continue
    }
    // cours d'anglais : la traduction « (…) » sous la phrase, en italique
    if (english && isTranslation(t)) {
      const p = prev().trim()
      if (p && !MARKER.test(p) && !headingLevel(p)) out[out.length - 1] = `${out[out.length - 1]}  `
      else if (p) push('')
      push(`*${t}*`)
      continue
    }

    // le convertisseur a laissé une ligne vide au milieu d'une phrase : on la retire
    if (wrapped && out.length && out[out.length - 1] === '') {
      let j = out.length - 1
      while (j >= 0 && out[j] === '') j--
      const p = (out[j] ?? '').trim()
      const proseP = p && !MARKER.test(p) && !/^\*\*[^*]+\*\*$/.test(p) && !headingLevel(p)
      const hangs = !/[.:;!?»)…]$/.test(p)
      const glue = /^[a-zàâçéèêëîïôûùüÿœ($]/.test(t) || /\b(de|des|du|la|le|les|et|à|au|aux|en|un|une|par|pour|sur|dans|que|qui|ou|se|sa|son|ses|leur|leurs|ce|cette|ces|d['’]|l['’])$/i.test(p)
      if (proseP && hangs && glue && !MARKER.test(t) && !SUBHEAD.test(t) && !LABEL.test(t)) out.length = j + 1
    }

    const hl = headingLevel(t)
    if (hl) {
      lastHeading = hl
      const hk = headKind(t.replace(/^#{1,6}\s+/, ''))
      if (hk) depthLevel[hk] = hl
      const num = /^#{1,6}\s+(\d{1,2}(?:[.-]\d{1,2})*)[.)\-–\s]/.exec(t)?.[1]
      if (num) depthLevel[num.split(/[.-]/).length] = hl
      if (/^#{1,6}\s+(I{1,3}|IV|VI{0,3}|IX|X)\s*[-–.)]/.test(t)) depthLevel.roman ??= hl
      if (/^#{1,6}\s+(Introduction|Conclusion)\b/i.test(t)) depthLevel.intro ??= hl
      push('', t, ''); continue
    }
    // « - INTRODUCTION : texte » → titre + paragraphe ; « Conclusion » seul sur sa ligne aussi
    const intro = INTRO.exec(t) ?? /^(Introduction|Conclusion)()$/.exec(t)
    if (intro && (intro[2] || t.length < 20)) {
      // « Introduction » en tête du cours, avant tout titre : partie de premier niveau
      const lvl = depthLevel.intro ?? (out.some((l) => /^#{1,6} /.test(l)) ? Math.max(3, depthLevel.roman ?? 3) : 2)
      depthLevel.intro = lvl
      push('', `${'#'.repeat(lvl)} ${intro[1].charAt(0) + intro[1].slice(1).toLowerCase()}`, '')
      if (intro[2]) push(intro[2])
      continue
    }

    if (MARKER.test(t)) {
      // une liste ou un tableau ne se colle pas au paragraphe précédent
      const p = prev().trim()
      if (!wrapped && p && /^([-*+]\s|\d{1,2}[.)]\s|\|)/.test(t) && !MARKER.test(p)) push('')
      push(line); continue
    }

    // partie en chiffres romains restée en texte (« I-Caractéristiques économiques »)
    const rom = ROMAN_HEAD.exec(t)
    if (rom && !/[.;,:]$/.test(t) && !/[.;:!?]\s+\S/.test(rom[2]) && !/^[a-zàâçéèêëîïôûù(]/.test(next)) {
      const lvl = depthLevel.roman ?? 3
      depthLevel.roman = lvl
      depthLevel[1] ??= lvl + 1
      const title = rom[2].replace(/[\s.:]+$/, '')
      push('', `${'#'.repeat(lvl)} ${rom[1]} – ${title.charAt(0).toUpperCase() + title.slice(1)}`, '')
      continue
    }

    // sous-titre numéroté resté en texte
    // « II-1 Le cycle », « IV– 1-1) Le coût », « V-/ Détermination », « 2-/ Le seuil » (cours de compta)
    const rsub = ROMAN_SUB.exec(t) ?? SLASH_HEAD.exec(t)
    if (rsub && t.length <= 110 && !/[.;,]$/.test(rsub[2]) && !/[.:;!?]\s+\S/.test(rsub[2]) && !/^[a-zàâçéèêëîïôûù(]/.test(next)) {
      const parts = rsub[1].split(/\s*[-–.]\s*/).filter(Boolean)
      const roman = /^[IVX]+$/.test(parts[0])
      const key = roman ? `r${parts.length}` : parts.length
      const base = roman ? (depthLevel.roman ?? 3) : null
      const lvl = Math.min(6, depthLevel[key] ?? (roman ? base + parts.length - 1 : depthLevel[parts.length - 1] ? depthLevel[parts.length - 1] + 1 : lastHeading + 1))
      depthLevel[key] ??= lvl
      if (roman && parts.length === 1) depthLevel.roman ??= lvl
      lastHeading = lvl
      push('', `${'#'.repeat(lvl)} ${parts.join('.')}. ${rsub[2].replace(/[\s.:]+$/, '')}`, '')
      continue
    }
    const sub = SUBHEAD.exec(t)
    if (sub && t.length <= 110 && !/[.;,]$/.test(sub[2].replace(/\s*[.:]$/, '')) && !/^[a-zàâçéèêëîïôûù(]/.test(next) && !/[.:;!?]\s+\S/.test(sub[2]) && !/\d\s*[x×*+=]\s*\d/.test(t)) {
      const depth = sub[1].split(/[.-]/).filter(Boolean).length
      const lvl = Math.min(6, depthLevel[depth] ?? (depthLevel[depth - 1] ? depthLevel[depth - 1] + 1 : Math.min(6, lastHeading + 1)))
      depthLevel[depth] ??= lvl
      push('', `${'#'.repeat(lvl)} ${sub[1].replace(/-/g, '.')}. ${sub[2].replace(/[\s.:]+$/, '')}`, '')
      continue
    }

    // intitulé en début de paragraphe
    const lab = LABEL.exec(t)
    if (lab) {
      const name = lab[1].replace(/^n\.?\s?b\.?$/i, 'NB')
      t = `**${name.charAt(0).toUpperCase() + name.slice(1)} :** ${t.slice(lab[0].length)}`.trimEnd()
      push('', t); continue
    }

    // recollage d'une ligne coupée par la largeur du PDF
    const p = prev().trim()
    const isItem = /^([-*+•]|\d{1,2}[.)])\s/.test(p)
    const canJoin = wrapped && p && (isItem || !MARKER.test(p)) && !/^\*\*[^*]+\*\*$/.test(p) && out[out.length - 1] !== ''
    if (canJoin) {
      const endsSentence = /[.!?»]$/.test(p)
      const endsColon = /[:;]$/.test(p)
      const startsLower = /^[a-zàâçéèêëîïôûùüÿœ(«,]/.test(t)
      // longueur de la ligne physique précédente (et non du paragraphe déjà recollé)
      const physLen = (lines[i - 1] ?? '').trim().length
      const fullLine = width && physLen >= width * 0.8
      const shortLine = width && physLen < width * 0.7
      let join = false
      // « Charles Fourier (1772 – 1865) : … » commence une nouvelle entrée
      const newEntry = /^[A-ZÉÈÀÂ][\p{L}’' .()–-]{1,60}\(\s*\d{3,4}\s*[–-]\s*\d{3,4}\s*\)\s*:/u.test(t)
      if (newEntry && (endsSentence || endsColon)) join = false
      // ligne courte sans ponctuation suivie d'une majuscule : fin d'un élément d'énumération
      else if (!endsSentence && !endsColon && shortLine && /^[A-ZÉÈÀÂ]/.test(t) && !/[,(]$/.test(p)) join = false
      else if (!endsSentence && !endsColon) join = true
      else if (endsSentence && (startsLower || (fullLine && !/^[A-ZÉÈ][a-zé]+\s*:/.test(t)))) join = startsLower || fullLine
      if (join) {
        if (/[A-Za-zÀ-ÿ]-$/.test(p) && /^[a-zàâçéèêëîïôûùœ]/.test(t) && !KEEP_HYPHEN.test(p)) out[out.length - 1] = out[out.length - 1].replace(/-$/, '') + t
        else out[out.length - 1] = out[out.length - 1] + (/-$/.test(p) ? '' : ' ') + t
        continue
      }
      // nouvelle ligne logique dans le même bloc : nouveau paragraphe
      push('')
    } else if ((!wrapped && p && !/ {2}$/.test(prev())) || /^\*\*[^*]+\*\*$/.test(p)) {
      // texte non coupé : chaque ligne est un paragraphe (sinon le site les colle en un pavé) ;
      // de même après un intitulé seul en gras (« **Application 1** »)
      push('')
    }
    push(t)
  }

  // énumérations : « … : » suivi de lignes logiques terminées par « ; » → puces
  const res = []
  const blocks = out.join('\n').replace(/\n{3,}/g, '\n\n').split('\n\n')
  for (let k = 0; k < blocks.length; k++) {
    const b = blocks[k]
    res.push(b)
    if (!/:\s*$/.test(b.trim()) || MARKER.test(b.trim()) || /^\*\*.*\*\*$/.test(b.trim())) continue
    // une énumération : des lignes courtes, en majorité terminées par « ; », jusqu'au premier « . »
    const items = []
    let j = k + 1, semi = 0
    while (j < blocks.length) {
      const c = blocks[j].trim()
      if (!c || MARKER.test(c) || c.includes('\n') || c.length > 400 || /^\*\*/.test(c)) break
      const ends = /;$/.test(c) ? 'semi' : /[.]$/.test(c) ? 'dot' : 'none'
      if (ends === 'dot' && (!items.length || c.length > 250)) break
      if (ends === 'none' && c.length > 160) break
      items.push(c); j++
      if (ends === 'semi') semi++
      if (ends === 'dot') { semi++; break }
    }
    while (items.length && !/[;.]$/.test(items[items.length - 1])) { items.pop(); j-- } // pas de queue douteuse
    if (items.length >= 2 && semi / items.length >= 0.6) {
      res.push(items.map((x) => `- ${x}`).join('\n'))
      k = j - 1
    }
  }
  // pas de gras dans un titre
  md = res.join('\n\n').split('\n').map((l) => (/^#{1,6} /.test(l) ? l.replace(/\*\*/g, '') : l)).join('\n')
  md = md.split('\n').map((l) => (/^#{1,6} /.test(l) ? sentenceCase(l) : l)).join('\n')
  if (!english && !wrapped) md = miniTitles(md)
  md = headingOrder(md)
  return retainCallouts(md).replace(/\n{3,}/g, '\n\n').trim() + '\n'
}

/**
 * Numérotation et niveaux des titres :
 *  - « 1- », « 2)- », « 3) », « I- » → « 1. », « 2. », « 3. », « I. » ;
 *  - « III-1. », « 1.1. » au même niveau que « III. » / « 1. » → un niveau plus bas ;
 *  - après « ## Fiche de révision », les titres de même niveau passent dessous (sinon la
 *    fiche se découpe en fausses parties du cours).
 */
function headingOrder(md) {
  const L = md.split('\n')
  let single = 0, fiche = 0, byDepth = {}
  for (let i = 0; i < L.length; i++) {
    const m = /^(#{1,6}) (.*)$/.exec(L[i])
    if (!m) continue
    let lvl = m[1].length
    // « IV– 1-1) Le coût » → « IV.1.1. Le coût » ; « 2-/ Le seuil » → « 2. Le seuil »
    let text = m[2].replace(/^([IVX]+|\d{1,2})((?:\s*[-–]\s*\d{1,2})*)\s*(?:[-–)]+\s*\/?\s*-?|\/-?|\.)\s*(?=[\p{L}«(])/u,
      (_, a, b) => `${[a, ...b.split(/\s*[-–]\s*/).filter(Boolean)].join('.')}. `)
    if (/^(★\s*)?Fiche de révision\b/i.test(text)) { fiche = lvl; L[i] = `${'#'.repeat(lvl)} ${text}`; continue }
    if (fiche && lvl <= fiche) lvl = fiche + 1
    const num = /^((?:[IVX]+|\d{1,2})(?:[.-]\d{1,2})*)[.)]?\s/.exec(text)?.[1]
    const depth = num ? num.split(/[.-]/).length : 0
    // numérotations romaine (« IV.2. ») et arabe (« 1.1. ») suivies séparément
    const kind = num && /^[IVX]+/.test(num) ? 'r' : 'a'
    byDepth[kind] ??= {}
    const D = byDepth[kind]
    if (depth === 1) { single = lvl; byDepth[kind] = { 1: lvl } }
    // « IV.1. » sous « IV. », « IV.1.1. » sous « IV.1. » : un niveau par profondeur de numérotation
    else if (depth > 1 && D[depth - 1]) { lvl = Math.min(6, D[depth - 1] + 1); D[depth] = lvl }
    else if (depth > 1 && single && lvl <= single) { lvl = Math.min(6, single + 1); D[depth] = lvl }
    L[i] = `${'#'.repeat(lvl)} ${text}`
  }
  return L.join('\n')
}

/**
 * Fiches de révision : « Le capitalisme » seul sur sa ligne avant un paragraphe → intertitre en
 * gras ; suivi d'au moins deux lignes courtes sans ponctuation finale → intertitre + liste.
 */
function miniTitles(md) {
  const blocks = md.split(/\n{2,}/)
  const plain = (b) => b && !b.includes('\n') && !MARKER.test(b) && !/^\*\*/.test(b) && !/^\*/.test(b)
  const isTitle = (b) => plain(b) && b.length <= 90 && /^[A-ZÉÈÀÂÎÔÛÇ]/.test(b) && !/[.;,:!?»]$/.test(b) && !/[:→=+]/.test(b) && /\p{L}{3}/u.test(b) && !headingish(b)
  const isItem = (b) => plain(b) && b.length <= 160 && !/[.;:!?]$/.test(b) && !/ — |«/.test(b) && /\p{L}{3}/u.test(b) && !headingish(b)
  const out = []
  for (let k = 0; k < blocks.length; k++) {
    const b = blocks[k]
    // « Minerais : » puis des lignes courtes séparées par des lignes vides → liste
    if (plain(b) && /:$/.test(b)) {
      let j = k + 1
      while (j < blocks.length && isItem(blocks[j])) j++
      if (j - k - 1 >= 2) { out.push(b, blocks.slice(k + 1, j).map((x) => `- ${x}`).join('\n')); k = j - 1; continue }
    }
    if (!isTitle(b)) { out.push(b); continue }
    let j = k + 1
    const firstWord = (x) => x.split(/\s+/)[0].toLowerCase()
    while (j < blocks.length && isItem(blocks[j])) {
      // « Conséquences négatives » après la liste de « Conséquences positives » : nouvel intertitre
      if (j > k + 1 && blocks[j].length <= 40 && firstWord(blocks[j]) === firstWord(b)) break
      j++
    }
    // la dernière ligne courte, juste avant un paragraphe rédigé, en est l'intertitre
    if (j - k - 1 >= 3 && plain(blocks[j]) && /[.!?]$/.test(blocks[j]) && isTitle(blocks[j - 1])) j--
    if (j - k - 1 >= 2) {
      out.push(`**${b}**`, blocks.slice(k + 1, j).map((x) => `- ${x}`).join('\n'))
      k = j - 1
    } else if (plain(blocks[k + 1]) && (blocks[k + 1].length > b.length + 20 || /[.!?]$/.test(blocks[k + 1]))) out.push(`**${b}**`)
    // « Citations à mémoriser » juste avant une liste ou un tableau
    else if (b.length <= 50 && /^(- |\d{1,2}\. |\| )/.test(blocks[k + 1] ?? '')) out.push(`**${b}**`)
    else out.push(b)
  }
  return out.join('\n\n')
}

// sigles à garder en capitales quand un titre écrit tout en capitales passe en minuscules
const ACRONYMS = new Set('ONU OHADA CEMAC CEEAC UDEAC UNESCO UNICEF ONUDI ECOSOC HCR UNHCR CIJ AIEA BIT FIDA OMPI UIT UPU OMM OACI OMI ONUSIDA PAM OTAN URSS USA UE CEE NOEM TEI PIB PNB IDH FMI OMC CNUCED OUA UA RCCM TGI CCJA AUDCG OIT OMS FAO PNUD BIRD BM SDN PVD PED PMA NPI BRICS RDC RCA CFA FCFA XAF SA SARL SNC SCS GIE PME PMI TVA OPEP ALENA ASEAN MERCOSUR CAF FOB EPIC OK TV II III IV VI VII VIII IX XI XII XIII XIV XV XVI XVII XVIII XIX XX XXI'.split(' '))
const PROPER = new Map(['Congo', 'Brazzaville', 'Pointe-Noire', 'Afrique', 'Europe', 'Asie', 'Amérique', 'Océanie', 'Nord', 'Sud', 'Est', 'Ouest', 'État', 'États', 'États-Unis', 'Nations', 'Unies', 'Conseil', 'Assemblée', 'Secrétariat', 'Cour', 'Charte', 'Guerre', 'Yalta', 'Potsdam', 'Téhéran', 'Moscou', 'Washington', 'Londres', 'Atlantique', 'Casablanca', 'Dumbarton', 'Oaks', 'San', 'Francisco', 'Nuremberg', 'Tokyo', 'Bretton', 'Woods', 'Kouilou', 'Niari', 'Sangha', 'Likouala', 'Cuvette', 'Plateaux', 'Pool', 'Lékoumou', 'Bouenza', 'Mayombe', 'Chaillu', 'Batéké', 'Allemagne', 'France', 'Japon', 'Chine', 'Russie', 'Royaume-Uni', 'Bandung', 'Africa', 'America', 'Asia', 'English', 'French', 'Monday', 'January'].map((p) => [p.toLowerCase(), p]))
// mots de numérotation qui peuvent précéder le début d'un titre (« SECTION 2 — LA CONFÉRENCE »)
const NUM_TOKEN = /^(?:[IVXLC]+|\d+(?:er|e|ère)?|\p{L}|Section|Sous-section|Paragraphe|Chapitre|Chapter|Partie|Part|Unit|Leçon)?[.):\-–—]*$/iu
const NUM_WORD = /^(Section|Sous-section|Paragraphe|Chapitre|Chapter|Partie|Part|Unit|Leçon)$/i

/**
 * Titre écrit tout en capitales → minuscules, sauf le premier mot, les sigles, les noms
 * propres et la numérotation (« SECTION 4 — LE RÈGLEMENT » → « Section 4 — Le règlement »).
 */
function sentenceCase(line) {
  const m = /^(#{1,6} )(.*)$/.exec(line)
  const text = m[2]
  const caps = text.replace(/[^\p{L}]/gu, '')
  if (caps.length < 6 || caps !== caps.toUpperCase()) return line
  // un tiret final n'appartient pas au mot (« VI- » reste un numéro romain)
  const out = text.replace(/\p{L}(?:[\p{L}'’]|-(?=\p{L}))*/gu, (w, off) => {
    const before = text.slice(0, off)
    const tokens = before.split(/\s+/).filter(Boolean)
    // début du titre : rien avant, sinon seulement la numérotation (« I. », « A — », « Section 2 — »)
    const punct = (x) => /^[\p{P}\p{S}]+$/u.test(x ?? '')
    // une lettre seule ne numérote que suivie d'une ponctuation (« A. », « A — ») : « À RETENIR » non
    const start = tokens.every((x, n) => punct(x) || (NUM_TOKEN.test(x) && (!/^\p{L}$/u.test(x) || punct(tokens[n + 1]))))
    const afterNumWord = NUM_WORD.test(tokens[tokens.length - 1] ?? '')
    const numbering = /^[.)]/.test(text.slice(off + w.length)) || afterNumWord
    if (/^[IVXLC]+$/.test(w) && (start || numbering)) return w // numéro romain
    // lettre seule : numérotation « A. » ou pronom anglais « I » ; sinon « à », « -s », article « a »
    if (w.length === 1) return start || w === 'I' || numbering ? w : w.toLowerCase()
    const el = /^([LDJNSCMQ]U?)(['’])(.+)$/.exec(w)
    const [pre, apo, bare] = el ? [el[1], el[2], el[3]] : ['', '', w]
    const elide = (s) => (pre ? (start ? pre.charAt(0) + pre.slice(1).toLowerCase() : pre.toLowerCase()) + apo : '') + s
    if (ACRONYMS.has(bare)) return elide(bare)
    const lw = bare.toLowerCase()
    const proper = PROPER.get(lw)
    if (proper) return elide(proper)
    return elide(start && !pre ? lw.charAt(0).toUpperCase() + lw.slice(1) : lw)
  })
  return m[1] + out
}

/** « ## À retenir » suivi de quelques lignes sans sous-titre → encadré 🎯. */
function retainCallouts(md) {
  const L = md.split('\n'), out = []
  const RETAIN = /^#{2,6}\s+(?:[🧠🎯📌⭐]️?\s*)?((?:À|A) retenir\b.*|L['’]essentiel\b.*|(?:Fiche de révision )?à mémoriser\b.*|To remember\b.*)$/iu
  for (let i = 0; i < L.length; i++) {
    const m = RETAIN.exec(L[i])
    if (!m) { out.push(L[i]); continue }
    let j = i + 1
    while (j < L.length && !/^#{1,6}\s/.test(L[j])) j++
    const body = L.slice(i + 1, j)
    while (body.length && !body[0].trim()) body.shift()
    while (body.length && !body[body.length - 1].trim()) body.pop()
    if (!body.length || body.length > 40 || body.some((l) => /^\s*(\||>)/.test(l))) { out.push(L[i]); continue }
    let title = m[1].trim()
    if (title === title.toUpperCase()) title = title.charAt(0) + title.slice(1).toLowerCase()
    out.push(`> **🎯 ${title}**`, '>', ...body.map((l) => (l.trim() ? `> ${l}` : '>')), '')
    i = j - 1
  }
  return out.join('\n')
}
