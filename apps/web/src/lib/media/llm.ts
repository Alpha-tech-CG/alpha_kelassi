import { GoogleGenAI } from '@google/genai'
import type { CourseVideoScript, PodcastScript } from '@alpha-kelassi/types'
import { GEMINI_CHAT_MODELS } from '@/lib/ai/model'
import { buildPodcastOutlinePrompt, buildPodcastPartPrompt, buildPodcastPrompt, buildScriptPrompt, type PodcastOutline, type PodcastRequest, type ScriptRequest } from './script-prompt'
import { checkPodcastDuration, checkScriptDuration, normalizeScript, parsePodcastJson, parsePodcastOutline, parsePodcastPart, parseScriptJson } from './script-schema'
import { MediaError, logMedia } from './errors'
import { QuotaMemory, dailyQuotaOf } from './rate-limit'

const quota = new QuotaMemory()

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
  // Modèles à la limite du jour : on ne les rappelle plus (chaque essai brûle
  // du quota partagé avec Cognix IA). Tous à la limite : échec net, sans relance.
  const models = quota.available(GEMINI_CHAT_MODELS)
  if (!models.length) throw new MediaError('LLM_QUOTA_DAY', 'tous les modèles sont à leur limite du jour')
  let lastError: unknown
  let allDaily = true
  for (const model of models) {
    try {
      const resp = await _genai.models.generateContent({
        model,
        config: { thinkingConfig: { thinkingBudget: 0 }, responseMimeType: 'application/json', temperature: 0.6 },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
      })
      const text = resp.text ?? ''
      if (text) return text
      lastError = new Error('réponse vide')
      allDaily = false
    } catch (err) {
      lastError = err
      const daily = dailyQuotaOf(err)
      if (daily) quota.markExhausted(model, daily.retryAfterSeconds)
      else allDaily = false
      logMedia('llm_model_failed', { model, daily: Boolean(daily), error: err instanceof Error ? err.message.slice(0, 300) : String(err) })
    }
  }
  const detail = lastError instanceof Error ? lastError.message : String(lastError)
  throw new MediaError(allDaily ? 'LLM_QUOTA_DAY' : 'LLM_FAILED', detail.slice(0, 500))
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

/**
 * Script d'un podcast à deux voix. Comme pour la vidéo : validation Zod,
 * contrôle de la longueur, une relance avec la liste des problèmes. Au
 * dernier essai, une discussion un peu courte ou longue reste acceptée
 * (l'élève reçoit un podcast plutôt qu'un échec).
 */
export async function generatePodcastScript(
  req: PodcastRequest,
  generate: TextGenerator = geminiGenerator,
  maxAttempts = 3,
): Promise<PodcastScript> {
  // Au-delà de 10 minutes, un seul appel écrit trop court et trop lentement
  // (mesuré le 29/11 : 2 900 mots au lieu de 3 600, en près de 6 minutes).
  if (req.durationMinutes > 10) return generateLongPodcastScript(req, generate)
  let feedback: string[] = []
  let lastValid: PodcastScript | null = null
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const raw = await generate(buildPodcastPrompt(req, feedback))
    const parsed = parsePodcastJson(raw, {
      language: req.language,
      targetDurationSeconds: req.durationMinutes * 60,
      hosts: req.hosts,
    })
    if (parsed.ok) {
      const duration = checkPodcastDuration(parsed.script)
      // On garde la version la plus proche de la durée visée.
      if (!lastValid || Math.abs(duration.ratio - 1) < Math.abs(checkPodcastDuration(lastValid).ratio - 1)) lastValid = parsed.script
      if (duration.ok) return parsed.script
      feedback = [duration.issue ?? 'durée hors cible']
    } else {
      feedback = parsed.issues
    }
    logMedia('llm_podcast_retry', { attempt, issues: feedback })
  }
  if (lastValid) return lastValid
  throw new MediaError('LLM_INVALID_SCRIPT', feedback.join(' | '))
}

/** Parties du plan écrites ensemble dans un même appel (les groupes partent en parallèle). */
export const PODCAST_SEGMENTS_PER_CALL = 3

/** Regroupe les parties du plan : [[0,1,2],[3,4,5],…]. */
export function groupSegments(count: number, size = PODCAST_SEGMENTS_PER_CALL): number[][] {
  const groups: number[][] = []
  for (let i = 0; i < count; i += size) groups.push(Array.from({ length: Math.min(size, count - i) }, (_, k) => i + k))
  return groups
}

async function withRetries<T>(attempts: number, run: (feedback: string[]) => Promise<{ ok: true; value: T } | { ok: false; issues: string[] }>, label: string): Promise<T> {
  let feedback: string[] = []
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const r = await run(feedback)
    if (r.ok) return r.value
    feedback = r.issues
    logMedia('llm_podcast_retry', { step: label, attempt, issues: feedback })
  }
  throw new MediaError('LLM_INVALID_SCRIPT', `${label}: ${feedback.join(' | ')}`)
}

/**
 * Podcast long (15-20 min) : 1) le plan ; 2) le dialogue des parties, par
 * groupes de trois écrits EN PARALLÈLE avec le plan complet sous les yeux.
 */
export async function generateLongPodcastScript(req: PodcastRequest, generate: TextGenerator = geminiGenerator): Promise<PodcastScript> {
  const outline: PodcastOutline = await withRetries(2, async (feedback) => {
    const r = parsePodcastOutline(await generate(buildPodcastOutlinePrompt(req, feedback)))
    return r.ok ? { ok: true, value: r.outline } : r
  }, 'plan')
  const groups = groupSegments(outline.segments.length)
  const parts = await Promise.all(groups.map((indices) => withRetries(2, async (feedback) => {
    const r = parsePodcastPart(await generate(buildPodcastPartPrompt(req, outline, indices, feedback)), indices.length)
    return r.ok ? { ok: true, value: r.segments } : r
  }, `parties ${indices.map((i) => i + 1).join('-')}`)))
  const script: PodcastScript = {
    kind: 'podcast',
    title: outline.title,
    summary: outline.summary,
    ...(outline.disclaimer ? { disclaimer: outline.disclaimer } : {}),
    language: req.language,
    targetDurationSeconds: req.durationMinutes * 60,
    hosts: req.hosts,
    segments: parts.flat(),
  }
  const duration = checkPodcastDuration(script)
  logMedia('podcast_script_long', { segments: script.segments.length, ratio: Math.round(duration.ratio * 100) / 100 })
  return script
}
