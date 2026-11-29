import { GoogleGenAI } from '@google/genai'
import type { CourseVideoScript } from '@alpha-kelassi/types'
import { GEMINI_CHAT_MODELS } from '@/lib/ai/model'
import { buildScriptPrompt, type ScriptRequest } from './script-prompt'
import { checkScriptDuration, normalizeScript, parseScriptJson } from './script-schema'
import { MediaError, logMedia } from './errors'

/**
 * Écriture du script par Gemini. La réponse est validée par Zod ; si elle est
 * invalide (ou trop courte/longue), Gemini reçoit la liste des problèmes et
 * réessaie une fois. Les modèles de repli de GEMINI_CHAT_MODELS sont essayés
 * en cas de panne (503 « high demand »).
 */

export type TextGenerator = (prompt: string) => Promise<string>

let _genai: GoogleGenAI | null = null

export function isLlmConfigured(): boolean {
  return Boolean(process.env['GEMINI_API_KEY'])
}

const geminiGenerator: TextGenerator = async (prompt) => {
  const key = process.env['GEMINI_API_KEY']
  if (!key) throw new MediaError('LLM_NOT_CONFIGURED')
  if (!_genai) _genai = new GoogleGenAI({ apiKey: key })
  let lastError: unknown
  for (const model of GEMINI_CHAT_MODELS) {
    try {
      const resp = await _genai.models.generateContent({
        model,
        config: { thinkingConfig: { thinkingBudget: 0 }, responseMimeType: 'application/json', temperature: 0.6 },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
      })
      const text = resp.text ?? ''
      if (text) return text
      lastError = new Error('réponse vide')
    } catch (err) {
      lastError = err
      logMedia('llm_model_failed', { model, error: err instanceof Error ? err.message : String(err) })
    }
  }
  throw new MediaError('LLM_FAILED', lastError instanceof Error ? lastError.message : String(lastError))
}

export async function generateCourseScript(
  req: ScriptRequest,
  generate: TextGenerator = geminiGenerator,
  maxAttempts = 2,
): Promise<CourseVideoScript> {
  let feedback: string[] = []
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const raw = await generate(buildScriptPrompt(req, feedback))
    const parsed = parseScriptJson(raw)
    if (parsed.ok) {
      const script = normalizeScript(parsed.script, {
        style: req.style,
        language: req.language,
        targetDurationSeconds: req.durationMinutes * 60,
        includeQuiz: req.includeQuiz,
      }, { renumber: true })
      const duration = checkScriptDuration(script)
      if (duration.ok || attempt === maxAttempts) {
        // Au dernier essai, un script un peu court/long reste utilisable :
        // l'élève le relit et peut l'ajuster dans l'éditeur.
        return script
      }
      feedback = [duration.issue ?? 'durée hors cible']
    } else {
      feedback = parsed.issues
    }
    logMedia('llm_script_retry', { attempt, issues: feedback })
  }
  throw new MediaError('LLM_INVALID_SCRIPT', feedback.join(' | '))
}
