/**
 * Choix du moteur d'affichage d'un contenu Markdown (leçon, énoncé, corrigé).
 *
 * - `MathLessonView` / `MathLessonReader` (WebView : marked + KaTeX) savent tout
 *   afficher : formules, tableaux, encadrés `> **📘 Titre**` sur plusieurs
 *   lignes, italique, retour à la ligne `\`, balises HTML (`<small>` des
 *   crédits d'images), images.
 * - `LessonContent` (rendu natif léger) ne gère que titres, `**gras**`, listes,
 *   tableaux simples et images : le reste s'y affiche brut (astérisques,
 *   antislashs, balises) et chaque ligne `>` y devient une boîte séparée.
 *
 * Module pur (aucun import React Native) : testé par `node --test`.
 */

/** Formules LaTeX : `$…$`, `$$…$$`, ou un `$` seul sur sa ligne (bloc `\begin{array}`). */
const MATH = /\$[^$\n]+\$|\$\$|^[ \t]*\$[ \t]*$/m
/** Ligne de tableau Markdown. */
const TABLE = /^[ \t]*\|.+\|[ \t]*$/m
/** Citation / encadré. */
const QUOTE = /^[ \t]*>/m
/**
 * Italique `*texte*` ou `_texte_` : le délimiteur ouvrant suit un début de ligne,
 * une espace ou une ponctuation ouvrante, et colle au mot (ni `**gras**`, ni
 * puce `* `, ni `3 * 4`, ni `a*b*c`, ni le pointillé `____` d'un texte à trous).
 */
const ITALIC = /(?:^|[\s([{«"'’])(?:\*(?![\s*])[^*\n]*?[^\s*]\*(?![*\w])|\*[^\s*]\*(?![*\w])|_(?![\s_])[^_\n]*?[^\s_]_(?![_\w])|_[^\s_]_(?![_\w]))/m
/** Balise HTML ouvrante ou fermante (`<small>`, `</small>`, `<br/>`, `<sup>`…). */
const HTML_TAG = /<\/?[a-zA-Z][a-zA-Z0-9-]*(?:\s[^<>\n]*)?\/?>/
/** Image Markdown. */
const IMAGE = /!\[[^\]\n]*\]\([^)\s]+/
/** Retour à la ligne forcé : antislash en fin de ligne. */
const HARD_BREAK = /\\[ \t]*$/m

/** Vrai si le contenu doit passer par la WebView plutôt que par `LessonContent`. */
export function needsRichRender(s?: string | null): boolean {
  if (!s) return false
  return (
    MATH.test(s) ||
    TABLE.test(s) ||
    QUOTE.test(s) ||
    ITALIC.test(s) ||
    HTML_TAG.test(s) ||
    IMAGE.test(s) ||
    HARD_BREAK.test(s)
  )
}

/**
 * Images du cache hors-ligne (`file://…`, cf. lib/lessonCache.ts) citées dans un
 * contenu, sans doublon. Une WebView chargée depuis une adresse https ne peut
 * pas les afficher (Android : `allowFileAccess` vaut false ; iOS : accès fichier
 * refusé hors `loadFileURL`) : elles lui sont passées en `data:` URI.
 */
export function localImageUris(s?: string | null): string[] {
  if (!s) return []
  return [...new Set(s.match(/file:\/\/[^\s)"'<>]+/g) ?? [])]
}

/** Type MIME d'une image d'après son extension (défaut : JPEG, comme lessonCache). */
export function imageMime(uri: string): string {
  const ext = (uri.split(/[?#]/)[0]?.match(/\.([a-z0-9]{2,5})$/i)?.[1] ?? '').toLowerCase()
  if (ext === 'png') return 'image/png'
  if (ext === 'gif') return 'image/gif'
  if (ext === 'webp') return 'image/webp'
  if (ext === 'svg') return 'image/svg+xml'
  return 'image/jpeg'
}
