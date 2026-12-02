import { z } from 'zod'
import {
  MEDIA_STYLES, SCENE_ANIMATIONS, SCENE_VISUAL_TYPES, estimateNarrationSeconds, isSpokenText,
  DIALOGUE_WORDS_PER_SECOND, estimatePodcastSeconds, podcastWords,
  type CourseVideoScript, type PodcastScript, type SceneVisualType,
} from '@alpha-kelassi/types'

/**
 * Validation du script par scènes produit par Gemini, puis modifié par
 * l'élève. Rien n'est enregistré ni envoyé à la voix ou au rendu sans être
 * passé par `parseCourseScript`.
 *
 * Le contrat (types `Scene` / `CourseVideoScript`) vit dans
 * packages/types/src/media-generation.ts. `visualData` y est un objet libre :
 * ici, sa forme est vérifiée selon `visualType`, pour que les composants
 * Remotion reçoivent toujours ce qu'ils attendent.
 */

const text = (max: number) => z.string().trim().min(1).max(max)
/** Formule LaTeX affichée à l'écran (KaTeX), jamais lue telle quelle. */
const latex = z.string().trim().min(1).max(300)

export const VISUAL_DATA_SCHEMAS = {
  teacher: z.object({ keyPhrase: text(160) }),
  bullet_points: z.object({ items: z.array(text(140)).min(1).max(6) }),
  code: z.object({ language: text(30), code: z.string().min(1).max(1500) }),
  diagram: z.object({
    layout: z.enum(['flow', 'cycle', 'compare']),
    items: z.array(text(80)).min(2).max(6),
  }),
  quiz: z.object({
    question: text(200),
    choices: z.array(text(120)).min(2).max(4),
    correctIndex: z.number().int().min(0).max(3),
    explanation: text(300),
  }).refine((d) => d.correctIndex < d.choices.length, { message: 'correctIndex hors des choix' }),
  definition: z.object({ term: text(80), definition: text(300), formula: latex.optional() }),
  example: z.object({
    statement: text(300),
    steps: z.array(text(200)).max(6).default([]),
    result: text(200).optional(),
    formula: latex.optional(),
  }),
  recap: z.object({ points: z.array(text(140)).min(1).max(6) }),
} satisfies Record<SceneVisualType, z.ZodTypeAny>

/** Règle partagée (packages/types) : narration lisible par la voix. */
export { isSpokenText }

const KNOWN_ANIMATIONS = new Set<string>(SCENE_ANIMATIONS)

export const SceneSchema = z.object({
  id: z.string().trim().regex(/^[A-Za-z0-9_-]{1,40}$/, 'identifiant de scène invalide'),
  title: text(120),
  narration: text(1200).refine(isSpokenText, {
    message: 'la narration doit être écrite en toutes lettres (pas de LaTeX, Markdown ni symboles)',
  }),
  visualType: z.enum(SCENE_VISUAL_TYPES),
  visualData: z.record(z.unknown()),
  animation: z.string().trim().max(30).default('fade'),
  durationSeconds: z.number().min(2).max(180),
}).transform((scene, ctx) => {
  const parsed = VISUAL_DATA_SCHEMAS[scene.visualType].safeParse(scene.visualData)
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['visualData', ...issue.path], message: issue.message })
    }
    return z.NEVER
  }
  return {
    ...scene,
    visualData: parsed.data as Record<string, unknown>,
    animation: KNOWN_ANIMATIONS.has(scene.animation) ? scene.animation : 'fade',
  }
})

export const QuizItemSchema = z.object({
  question: text(200),
  choices: z.array(text(120)).min(2).max(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: text(300),
}).refine((q) => q.correctIndex < q.choices.length, { message: 'correctIndex hors des choix', path: ['correctIndex'] })

export const CourseVideoScriptSchema = z.object({
  title: text(160),
  language: z.string().regex(/^[a-z]{2}$/),
  targetDurationSeconds: z.number().int().min(30).max(900),
  style: z.enum(MEDIA_STYLES),
  summary: text(1500),
  disclaimer: text(300).optional(),
  scenes: z.array(SceneSchema).min(2).max(40),
  quiz: z.array(QuizItemSchema).max(5).optional(),
}).superRefine((script, ctx) => {
  const seen = new Set<string>()
  script.scenes.forEach((s, i) => {
    if (seen.has(s.id)) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['scenes', i, 'id'], message: `identifiant de scène en double : ${s.id}` })
    seen.add(s.id)
  })
})

