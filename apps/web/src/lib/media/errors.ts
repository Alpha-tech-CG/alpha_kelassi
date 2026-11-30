/**
 * Erreurs du Studio : un code stable (journaux, mobile), un message clair pour
 * l'élève, un statut HTTP, et si une nouvelle tentative a des chances d'aboutir.
 * Le détail technique ne quitte jamais le serveur (journal structuré).
 */

export const MEDIA_ERRORS = {
  SOURCE_NOT_FOUND:     { status: 404, retryable: false, message: 'Ce cours est introuvable ou tu n’y as pas accès.' },
  SOURCE_EMPTY:         { status: 422, retryable: false, message: 'Ce cours ne contient pas assez de texte pour faire une vidéo (200 caractères au moins).' },
  SOURCE_RIGHTS_REQUIRED: { status: 422, retryable: false, message: 'Confirme que tu as le droit d’utiliser ce document avant de l’importer.' },
  PDF_TOO_LARGE:        { status: 413, retryable: false, message: 'Le PDF dépasse 4 Mo. Envoie un fichier plus léger ou colle le texte.' },
  PDF_INVALID:          { status: 422, retryable: false, message: 'Impossible de lire ce PDF. S’il s’agit d’un scan, colle plutôt le texte du cours.' },
  VOICE_UNAVAILABLE:    { status: 422, retryable: false, message: 'Cette voix n’est plus disponible. Choisis-en une autre.' },
  STYLE_UNAVAILABLE:    { status: 422, retryable: false, message: 'Ce style n’est pas encore disponible.' },
  STUDIO_DISABLED:      { status: 503, retryable: false, message: 'Le Studio est momentanément fermé. Réessaie plus tard.' },
  LLM_NOT_CONFIGURED:   { status: 503, retryable: false, message: 'La création du script est momentanément indisponible.' },
  LLM_FAILED:           { status: 502, retryable: true,  message: 'Cognix IA n’a pas réussi à écrire le script. Relance la création.' },
  LLM_QUOTA_DAY:        { status: 503, retryable: false, message: 'Le Studio a atteint sa limite pour aujourd’hui. Rien ne t’a été décompté ; réessaie demain.' },
  LLM_INVALID_SCRIPT:   { status: 502, retryable: true,  message: 'Le script proposé était incomplet. Relance la création.' },
  SCRIPT_INVALID:       { status: 422, retryable: false, message: 'Le script contient des erreurs. Corrige les points signalés.' },
  SCRIPT_NOT_EDITABLE:  { status: 409, retryable: false, message: 'Le script ne peut plus être modifié : la génération a commencé.' },
  SPEECH_NOT_CONFIGURED:{ status: 503, retryable: false, message: 'La génération de la voix n’est pas encore ouverte. Ton script est enregistré.' },
  SPEECH_QUOTA_DAY:     { status: 503, retryable: false, message: 'Le Studio a atteint sa limite de voix pour aujourd’hui. Tes crédits ont été rendus ; réessaie demain.' },
  SPEECH_FAILED:        { status: 502, retryable: true,  message: 'La voix n’a pas pu être générée. Tes crédits ont été rendus ; tu peux relancer.' },
  VIDEO_NOT_CONFIGURED: { status: 503, retryable: false, message: 'Le rendu vidéo n’est pas encore ouvert. Ton script est enregistré.' },
  RENDER_FAILED:        { status: 502, retryable: true,  message: 'Le rendu de la vidéo a échoué. Tes crédits ont été rendus ; tu peux relancer.' },
  STORAGE_FAILED:       { status: 502, retryable: true,  message: 'L’enregistrement des fichiers a échoué. Tes crédits ont été rendus ; tu peux relancer.' },
  JOB_NOT_FOUND:        { status: 404, retryable: false, message: 'Cette génération est introuvable.' },
  JOB_BUSY:             { status: 409, retryable: true,  message: 'Cette génération est déjà en cours de traitement.' },
  INVALID_STATE:        { status: 409, retryable: false, message: 'Cette action n’est pas possible à cette étape.' },
  QUOTA_UNAVAILABLE:    { status: 503, retryable: true,  message: 'Impossible de vérifier tes crédits pour le moment. Réessaie dans un instant.' },
  QUOTA_EXCEEDED:       { status: 402, retryable: false, message: 'Tu n’as plus assez de crédits Studio ce mois-ci. Choisis une durée plus courte ou attends le mois prochain.' },
  PODCAST_NOT_CONFIGURED: { status: 503, retryable: false, message: 'Les podcasts ne sont pas encore ouverts. Réessaie bientôt.' },
  DURATION_INVALID:     { status: 422, retryable: false, message: 'Cette durée n’est pas proposée : vidéo de 1 à 10 minutes, podcast de 5 à 20 minutes.' },
  INTERNAL:             { status: 500, retryable: true,  message: 'Une erreur inattendue est survenue. Réessaie dans un instant.' },
} as const satisfies Record<string, { status: number; retryable: boolean; message: string }>

export type MediaErrorCode = keyof typeof MEDIA_ERRORS

export class MediaError extends Error {
  readonly code: MediaErrorCode
  /** Détail technique, pour les journaux uniquement. */
  readonly detail: string | undefined
  /** Pour SCRIPT_INVALID : la liste des points à corriger, montrée à l'élève. */
  readonly issues: string[] | undefined

  constructor(code: MediaErrorCode, detail?: string, issues?: string[]) {
    super(`${code}${detail ? `: ${detail}` : ''}`)
    this.code = code
    this.detail = detail
    this.issues = issues
  }

  get status(): number { return MEDIA_ERRORS[this.code].status }
  get retryable(): boolean { return MEDIA_ERRORS[this.code].retryable }
  get userMessage(): string { return MEDIA_ERRORS[this.code].message }
}

export function toMediaError(err: unknown): MediaError {
  if (err instanceof MediaError) return err
  return new MediaError('INTERNAL', err instanceof Error ? err.message : String(err))
}

/** Journal structuré (une ligne JSON par événement, lisible dans les logs Vercel). */
export function logMedia(event: string, data: Record<string, unknown>): void {
  const line = JSON.stringify({ scope: 'media', event, at: new Date().toISOString(), ...data })
  if (/fail|error/i.test(event)) console.error(line)
  else console.log(line)
}

/** Corps JSON d'une réponse d'erreur, au format des autres routes de l'API. */
export function mediaErrorBody(err: MediaError) {
  return {
    error: {
      code: err.code,
      message: err.userMessage,
      retryable: err.retryable,
      ...(err.issues ? { issues: err.issues } : {}),
    },
  }
}
