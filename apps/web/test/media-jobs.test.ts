/**
 * Tests de la création des demandes (validation du corps), de la vue d'un
 * job renvoyée par l'API, et des erreurs présentées à l'élève.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { CreateGenerationSchema, effectiveFormats, RetrySchema, ScriptUpdateSchema } from '../src/lib/media/requests.ts'
import { toJobView, estimateRemainingSeconds, isJobStalled, type MediaJobRow } from '../src/lib/media/job-view.ts'
import { MediaError, toMediaError, mediaErrorBody, MEDIA_ERRORS } from '../src/lib/media/errors.ts'

const CHAPTER = '0b6a2a52-6c5a-4d0e-9d55-0f3b3a2a9c11'
const opts = { style: 'tableau_blanc', voiceId: 'prof-claire', duration: 3, contentType: 'video', formats: ['16:9'] }

describe('CreateGenerationSchema', () => {
  it('accepte un chapitre existant avec les options par défaut', () => {
    const r = CreateGenerationSchema.safeParse({ sourceType: 'chapter', courseSourceId: CHAPTER, ...opts })
    assert.equal(r.success, true)
    if (r.success) {
      assert.equal(r.data.includeSubtitles, true)
      assert.equal(r.data.includeQuiz, false)
      assert.equal(r.data.language, 'fr')
    }
  })
  it('exige la confirmation des droits pour un texte collé ou un PDF', () => {
    const text = 'x'.repeat(300)
    assert.equal(CreateGenerationSchema.safeParse({ sourceType: 'text', title: 'Mon cours', text, ...opts }).success, false)
    assert.equal(CreateGenerationSchema.safeParse({ sourceType: 'text', title: 'Mon cours', text, rightsConfirmed: true, ...opts }).success, true)
    assert.equal(CreateGenerationSchema.safeParse({ sourceType: 'pdf', rightsConfirmed: false, ...opts }).success, false)
  })
  it('refuse un texte trop court, une durée ou un style inconnus', () => {
    assert.equal(CreateGenerationSchema.safeParse({ sourceType: 'text', title: 'T', text: 'court', rightsConfirmed: true, ...opts }).success, false)
    assert.equal(CreateGenerationSchema.safeParse({ sourceType: 'chapter', courseSourceId: CHAPTER, ...opts, duration: 7 }).success, false)
    assert.equal(CreateGenerationSchema.safeParse({ sourceType: 'chapter', courseSourceId: CHAPTER, ...opts, style: 'pixel_art' }).success, false)
    assert.equal(CreateGenerationSchema.safeParse({ sourceType: 'chapter', courseSourceId: 'pas-un-uuid', ...opts }).success, false)
  })
  it('exige un format pour une vidéo, pas pour un podcast seul', () => {
    assert.equal(CreateGenerationSchema.safeParse({ sourceType: 'chapter', courseSourceId: CHAPTER, ...opts, formats: [] }).success, false)
    const podcast = CreateGenerationSchema.safeParse({ sourceType: 'chapter', courseSourceId: CHAPTER, ...opts, contentType: 'podcast', voiceId: 'duo-lea-sam', duration: 10, formats: [] })
    assert.equal(podcast.success, true)
  })
  it('vidéo OU podcast, chacun avec ses durées', () => {
    const base = { sourceType: 'chapter', courseSourceId: CHAPTER, ...opts }
    assert.equal(CreateGenerationSchema.safeParse({ ...base, contentType: 'both' }).success, false)
    assert.equal(CreateGenerationSchema.safeParse({ ...base, contentType: 'podcast', duration: 20, formats: [] }).success, true)
    assert.equal(CreateGenerationSchema.safeParse({ ...base, contentType: 'podcast', duration: 3, formats: [] }).success, false)
    assert.equal(CreateGenerationSchema.safeParse({ ...base, contentType: 'video', duration: 20 }).success, false)
    assert.equal(CreateGenerationSchema.safeParse({ ...base, contentType: 'video', duration: 10 }).success, true)
  })
  it('formats retenus : dédoublonnés, vides pour un podcast', () => {
    assert.deepEqual(effectiveFormats({ contentType: 'video', formats: ['16:9', '16:9', '9:16'] }), ['16:9', '9:16'])
    assert.deepEqual(effectiveFormats({ contentType: 'podcast', formats: ['16:9'] }), [])
  })
  it('valide les corps des routes script et retry', () => {
    assert.equal(ScriptUpdateSchema.safeParse({ script: {}, scriptVersion: 1 }).success, true)
    assert.equal(ScriptUpdateSchema.safeParse({ script: {} }).success, false)
    assert.equal(RetrySchema.safeParse({ from: 'media' }).success, true)
    assert.equal(RetrySchema.safeParse({ from: 'tout' }).success, false)
  })
})

function job(over: Partial<MediaJobRow> = {}): MediaJobRow {
  return {
    id: 'job-1', user_id: 'u1', source_type: 'chapter', source_id: CHAPTER, source_title: 'Les suites', source_text: '…',
    language: 'fr', style: 'tableau_blanc', voice_id: 'prof-claire', duration_minutes: 3, formats: ['16:9'],
    want_video: true, want_podcast: true, include_quiz: false, include_subtitles: true,
    status: 'scripting', current_step: 'script', progress: 10, script: null, script_version: 0, script_edited: false,
    script_approved_at: null, credits_cost: 3, credits_status: 'none', credit_request_key: null, attempt: 1, step_attempts: 0,
    error_code: null, error_message: null, provider_state: {}, locked_until: null, origin: 'student', cache_key: null, library_id: null, library_meta: {},
    created_at: '2026-11-29T10:00:00Z', updated_at: '2026-11-29T10:00:00Z', completed_at: null, canceled_at: null,
    ...over,
  }
}

describe('toJobView', () => {
  it('expose le type de contenu et cache l’erreur tant que le job n’a pas échoué', () => {
    const v = toJobView(job({ error_code: 'LLM_FAILED', error_message: 'x' }))
    assert.equal(v.options.contentType, 'both')
    assert.equal(v.error, null)
    const failed = toJobView(job({ status: 'failed', error_code: 'LLM_FAILED', error_message: 'Relance la création.' }))
    assert.deepEqual(failed.error, { code: 'LLM_FAILED', message: 'Relance la création.' })
  })
  it('ne propose que les fichiers de la dernière passe, sans l’audio par scène', () => {
    const asset = (id: string, kind: string, attempt: number) => ({ id, kind, format: null, scene_id: null, attempt, storage_provider: "s3" as const, storage_key: id, mime_type: 'x', bytes: 1, duration_seconds: null, url: `https://s3/${id}` })
    const v = toJobView(job({ status: 'completed', attempt: 1 }), [asset('old', 'video', 0), asset('new', 'video', 1), asset('s1', 'scene_audio', 1)])
    assert.deepEqual(v.assets.map((a) => a.id), ['new'])
  })
})

describe('estimateRemainingSeconds / isJobStalled', () => {
  it('estime selon l’étape, rien quand l’élève doit agir', () => {
    assert.equal(estimateRemainingSeconds(job({ status: 'scripting' })), 25)
    assert.equal(estimateRemainingSeconds(job({ status: 'awaiting_script_approval' })), null)
    const start = estimateRemainingSeconds(job({ status: 'rendering_video', progress: 60 }))!
    const late = estimateRemainingSeconds(job({ status: 'rendering_video', progress: 95 }))!
    assert.ok(late < start)
  })
  it('détecte un job actif arrêté en route (verrou expiré, pas de mise à jour)', () => {
    const now = new Date('2026-11-29T10:05:00Z').getTime()
    assert.equal(isJobStalled(job(), now), true)
    assert.equal(isJobStalled(job({ locked_until: '2026-11-29T10:06:00Z' }), now), false)
    assert.equal(isJobStalled(job({ status: 'awaiting_script_approval' }), now), false)
    assert.equal(isJobStalled(job({ updated_at: '2026-11-29T10:04:55Z' }), now), false)
  })
})

describe('erreurs du Studio', () => {
  it('chaque code a un message clair et un statut HTTP', () => {
    for (const [code, e] of Object.entries(MEDIA_ERRORS)) {
      assert.ok(e.message.length > 10, code)
      assert.ok(e.status >= 400 && e.status < 600, code)
    }
  })
  it('n’expose jamais le détail technique', () => {
    const err = new MediaError('SPEECH_FAILED', 'ElevenLabs 500: quota_exceeded sk_live…')
    const body = mediaErrorBody(err)
    assert.equal(body.error.code, 'SPEECH_FAILED')
    assert.equal(body.error.retryable, true)
    assert.doesNotMatch(JSON.stringify(body), /sk_live|quota_exceeded/)
  })
  it('convertit une erreur inconnue en INTERNAL', () => {
    const err = toMediaError(new Error('boom'))
    assert.equal(err.code, 'INTERNAL')
    assert.equal(err.status, 500)
  })
  it('transmet la liste des points à corriger du script', () => {
    const body = mediaErrorBody(new MediaError('SCRIPT_INVALID', 'x', ['scenes.0.title : requis']))
    assert.deepEqual((body.error as { issues?: string[] }).issues, ['scenes.0.title : requis'])
  })
})