// Le schéma et le contrat partagé doivent rester identiques.
type Parsed = z.infer<typeof CourseVideoScriptSchema>
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false
const _contractCheck: Same<Parsed['scenes'][number]['visualType'], CourseVideoScript['scenes'][number]['visualType']> = true
void _contractCheck

/* ── Lecture et normalisation ─────────────────────────────────────────────── */

export type ScriptParseResult =
  | { ok: true; script: CourseVideoScript }
  | { ok: false; issues: string[] }

/** Messages courts, lisibles par Gemini (relance) comme par l'élève (éditeur). */
export function formatIssues(error: z.ZodError, max = 12): string[] {
  return error.issues.slice(0, max).map((i) => `${i.path.join('.') || 'script'} : ${i.message}`)
}

/** Retire les clôtures ```json et le texte autour du JSON renvoyé par un LLM. */
export function extractJsonText(raw: string): string {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(raw)
  const body = (fenced ? fenced[1] : raw) ?? ''
  const start = body.search(/[[{]/)
  const end = Math.max(body.lastIndexOf('}'), body.lastIndexOf(']'))
  return start === -1 || end < start ? body.trim() : body.slice(start, end + 1)
}

/** Valide un script (objet déjà décodé). */
export function parseCourseScript(value: unknown): ScriptParseResult {
  const res = CourseVideoScriptSchema.safeParse(value)
  if (!res.success) return { ok: false, issues: formatIssues(res.error) }
  return { ok: true, script: res.data as CourseVideoScript }
}

/** Valide la réponse brute d'un LLM (texte JSON). */
export function parseScriptJson(raw: string): ScriptParseResult {
  let value: unknown
  try {
    value = JSON.parse(extractJsonText(raw))
  } catch {
    return { ok: false, issues: ['la réponse n’est pas un JSON valide'] }
  }
  return parseCourseScript(value)
}

/**
 * Remet les champs que seul le serveur décide (style, langue, durée visée),
 * renumérote les scènes du LLM si demandé, et recalcule la durée de chaque
 * scène d'après sa narration. Les vraies durées viendront de l'audio généré.
 */
export function normalizeScript(
  script: CourseVideoScript,
  fixed: { style: string; language: string; targetDurationSeconds: number; includeQuiz: boolean },
  opts: { renumber?: boolean } = {},
): CourseVideoScript {
  const scenes = script.scenes.map((s, i) => ({
    ...s,
    id: opts.renumber ? `s${i + 1}` : s.id,
    durationSeconds: estimateNarrationSeconds(s.narration),
  }))
  const out: CourseVideoScript = {
    ...script,
    style: fixed.style,
    language: fixed.language,
    targetDurationSeconds: fixed.targetDurationSeconds,
    scenes: fixed.includeQuiz ? scenes : scenes.filter((s) => s.visualType !== 'quiz'),
  }
  if (!fixed.includeQuiz) delete out.quiz
  return out
}

/** JSON à clés triées : deux scripts égaux donnent la même chaîne, quel que soit l'ordre des clés. */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) => (
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)))
      : v
  ))
}

export function scriptDurationSeconds(script: Pick<CourseVideoScript, 'scenes'>): number {
  return script.scenes.reduce((sum, s) => sum + s.durationSeconds, 0)
}

/**
 * La durée estimée du script est-elle raisonnable par rapport à la cible ?
 * Tolérance large (60 % → 140 %) : l'élève choisit « environ 3 minutes ».
 */
export function checkScriptDuration(script: Pick<CourseVideoScript, 'scenes' | 'targetDurationSeconds'>): { ok: boolean; ratio: number; issue?: string } {
  const ratio = scriptDurationSeconds(script) / script.targetDurationSeconds
  if (ratio < 0.6) return { ok: false, ratio, issue: `le script est trop court (${Math.round(ratio * 100)} % de la durée visée) : allonge la narration` }
  if (ratio > 1.4) return { ok: false, ratio, issue: `le script est trop long (${Math.round(ratio * 100)} % de la durée visée) : raccourcis la narration` }
  return { ok: true, ratio }
}

/* ── Podcast à deux voix ──────────────────────────────────────────────────── */

const spoken = (max: number) => text(max).refine(isSpokenText, {
  message: 'réplique à écrire en toutes lettres (pas de LaTeX, Markdown ni symboles)',
}).refine((v) => !/[[\]]|\((?:rires?|pause|silence)[^)]*\)/i.test(v), { message: 'pas de didascalies entre crochets ou parenthèses' })

