/**
 * Tests du Studio (règles partagées) : coût en crédits, étapes affichées,
 * estimation de la narration, quotas mensuels.
 * Exécution : `pnpm --filter @alpha-kelassi/types test`.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  mediaCreditCost, mediaStageIndex, estimateNarrationSeconds, countWords, scriptTranscript,
  isMediaJobActive, isMediaJobTerminal, MEDIA_PROGRESS_STAGES, MEDIA_STYLE_META, MEDIA_STYLES,
} from '../src/media-generation.ts'
import { MEDIA_CREDITS_MONTHLY, USAGE_PERIOD, quotaMessage, usageLimit, nextPlanWithMore } from '../src/subscriptions.ts'

describe('mediaCreditCost', () => {
  it('narration selon la durée + 1 crédit par format vidéo', () => {
    assert.equal(mediaCreditCost({ durationMinutes: 1, wantVideo: true, wantPodcast: false, formats: ['16:9'] }), 2)
    assert.equal(mediaCreditCost({ durationMinutes: 3, wantVideo: true, wantPodcast: true, formats: ['16:9'] }), 3)
    assert.equal(mediaCreditCost({ durationMinutes: 5, wantVideo: true, wantPodcast: false, formats: ['16:9', '9:16'] }), 5)
    assert.equal(mediaCreditCost({ durationMinutes: 10, wantVideo: true, wantPodcast: true, formats: ['16:9', '9:16', '1:1'] }), 8)
  })
  it('le podcast seul ne coûte que la narration', () => {
    assert.equal(mediaCreditCost({ durationMinutes: 3, wantVideo: false, wantPodcast: true, formats: ['16:9'] }), 2)
    assert.equal(mediaCreditCost({ durationMinutes: 10, wantVideo: false, wantPodcast: true, formats: [] }), 5)
  })
  it('ignore les formats en double ou inconnus', () => {
    assert.equal(mediaCreditCost({ durationMinutes: 1, wantVideo: true, wantPodcast: false, formats: ['16:9', '16:9', '4:3'] }), 2)
  })
  it('renvoie 0 pour une demande vide ou invalide', () => {
    assert.equal(mediaCreditCost({ durationMinutes: 3, wantVideo: false, wantPodcast: false, formats: ['16:9'] }), 0)
    assert.equal(mediaCreditCost({ durationMinutes: 7, wantVideo: true, wantPodcast: false, formats: ['16:9'] }), 0)
    assert.equal(mediaCreditCost({ durationMinutes: 3, wantVideo: true, wantPodcast: false, formats: [] }), 0)
  })
})

describe('étapes de progression', () => {
  it('5 étapes affichées, dans l’ordre de la spécification', () => {
    assert.deepEqual(MEDIA_PROGRESS_STAGES.map((s) => s.label), [
      'Analyse du cours', 'Création du script', 'Génération de la voix', 'Animation', 'Rendu final',
    ])
  })
  it('associe chaque statut à son étape', () => {
    assert.equal(mediaStageIndex('queued'), 0)
    assert.equal(mediaStageIndex('scripting'), 1)
    assert.equal(mediaStageIndex('awaiting_script_approval'), 1)
    assert.equal(mediaStageIndex('generating_audio'), 2)
    assert.equal(mediaStageIndex('rendering_video'), 4)
    assert.equal(mediaStageIndex('completed'), 5)
  })
  it('distingue statuts actifs et définitifs', () => {
    assert.equal(isMediaJobActive('scripting'), true)
    assert.equal(isMediaJobActive('awaiting_script_approval'), false)
    assert.equal(isMediaJobTerminal('failed'), true)
    assert.equal(isMediaJobTerminal('rendering_video'), false)
  })
})

describe('narration', () => {
  it('estime ~150 mots par minute, 3 s minimum', () => {
    assert.equal(countWords('  un   deux trois '), 3)
    assert.equal(estimateNarrationSeconds('mot '.repeat(150)), 60)
    assert.equal(estimateNarrationSeconds('Bonjour'), 3)
  })
  it('construit la transcription dans l’ordre des scènes', () => {
    const t = scriptTranscript({ title: 'Titre', scenes: [
      { id: 's1', title: 'A', narration: 'Première.', visualType: 'teacher', visualData: {}, animation: 'fade', durationSeconds: 3 },
      { id: 's2', title: 'B', narration: 'Seconde.', visualType: 'recap', visualData: {}, animation: 'fade', durationSeconds: 3 },
    ] })
    assert.match(t, /^Titre[\s\S]*A\nPremière\.[\s\S]*B\nSeconde\.$/)
  })
})

describe('styles', () => {
  it('au moins 3 styles ouverts pour le MVP', () => {
    assert.ok(MEDIA_STYLES.filter((s) => MEDIA_STYLE_META[s].available).length >= 3)
  })
})

describe('crédits Studio (quotas)', () => {
  it('limites mensuelles par formule', () => {
    assert.equal(USAGE_PERIOD.media_credits, 'month')
    assert.equal(usageLimit('media_credits', 'free'), MEDIA_CREDITS_MONTHLY.free)
    assert.equal(usageLimit('media_credits', 'pro_max'), MEDIA_CREDITS_MONTHLY.pro_max)
    assert.ok(MEDIA_CREDITS_MONTHLY.free < MEDIA_CREDITS_MONTHLY.starter)
    assert.ok(MEDIA_CREDITS_MONTHLY.pro < MEDIA_CREDITS_MONTHLY.pro_max)
  })
  it('messages : restant puis épuisé, avec proposition de formule', () => {
    const m = quotaMessage('media_credits', 'free', 1)
    assert.equal(m.reached, false)
    assert.match(m.detail, /Il te reste 1 crédit\./)
    const full = quotaMessage('media_credits', 'free', MEDIA_CREDITS_MONTHLY.free)
    assert.equal(full.reached, true)
    assert.match(full.detail, /Passe à/)
    assert.equal(nextPlanWithMore('media_credits', 'pro_max'), null)
  })
})
