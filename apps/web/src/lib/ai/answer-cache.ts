import { createHash } from 'node:crypto'

/**
 * Cache durable des réponses de Cognix IA (module pur, testé par node --test).
 *
 * Une réponse n'est réutilisée que pour la PREMIÈRE question d'une
 * conversation (sans historique, sans photo, sans audio, sans document) :
 * plus loin dans une conversation, « je ne comprends pas » dépend de ce qui
 * précède. La clé = la classe de l'élève + la question normalisée (casse,
 * accents, ponctuation et espaces ignorés).
 */

export function normalizeQuestion(question: string): string {
  return question
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .replace(/[’']/g, ' ')
    .replace(/[^\p{L}\p{N}+\-*/=^<>]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Formules courtes qui n'ont de sens qu'au milieu d'une conversation. */
const CONVERSATIONAL = /^(oui|non|ok|okay|d accord|merci|salut|bonjour|bonsoir|cc|coucou|je ne comprends pas|je comprends pas|j ai pas compris|je n ai pas compris|explique encore|reexplique|encore|continue|et apres|pourquoi|comment|aide moi|help)( .{0,12})?$/

export function isCacheableQuestion(question: string): boolean {
  const n = normalizeQuestion(question)
  if (n.length < 12 || n.split(' ').length < 3) return false
  if (CONVERSATIONAL.test(n)) return false
  return true
}

export function answerCacheKey(level: string | null | undefined, question: string): string {
  return `${level || 'tous'}:${createHash('sha256').update(normalizeQuestion(question)).digest('hex')}`
}

/** Une réponse trop courte ou interrompue ne mérite pas d'être resservie. */
export function isStorableAnswer(answer: string): boolean {
  return answer.trim().length >= 80
}