export const PodcastScriptSchema = z.object({
  title: text(160),
  summary: text(1500),
  disclaimer: text(300).optional(),
  segments: z.array(z.object({
    title: text(120),
    turns: z.array(z.object({ speaker: z.enum(['A', 'B']), text: spoken(900) })).min(1).max(120),
  })).min(2).max(24),
}).superRefine((s, ctx) => {
  const speakers = new Set(s.segments.flatMap((seg) => seg.turns.map((t) => t.speaker)))
  if (speakers.size < 2) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['segments'], message: 'les deux animateurs (A et B) doivent parler' })
})

export type PodcastParseResult = { ok: true; script: PodcastScript } | { ok: false; issues: string[] }

/** Valide la réponse brute d'un LLM et y ajoute ce que décide le serveur (prénoms, langue, durée). */
export function parsePodcastJson(
  raw: string,
  fixed: { language: string; targetDurationSeconds: number; hosts: { A: string; B: string } },
): PodcastParseResult {
  let value: unknown
  try { value = JSON.parse(extractJsonText(raw)) } catch { return { ok: false, issues: ['la réponse n’est pas un JSON valide'] } }
  const res = PodcastScriptSchema.safeParse(value)
  if (!res.success) return { ok: false, issues: formatIssues(res.error) }
  return {
    ok: true,
    script: {
      kind: 'podcast',
      title: res.data.title,
      summary: res.data.summary,
      ...(res.data.disclaimer ? { disclaimer: res.data.disclaimer } : {}),
      language: fixed.language,
      targetDurationSeconds: fixed.targetDurationSeconds,
      hosts: fixed.hosts,
      segments: res.data.segments,
    },
  }
}

/** Durée estimée du podcast par rapport à la cible (tolérance 70 % → 130 %). */
export function checkPodcastDuration(script: Pick<PodcastScript, 'segments' | 'targetDurationSeconds'>): { ok: boolean; ratio: number; issue?: string } {
  const words = podcastWords(script)
  const target = Math.round((script.targetDurationSeconds * DIALOGUE_WORDS_PER_SECOND))
  const ratio = estimatePodcastSeconds(script) / script.targetDurationSeconds
  if (ratio < 0.7) return { ok: false, ratio, issue: `la discussion est trop courte : ${words} mots pour environ ${target} attendus. Développe davantage chaque notion (exemples, questions, reformulations).` }
  if (ratio > 1.3) return { ok: false, ratio, issue: `la discussion est trop longue : ${words} mots pour environ ${target} attendus. Resserre.` }
  return { ok: true, ratio }
}

/* ── Podcast long : plan et parties ───────────────────────────────────────── */

const PodcastSegmentSchema = z.object({
  title: text(120),
  turns: z.array(z.object({ speaker: z.enum(['A', 'B']), text: spoken(900) })).min(1).max(120),
})

export const PodcastOutlineSchema = z.object({
  title: text(160),
  summary: text(1500),
  disclaimer: text(300).optional(),
  segments: z.array(z.object({ title: text(120), points: z.array(text(300)).min(1).max(8) })).min(3).max(20),
})

export function parsePodcastOutline(raw: string): { ok: true; outline: z.infer<typeof PodcastOutlineSchema> } | { ok: false; issues: string[] } {
  let value: unknown
  try { value = JSON.parse(extractJsonText(raw)) } catch { return { ok: false, issues: ['la réponse n’est pas un JSON valide'] } }
  const res = PodcastOutlineSchema.safeParse(value)
  return res.success ? { ok: true, outline: res.data } : { ok: false, issues: formatIssues(res.error) }
}

/** Parties écrites pour un groupe du plan : exactement `expected` parties. */
export function parsePodcastPart(raw: string, expected: number): { ok: true; segments: PodcastScript['segments'] } | { ok: false; issues: string[] } {
  let value: unknown
  try { value = JSON.parse(extractJsonText(raw)) } catch { return { ok: false, issues: ['la réponse n’est pas un JSON valide'] } }
  const res = z.object({ segments: z.array(PodcastSegmentSchema).min(1).max(8) }).safeParse(value)
  if (!res.success) return { ok: false, issues: formatIssues(res.error) }
  if (res.data.segments.length !== expected) return { ok: false, issues: [`il fallait exactement ${expected} partie(s), dans l'ordre du plan`] }
  return { ok: true, segments: res.data.segments }
}
