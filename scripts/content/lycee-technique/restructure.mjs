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
export const letters = (s) => s.normalize('NFC').toLowerCase().replace(/\\(?:frac|text|mathrm|times|quad|infty|cdot|left|right|dfrac)\b/g, '').replace(/[^\p{L}\p{N}]/gu, '')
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
  md = md.replace(/\$(\d{1,3}|[IVXLC]{1,6})\s*\^\{\s*(ère|ème|er|ere|eme|e|re|nd|nde)\s*\}\$/g, '$1$2')
  // $ … $ qui contient au moins trois mots français : on retire les dollars, on garde les exposants simples
  // (toutes les paires sont lues dans l'ordre, même courtes : sinon le texte ENTRE deux
  // formules serait pris pour une formule)
  md = md.replace(/(?<!\$)\$(?!\$)([^$\n]{1,300}?)\$(?!\$)/g, (all, inner) => {
    if (inner.length < 8) return all
    const plain = inner.replace(/\\[a-zA-Z]+/g, '')
    const words = (plain.match(/\p{L}{3,}/gu) || []).filter((w) => !/^(frac|text|lim|sin|cos|tan|ln|log|exp|max|min|infty|times)$/.test(w))
    // du texte avec un ordinal en exposant (« Tout au long du XX^{e} ») ou au moins trois mots
    const ordinal = /\^\{(e|er|ère|ème|re)\}/.test(inner)
    if (words.length < (ordinal ? 1 : 3)) return all
    if (/\\(frac|sqrt|sum|int|lim|text)|[=<>]/.test(inner)) return all
    return inner.replace(/\^\{(e|er|ère|ème|re)\}/g, '$1').replace(/\^\{([^{}]+)\}/g, '$1').replace(/_\{([^{}]+)\}/g, '$1')
  })
  // « dé-but » : coupure de mot restée dans la ligne après le retrait des dollars
  md = md.replace(/\b(dé|re|pro|ma|con|com|in|ex|tra|pré)-(but|veloppement|ment|tion|sion|rique|tique|nomique)\b/gu, '$1$2')
  return md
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

/**
 * Restructure une leçon. `wrapped` force (ou interdit) le recollage des lignes ;
 * par défaut, il est décidé d'après le texte.
 */
export function restructure(md, { wrapped = looksWrapped(md) } = {}) {
  md = fixFakeMath(md.replace(/\r\n/g, '\n'))
  const lines = md.split('\n').map((l) => l.replace(/[ \t ‭‬‪]+$/, ''))
  const width = wrapWidth(lines)
  const out = []
  // niveau de titre associé à une profondeur de numérotation (« 2 » → 4 si « #### 2. … » existe)
  const depthLevel = {}
  let lastHeading = 2

  const push = (...s) => out.push(...s)
  const prev = () => out[out.length - 1] ?? ''

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i]
    let t = line.trim()
    const next = (lines[i + 1] ?? '').trim()

    if (!t) { push(''); continue }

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
      const num = /^#{1,6}\s+(\d{1,2}(?:[.-]\d{1,2})*)[.)\-–\s]/.exec(t)?.[1]
      if (num) depthLevel[num.split(/[.-]/).length] = hl
      if (/^#{1,6}\s+(I{1,3}|IV|VI{0,3}|IX|X)\s*[-–.)]/.test(t)) depthLevel.roman ??= hl
      push('', t, ''); continue
    }
    // « - INTRODUCTION : texte » → titre + paragraphe
    const intro = INTRO.exec(t)
    if (intro && (intro[2] || t.length < 20)) {
      const lvl = Math.max(3, depthLevel.roman ?? 3)
      push('', `${'#'.repeat(lvl)} ${intro[1].charAt(0) + intro[1].slice(1).toLowerCase()}`, '')
      if (intro[2]) push(intro[2])
      continue
    }

    if (MARKER.test(t)) { push(line); continue }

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
  return res.join('\n\n').split('\n').map((l) => (/^#{1,6} /.test(l) ? l.replace(/\*\*/g, '') : l)).join('\n')
    .replace(/\n{3,}/g, '\n\n').trim() + '\n'
}
