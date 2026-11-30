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
  isValidDuration, mediaDurationsFor, isPodcastScript, podcastWords, estimatePodcastSeconds, podcastTranscript,
  mediaStagesFor, mediaStageIndexFor, type PodcastScript,
} from '../src/media-generation.ts'
import { MEDIA_CREDITS_MONTHLY, USAGE_PERIOD, quotaMessage, usageLimit, nextPlanWithMore } from '../src/subscriptions.ts'

describe('mediaCreditCost', () => {
  it('narration selon la durée + 1 crédit par format vidéo', () => {
    assert.equal(mediaCreditCost({ durationMinutes: 1, wantVideo: true, wantPodcast: false, formats: ['16:9'] }), 2)
    assert.equal(mediaCreditCost({ durationMinutes: 3, wantVideo: true, wantPodcast: true, formats: ['16:9'] }), 3)
    assert.equal(mediaCreditCost({ durationMinutes: 5, wantVideo: true, wantPodcast: false, formats: ['16:9', '9:16'] }), 5)
    assert.equal(mediaCreditCost({ durationMinutes: 10, wantVideo: true, wantPodcast: true, formats: ['16:9', '9:16', '1:1'] }), 8)
  })
  it('podcast à deux voix : 1 crédit par tranche de 5 minutes, formats ignorés', () => {
    assert.equal(mediaCreditCost({ durationMinutes: 5, wantVideo: false, wantPodcast: true, formats: ['16:9'] }), 1)
    assert.equal(mediaCreditCost({ durationMinutes: 10, wantVideo: false, wantPodcast: true, formats: [] }), 2)
    assert.equal(mediaCreditCost({ durationMinutes: 20, wantVideo: false, wantPodcast: true, formats: [] }), 4)
    // 3 minutes n'est pas une durée de podcast.
    assert.equal(mediaCreditCost({ durationMinutes: 3, wantVideo: false, wantPodcast: true, formats: [] }), 0)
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

describe('podcast à deux voix', () => {
  const script: PodcastScript = {
    kind: 'podcast', title: 'La cinétique', language: 'fr', targetDurationSeconds: 300, summary: 'Résumé.',
    hosts: { A: 'Sam', B: 'Léa' },
    segments: [
      { title: 'Accroche', turns: [{ speaker: 'A', text: 'T’as déjà vu le lait tourner en été ?' }, { speaker: 'B', text: 'Oh oui, en quelques heures.' }] },
      { title: 'La vitesse', turns: [{ speaker: 'B', text: 'La chaleur accélère la réaction.' }] },
    ],
  }
  it('durées : vidéo jusqu’à 10 min, podcast de 5 à 20 min', () => {
    assert.equal(isValidDuration('video', 10), true)
    assert.equal(isValidDuration('video', 20), false)
    assert.equal(isValidDuration('podcast', 20), true)
    assert.equal(isValidDuration('podcast', 1), false)
    assert.deepEqual([...mediaDurationsFor('podcast')], [5, 10, 15, 20])
  })
  it('reconnaît un script de podcast', () => {
    assert.equal(isPodcastScript(script), true)
    assert.equal(isPodcastScript({ title: 'vidéo', scenes: [] }), false)
    assert.equal(isPodcastScript(null), false)
  })
  it('compte les mots et estime la durée', () => {
    assert.equal(podcastWords(script), 19)
    assert.equal(estimatePodcastSeconds(script), Math.round(19 / 3))
  })
  it('transcription avec les prénoms des animateurs', () => {
    const t = podcastTranscript(script)
    assert.ok(t.startsWith('La cinétique'))
    assert.ok(t.includes('Sam : T’as déjà vu'))
    assert.ok(t.includes('Léa : La chaleur'))
    assert.ok(t.includes('— La vitesse —'))
  })
  it('étapes d’un podcast : montage à la fin de l’audio', () => {
    assert.equal(mediaStagesFor('podcast').length, 4)
    assert.equal(mediaStageIndexFor('podcast', 'scripting'), 1)
    assert.equal(mediaStageIndexFor('podcast', 'generating_audio', 50), 2)
    assert.equal(mediaStageIndexFor('podcast', 'generating_audio', 95), 3)
    assert.equal(mediaStageIndexFor('podcast', 'completed'), 4)
    assert.equal(mediaStageIndexFor('video', 'rendering_video'), mediaStageIndex('rendering_video'))
  })
})

describe('durée automatique', () => {
  it('une partie donne un contenu court, un chapitre long un contenu plus long', async () => {
    const { autoDurationMinutes, mediaCreditRange } = await import('../src/media-generation.ts')
    assert.equal(autoDurationMinutes('podcast', 1500, true), 5)
    assert.equal(autoDurationMinutes('podcast', 4000, true), 10)
    assert.equal(autoDurationMinutes('podcast', 4000, false), 10)
    assert.equal(autoDurationMinutes('podcast', 23000, false), 20)
    assert.equal(autoDurationMinutes('video', 1500, true), 3)
    assert.equal(autoDurationMinutes('video', 23000, false), 10)
    for (const [t, chars, part] of [['podcast', 100, true], ['podcast', 99999, false], ['video', 100, true], ['video', 99999, false]] as const) {
      assert.ok(isValidDuration(t, autoDurationMinutes(t, chars, part)))
    }
    assert.deepEqual(mediaCreditRange('podcast', false), [2, 4])
    assert.deepEqual(mediaCreditRange('podcast', true), [1, 2])
    assert.deepEqual(mediaCreditRange('video', true), [3, 4])
  })
})
