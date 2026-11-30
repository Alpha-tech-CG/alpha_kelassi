/**
 * Limite du jour de Cognix IA (30/11). Module pur, testé par node --test.
 *
 * Deux cas donnent le même message à l'élève :
 *  - Google refuse (429 « par jour ») : la clé a atteint son plafond quotidien ;
 *  - notre budget de jetons du jour est atteint (AI_DAILY_TOKEN_BUDGET) : avec
 *    une clé facturée, Google ne bloque plus, c'est ce plafond qui protège la
 *    facture.
 * Les réponses déjà en cache restent servies : elles ne coûtent aucun jeton.
 */
import { dailyQuotaOf } from '@/lib/media/rate-limit'

export const AI_DAILY_LIMIT_CODE = 'AI_DAILY_LIMIT'
export const AI_DAILY_LIMIT_MESSAGE =
  'Les jetons du jour de Cognix IA sont épuisés. Reviens demain : ta question n’a pas été décomptée.'

/** AI_DAILY_TOKEN_BUDGET : entier positif (jetons par jour, tous élèves confondus), sinon pas de plafond. */
export function parseTokenBudget(raw: string | undefined): number | null {
  const n = Number((raw ?? '').replace(/[\s_]/g, ''))
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : null
}

export function budgetReached(used: number | null | undefined, budget: number | null): boolean {
  return budget !== null && (Number(used) || 0) >= budget
}

/** Tous les modèles essayés ont-ils été refusés pour la limite du jour ? */
export function allDailyLimited(errors: unknown[]): boolean {
  return errors.length > 0 && errors.every((e) => dailyQuotaOf(e) !== null)
}

/** Clé Redis du compteur de jetons d'un jour (« 2026-11-30 »). */
export function tokenCounterKey(day: string): string {
  return `ai:tokens:${day}`
}
