import { z } from 'zod'
import { PART_KEY } from './chapter-parts'
import { MEDIA_DURATIONS, MEDIA_FORMATS, MEDIA_LIMITS, MEDIA_STYLES, isValidDuration, type MediaDuration } from '@alpha-kelassi/types'

/**
 * Corps des requêtes du Studio (validés par Zod avant toute action).
 * Noms de champs alignés sur la spécification : courseSourceId, contentType,
 * style, voiceId, duration, formats, includeQuiz.
 */

const uuid = z.string().uuid()

const options = {
  style: z.enum(MEDIA_STYLES),
  voiceId: z.string().trim().regex(/^[a-z0-9-]{2,40}$/),
  /** Facultative : sans durée, le serveur la choisit d'après la longueur du cours. */
  duration: z.custom<MediaDuration>(
    (v) => typeof v === 'number' && (MEDIA_DURATIONS as readonly number[]).includes(v),
    { message: 'durée invalide (vidéo : 1, 3, 5 ou 10 min ; podcast : 5, 10, 15 ou 20 min)' },
  ).optional(),
  /** Une vidéo expliquée OU un podcast à deux voix (plus de « les deux »). */
  contentType: z.enum(['video', 'podcast'], { errorMap: () => ({ message: 'choisis une vidéo ou un podcast' }) }),
  formats: z.array(z.enum(MEDIA_FORMATS)).max(3).default(['16:9']),
  includeQuiz: z.boolean().default(false),
  includeSubtitles: z.boolean().default(true),
  language: z.string().refine((l) => MEDIA_LIMITS.languages.includes(l), 'langue non gérée').default('fr'),
}

export const CreateGenerationSchema = z.discriminatedUnion('sourceType', [
  z.object({
    sourceType: z.literal('chapter'),
    courseSourceId: uuid,
    /** Partie précise du chapitre (leçon ou intertitre), voir lib/media/chapter-parts.ts. */
    part: z.string().regex(PART_KEY, 'partie invalide').optional(),
    ...options,
  }),
  z.object({ sourceType: z.literal('lesson'), courseSourceId: uuid, ...options }),
  z.object({
    sourceType: z.literal('text'),
    title: z.string().trim().min(1).max(MEDIA_LIMITS.titleMaxChars),
    text: z.string().min(MEDIA_LIMITS.sourceMinChars).max(MEDIA_LIMITS.sourceMaxChars * 2),
    rightsConfirmed: z.literal(true, { errorMap: () => ({ message: 'confirmation des droits requise' }) }),
    ...options,
  }),
  z.object({
    sourceType: z.literal('pdf'),
    title: z.string().trim().max(MEDIA_LIMITS.titleMaxChars).optional(),
    rightsConfirmed: z.literal(true, { errorMap: () => ({ message: 'confirmation des droits requise' }) }),
    ...options,
  }),
]).superRefine((body, ctx) => {
  if (body.contentType === 'video' && body.formats.length === 0) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['formats'], message: 'choisis au moins un format vidéo' })
  }
  if (body.duration !== undefined && !isValidDuration(body.contentType, body.duration)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['duration'], message: body.contentType === 'podcast' ? 'podcast : 5, 10, 15 ou 20 minutes' : 'vidéo : 1, 3, 5 ou 10 minutes' })
  }
})

export type CreateGenerationBody = z.infer<typeof CreateGenerationSchema>

/** Formats retenus : dédoublonnés, et vides pour un podcast seul. */
export function effectiveFormats(body: Pick<CreateGenerationBody, 'contentType' | 'formats'>): string[] {
  return body.contentType === 'podcast' ? [] : [...new Set(body.formats)]
}

export const ScriptUpdateSchema = z.object({
  /** Le script complet modifié par l'élève (revalidé par CourseVideoScriptSchema). */
  script: z.unknown(),
  /** Version lue par l'élève : refuse d'écraser un script plus récent. */
  scriptVersion: z.number().int().min(0),
  /** true = « Valider et générer » (réserve les crédits, lance la voix et le rendu). */
  approve: z.boolean().default(false),
})

export const RetrySchema = z.object({
  /** script = tout refaire (nouveau script, puis voix et rendu) ; media = refaire voix + rendu avec le même script. */
  from: z.enum(['script', 'media']),
})

/** Premier message d'erreur Zod, lisible. */
export function firstIssue(error: z.ZodError): string {
  const i = error.issues[0]
  return i ? `${i.path.join('.') || 'requête'} : ${i.message}` : 'requête invalide'
}
