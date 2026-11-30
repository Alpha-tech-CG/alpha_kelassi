/**
 * Limites de débit de Google (Gemini texte et voix). Module pur, testé par
 * node --test.
 *
 * Une réponse 429 dit si la limite est par minute (attendre quelques
 * secondes suffit) ou par jour (inutile de réessayer avant le lendemain :
 * chaque essai brûlerait le peu de quota qui reste, partagé avec Cognix IA).
 */

/**
 * Lecture d'une réponse 429 de Google : limite par jour (inutile d'attendre)
 * ou par minute, avec le délai conseillé (`retryDelay`, ex. « 37s »).
 */
export function parseRateLimit(body: string): { daily: boolean; retryAfterSeconds: number | null } {
  const daily = /PerDay|per day/i.test(body)
  const m = /\\?"retryDelay\\?"\s*:\s*\\?"(\d+(?:\.\d+)?)s/.exec(body) ?? /retry in (\d+(?:\.\d+)?)s/i.exec(body)
  return { daily, retryAfterSeconds: m ? Math.ceil(Number(m[1])) : null }
}

/** Erreur du SDK Gemini due à la limite du jour ? (délai conseillé en secondes, ou null). */
export function dailyQuotaOf(err: unknown): { retryAfterSeconds: number | null } | null {
  const text = err instanceof Error ? err.message : String(err)
  if (!/\b429\b|RESOURCE_EXHAUSTED/.test(text)) return null
  const limit = parseRateLimit(text)
  return limit.daily ? { retryAfterSeconds: limit.retryAfterSeconds } : null
}

/**
 * Modèles à la limite du jour, mémorisés par instance du serveur jusqu'à
 * l'heure indiquée par Google : les demandes suivantes ne les appellent plus.
 */
export class QuotaMemory {
  private readonly until = new Map<string, number>()

  markExhausted(model: string, retryAfterSeconds: number | null, now = Date.now()): void {
    // Sans délai indiqué : une heure (le quota du jour se renouvelle à heure fixe).
    this.until.set(model, now + (retryAfterSeconds ?? 3600) * 1000)
  }

  available(models: readonly string[], now = Date.now()): string[] {
    return models.filter((m) => (this.until.get(m) ?? 0) <= now)
  }
}
