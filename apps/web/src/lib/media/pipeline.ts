import type { MediaJobRow } from './job-view'
import { MediaError } from './errors'

/**
 * Étapes payantes du pipeline (après validation du script).
 *
 * Lot 1 : pas encore branchées. `isSpeechConfigured` / `isVideoConfigured`
 * renvoient false tant que les clés ElevenLabs et Remotion Lambda ne sont pas
 * posées ; la route de validation refuse alors AVANT de réserver des crédits.
 * Lot 2 : ElevenLabs (speech.ts) + podcast. Lot 3 : Remotion Lambda (video.ts).
 */

export function isSpeechConfigured(): boolean {
  return Boolean(process.env['ELEVENLABS_API_KEY']) && process.env['MEDIA_SPEECH_ENABLED'] === 'true'
}

export function isVideoConfigured(): boolean {
  return Boolean(process.env['REMOTION_FUNCTION_NAME'] && process.env['REMOTION_SERVE_URL'])
    && process.env['MEDIA_VIDEO_ENABLED'] === 'true'
}

/** Ce que la demande exige pour pouvoir être lancée. */
export function missingCapability(job: Pick<MediaJobRow, 'want_video' | 'want_podcast'>): 'SPEECH_NOT_CONFIGURED' | 'VIDEO_NOT_CONFIGURED' | null {
  if (!isSpeechConfigured()) return 'SPEECH_NOT_CONFIGURED'
  if (job.want_video && !isVideoConfigured()) return 'VIDEO_NOT_CONFIGURED'
  return null
}

export interface StepOutcome {
  /** Champs à écrire sur le job à la fin de l'étape (statut suivant compris). */
  patch: Partial<MediaJobRow>
}

/** Narration de chaque scène, puis podcast et sous-titres. */
export async function runAudioStep(_job: MediaJobRow): Promise<StepOutcome> {
  throw new MediaError('SPEECH_NOT_CONFIGURED', 'étape audio non branchée (lot 2)')
}

/** Lancement puis suivi du rendu Remotion Lambda. */
export async function runRenderStep(_job: MediaJobRow): Promise<StepOutcome> {
  throw new MediaError('VIDEO_NOT_CONFIGURED', 'étape de rendu non branchée (lot 3)')
}
