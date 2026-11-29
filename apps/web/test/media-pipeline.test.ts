/**
 * Tests des lots 2-3 du Studio : requête ElevenLabs, erreurs des
 * fournisseurs, état des fournisseurs sur le job, données de la composition
 * Remotion, progression, résumé et noms de fichiers.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import type { CourseVideoScript } from '@alpha-kelassi/types'
import {
  buildSpeechBody, decodeSpeechResponse, modelAcceptsLanguageCode, speechErrorFromResponse, synthesizeSpeech,
} from '../src/lib/media/speech.ts'
import {
  audioProgress, buildRenderProps, providerStateFor, renderProgress, summaryText, videoCues, type SceneAudioState,
} from '../src/lib/media/render-props.ts'
import { downloadName, parseS3StorageKey, s3StorageKey } from '../src/lib/media/asset-names.ts'

const script: CourseVideoScript = {
  title: 'La cinétique chimique',
  language: 'fr',
  targetDurationSeconds: 60,
  style: 'tableau_blanc',
  summary: 'La vitesse d’une réaction mesure la transformation des réactifs.',
  scenes: [
    { id: 's1', title: 'Introduction', narration: 'Bonjour. Aujourd’hui, la vitesse des réactions.', visualType: 'teacher', visualData: { keyPhrase: 'Vitesse' }, animation: 'fade', durationSeconds: 5 },
    { id: 's2', title: 'Définition', narration: 'La vitesse mesure la quantité transformée par seconde.', visualType: 'definition', visualData: { term: 'Vitesse', definition: 'Quantité transformée par unité de temps' }, animation: 'write', durationSeconds: 6 },
  ],
  quiz: [{ question: 'Unité de la vitesse ?', choices: ['mol/L/s', 'mol'], correctIndex: 0, explanation: 'Une concentration par seconde.' }],
}

const audio: Record<string, SceneAudioState> = {
  s1: { path: 'u/j/0/scenes/s1.mp3', seconds: 3.2, bytes: 51200, words: [{ text: 'Bonjour.', start: 0, end: 0.6 }, { text: 'Aujourd’hui,', start: 0.7, end: 1.3 }] },
  s2: { path: 'u/j/0/scenes/s2.mp3', seconds: 4, bytes: 64000, words: [{ text: 'La', start: 0, end: 0.2 }, { text: 'vitesse.', start: 0.25, end: 0.9 }] },
}

describe('ElevenLabs', () => {
  it('n’envoie language_code qu’aux modèles qui l’acceptent', () => {
    assert.equal(modelAcceptsLanguageCode('eleven_multilingual_v2'), false)
    assert.equal(modelAcceptsLanguageCode('eleven_turbo_v2_5'), true)
    const body = buildSpeechBody({ providerVoiceId: 'v', text: 'Salut', language: 'fr', previousText: 'Avant' }, 'eleven_multilingual_v2')
    assert.equal('language_code' in body, false)
    assert.equal(body['previous_text'], 'Avant')
    assert.equal(buildSpeechBody({ providerVoiceId: 'v', text: 'Salut', language: 'fr' }, 'eleven_flash_v2_5')['language_code'], 'fr')
  })
  it('classe les erreurs : clé invalide, voix inconnue, quota, panne', () => {
    assert.equal(speechErrorFromResponse(401, '{"detail":"invalid_api_key"}').code, 'SPEECH_NOT_CONFIGURED')
    assert.equal(speechErrorFromResponse(401, '{"detail":{"status":"quota_exceeded"}}').code, 'SPEECH_FAILED')
    assert.equal(speechErrorFromResponse(404, 'voice_not_found').code, 'VOICE_UNAVAILABLE')
    const e = speechErrorFromResponse(503, 'busy')
    assert.equal(e.code, 'SPEECH_FAILED')
    assert.equal(e.retryable, true)
  })
  it('décode l’audio et l’horodatage', () => {
    const audioB64 = Buffer.alloc(500, 0xff).toString('base64')
    const r = decodeSpeechResponse({ audio_base64: audioB64, alignment: { characters: ['a'], character_start_times_seconds: [0], character_end_times_seconds: [0.1] } })
    assert.equal(r.audio.length, 500)
    assert.deepEqual(r.alignment?.characters, ['a'])
    assert.throws(() => decodeSpeechResponse({}), /SPEECH_FAILED/)
  })
  it('appelle with-timestamps, la clé seulement dans l’en-tête', async () => {
    process.env['ELEVENLABS_API_KEY'] = 'test-key'
    let seen: { url: string; init: RequestInit } | null = null
    const fakeFetch = (async (url: string, init: RequestInit) => {
      seen = { url, init }
      return new Response(JSON.stringify({ audio_base64: Buffer.alloc(300, 1).toString('base64'), alignment: null }), { status: 200 })
    }) as unknown as typeof fetch
    const r = await synthesizeSpeech({ providerVoiceId: 'abc', text: 'Bonjour', language: 'fr' }, fakeFetch)
    assert.equal(r.characters, 7)
    assert.match(seen!.url, /\/text-to-speech\/abc\/with-timestamps\?output_format=mp3_44100_128$/)
    assert.equal((seen!.init.headers as Record<string, string>)['xi-api-key'], 'test-key')
    assert.equal(String(seen!.init.body).includes('test-key'), false)
    delete process.env['ELEVENLABS_API_KEY']
  })
  it('refuse sans clé, avant tout appel', async () => {
    delete process.env['ELEVENLABS_API_KEY']
    await assert.rejects(synthesizeSpeech({ providerVoiceId: 'a', text: 'b', language: 'fr' }), /SPEECH_NOT_CONFIGURED/)
  })
})

describe('état des fournisseurs', () => {
  it('repart de zéro à chaque nouvelle passe', () => {
    const state = providerStateFor({ attempt: 1, provider_state: { attempt: 0, audio: { s1: audio['s1'] }, renders: {} } })
    assert.deepEqual(state.audio, {})
    const same = providerStateFor({ attempt: 0, provider_state: { attempt: 0, audio: { s1: audio['s1'] }, speechCharacters: 40 } })
    assert.equal(same.speechCharacters, 40)
    assert.ok(same.audio['s1'])
  })
  it('fait progresser la barre sans dépasser l’étape suivante', () => {
    assert.equal(audioProgress(0, 4), 35)
    assert.equal(audioProgress(4, 4), 58)
    assert.equal(renderProgress([]), 60)
    const r = { renderId: 'r', bucketName: 'b', launchedAt: '', progress: 0.5 }
    assert.equal(renderProgress([r, { ...r, done: true }]), 62 + Math.round(37 * 0.75))
    assert.ok(renderProgress([{ ...r, done: true }]) <= 99)
  })
})

describe('composition Remotion', () => {
  it('transmet scènes, voix et sous-titres calés sur la vidéo', () => {
    const props = buildRenderProps({ script, format: '9:16', audio, audioUrls: { s1: 'https://x/s1', s2: 'https://x/s2' }, sourceTitle: 'Chimie Tle', showSubtitles: true })
    assert.equal(props.format, '9:16')
    assert.equal(props.subtitle, 'Chimie Tle')
    assert.equal(props.scenes[1]!.audioSeconds, 4)
    assert.equal(props.scenes[0]!.audioUrl, 'https://x/s1')
    assert.ok(props.cues.length >= 2)
    // Le premier sous-titre commence après le carton de titre.
    assert.ok(props.cues[0]!.start >= 2.5)
    const s2Start = props.cues.find((c) => c.text.startsWith('La'))!.start
    assert.ok(s2Start > props.cues[0]!.start + 3)
  })
  it('n’envoie pas de sous-titres quand l’élève n’en veut pas', () => {
    const props = buildRenderProps({ script, format: '16:9', audio, audioUrls: {}, sourceTitle: script.title, showSubtitles: false })
    assert.deepEqual(props.cues, [])
    assert.equal(props.subtitle, 'Cognix')
    assert.equal(props.scenes[0]!.audioUrl, null)
  })
  it('les sous-titres du fichier VTT et ceux de la vidéo sont les mêmes', () => {
    const props = buildRenderProps({ script, format: '16:9', audio, audioUrls: {}, sourceTitle: 'x', showSubtitles: true })
    assert.deepEqual(videoCues(script, audio), props.cues)
  })
})

describe('fichiers', () => {
  it('résumé : synthèse, quiz corrigé et mention IA', () => {
    const s = summaryText(script)
    assert.ok(s.includes(script.summary))
    assert.ok(s.includes('Réponse : A'))
    assert.ok(s.includes('généré par IA'))
  })
  it('noms de téléchargement sans accents ni espaces', () => {
    assert.equal(downloadName('video', '9:16', 'La cinétique chimique'), 'La-cinetique-chimique-9x16.mp4')
    assert.equal(downloadName('podcast', null, '  !!'), 'cognix-podcast.mp3')
  })
  it('clé S3 des vidéos rendues', () => {
    const k = s3StorageKey('remotionlambda-eu', 'renders/abc/out.mp4')
    assert.deepEqual(parseS3StorageKey(k), { bucket: 'remotionlambda-eu', key: 'renders/abc/out.mp4' })
    assert.equal(parseS3StorageKey('u/j/0/podcast.mp3'), null)
  })
})
