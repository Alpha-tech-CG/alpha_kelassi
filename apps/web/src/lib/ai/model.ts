/**
 * Modèle Gemini utilisé partout (tuteur, quiz, résumés, modération…).
 *
 * Le 28/11/2026, Google a retiré `gemini-2.5-flash` pour les nouveaux comptes
 * (404 « no longer available to new users ») : le tuteur de l'app ne répondait
 * plus. `gemini-3.5-flash` accepte encore `thinkingBudget: 0` (réflexion
 * coupée, réponses rapides). Pour changer de modèle sans redéployer le code,
 * définir GEMINI_MODEL dans les variables d'environnement Vercel.
 */
export const GEMINI_MODEL = process.env['GEMINI_MODEL'] || 'gemini-3.5-flash'
