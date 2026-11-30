/**
 * Tests des podcasts à deux voix : consigne, validation du script, longueur,
 * relance du LLM, découpage de la discussion, WAV / PCM / MP3, requête TTS.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import type { PodcastScript } from '@alpha-kelassi/types'
import { buildPodcastPrompt, segmentRange } from '../src/lib/media/script-prompt.ts'
import { checkPodcastDuration, parsePodcastJson } from '../src/lib/media/script-schema.ts'
import { generatePodcastScript } from '../src/lib/media/llm.ts'
import {
  buildDialogueTtsBody, chunkDialogue, decodeTtsAudio, encodeMp3, encodeWav, joinPcm, parseDuoVoices, pcmSeconds,
} from '../src/lib/media/dialogue-audio.ts'
import { ttsErrorFromResponse } from '../src/lib/media/gemini-tts.ts'

const hosts = { A: 'Sam', B: 'Léa' }
const fixed = { language: 'fr', targetDurationSeconds: 300, hosts }

/** Discussion de `words` mots environ, en répliques alternées. */
function dialogue(words: number, perTurn = 30) {
  const turns = []
  for (let n = 0, i = 0; n < words; n += perTurn, i++) {
    turns.push({ speaker: i % 2 ? 'B' : 'A', text: Array.from({ length: perTurn }, (_, k) => `mot${k}`).join(' ') + '.' })
  }
  return { title: 'Épisode', summary: 'Résumé du cours.', segments: [{ title: 'Accroche', turns: turns.slice(0, 2) }, { title: 'Cœur', turns: turns.slice(2) }] }
}

describe('consigne du podcast', () => {
  const prompt = buildPodcastPrompt({ sourceTitle: 'Cinétique', sourceText: 'Le cours…', durationMinutes: 20, language: 'fr', hosts })
  it('nomme les animateurs, leurs rôles et la longueur visée', () => {
    assert.ok(prompt.includes('A = Sam'))
    assert.ok(prompt.includes('B = Léa'))
    assert.ok(prompt.includes(`environ ${20 * 60 * 3} mots`))
    const [min, max] = segmentRange(20)
    assert.ok(prompt.includes(`Entre ${min} et ${max} parties`))
  })
  it('explique le cours sans exercices ni consignes à l’auditeur', () => {
    assert.match(prompt, /pas d'exercices à faire/)
    assert.match(prompt, /LU PAR UNE VOIX DE SYNTHÈSE/)
    assert.match(prompt, /<<<COURS\nLe cours…\nCOURS>>>/)
  })
  it('transmet les problèmes de la réponse précédente', () => {
    const p = buildPodcastPrompt({ sourceTitle: 'C', sourceText: 'x', durationMinutes: 5, language: 'fr', hosts }, ['trop court'])
    assert.ok(p.includes('- trop court'))
  })
})

describe('validation du script de podcast', () => {
  it('accepte une discussion valide et y met prénoms, langue et durée du serveur', () => {
    const r = parsePodcastJson('```json\n' + JSON.stringify(dialogue(900)) + '\n```', fixed)
    assert.equal(r.ok, true)
    if (r.ok) {
      assert.equal(r.script.kind, 'podcast')
      assert.deepEqual(r.script.hosts, hosts)
      assert.equal(r.script.targetDurationSeconds, 300)
    }
  })
  it('refuse LaTeX, didascalies, locuteur inconnu ou un seul animateur', () => {
    const bad = (text: string, speaker = 'A') => parsePodcastJson(JSON.stringify({ title: 't', summary: 's', segments: [{ title: 'a', turns: [{ speaker: 'A', text: 'Salut.' }, { speaker, text }] }, { title: 'b', turns: [{ speaker: 'B', text: 'Oui.' }] }] }), fixed)
    assert.equal(bad('La formule $x^2$.').ok, false)
    assert.equal(bad('Ha ! [rires] Exactement.').ok, false)
    assert.equal(bad('Bonjour.', 'C').ok, false)
    assert.equal(bad('Tout va bien.').ok, true)
    const solo = parsePodcastJson(JSON.stringify({ title: 't', summary: 's', segments: [{ title: 'a', turns: [{ speaker: 'A', text: 'Seul.' }] }, { title: 'b', turns: [{ speaker: 'A', text: 'Toujours seul.' }] }] }), fixed)
    assert.equal(solo.ok, false)
  })
  it('contrôle la longueur (≈ 180 mots par minute)', () => {
    const ok = parsePodcastJson(JSON.stringify(dialogue(900)), fixed)
    const short = parsePodcastJson(JSON.stringify(dialogue(300)), fixed)
    assert.ok(ok.ok && short.ok)
    if (ok.ok) assert.equal(checkPodcastDuration(ok.script).ok, true)
    if (short.ok) assert.match(checkPodcastDuration(short.script).issue ?? '', /trop courte/)
  })
})

describe('écriture du podcast par le LLM', () => {
  it('relance avec la liste des problèmes, puis accepte', async () => {
    const prompts: string[] = []
    const answers = ['pas du json', JSON.stringify(dialogue(300)), JSON.stringify(dialogue(900))]
    const script = await generatePodcastScript({ sourceTitle: 'C', sourceText: 'cours', durationMinutes: 5, language: 'fr', hosts }, async (p) => { prompts.push(p); return answers[prompts.length - 1]! })
    assert.equal(prompts.length, 3)
    assert.ok(prompts[1]!.includes('JSON valide'))
    assert.ok(prompts[2]!.includes('trop courte'))
    assert.equal(script.kind, 'podcast')
  })
  it('garde la meilleure version valide si la longueur reste hors cible', async () => {
    const script = await generatePodcastScript({ sourceTitle: 'C', sourceText: 'cours', durationMinutes: 5, language: 'fr', hosts }, async () => JSON.stringify(dialogue(400)), 2)
    assert.equal(script.segments.length, 2)
  })
})

describe('audio de la discussion', () => {
  const script = parsePodcastJson(JSON.stringify(dialogue(1500, 50)), fixed)
  it('découpe en morceaux équilibrés sans couper une réplique', () => {
    assert.ok(script.ok)
    if (!script.ok) return
    const chunks = chunkDialogue(script.script as PodcastScript, 2200)
    const sizes = chunks.map((c) => c.reduce((n, l) => n + l.text.length, 0))
    assert.ok(chunks.length >= 2)
    assert.ok(sizes.every((n) => n <= 2200))
    assert.ok(Math.min(...sizes) > Math.max(...sizes) * 0.5, `morceaux déséquilibrés : ${sizes}`)
    assert.equal(chunks.flat().length, script.script.segments.flatMap((s) => s.turns).length)
  })
  it('requête TTS : une partie par réplique avec son locuteur, deux voix', () => {
    const body = buildDialogueTtsBody([{ speaker: 'A', text: 'Salut' }, { speaker: 'B', text: 'Coucou' }], { A: 'Puck', B: 'Kore' }) as any
    assert.deepEqual(body.contents[0].parts[1], { text: 'Coucou', speechMetadata: { speaker: 'B' } })
    assert.equal(body.generationConfig.speechConfig.multiSpeakerVoiceConfig.speakerVoiceConfigs[1].voiceConfig.prebuiltVoiceConfig.voiceName, 'Kore')
    assert.deepEqual(parseDuoVoices('Puck|Kore'), { A: 'Puck', B: 'Kore' })
    assert.equal(parseDuoVoices('Puck'), null)
  })
  it('WAV ↔ PCM, assemblage avec silence, MP3', async () => {
    const tone = new Int16Array(24000).map((_, i) => Math.round(8000 * Math.sin(i / 8)))
    const wav = encodeWav({ samples: tone, sampleRate: 24000 })
    const back = decodeTtsAudio(wav, 'audio/wav')
    assert.equal(back.sampleRate, 24000)
    assert.deepEqual([...back.samples.subarray(0, 50)], [...tone.subarray(0, 50)])
    const raw = decodeTtsAudio(new Uint8Array(tone.buffer.slice(0)), 'audio/L16;codec=pcm;rate=24000')
    assert.equal(raw.samples.length, 24000)
    const joined = joinPcm([back, back], 0.25)
    assert.equal(pcmSeconds(joined), 2.25)
    const mp3 = await encodeMp3(joined)
    assert.ok(mp3.length > 10_000)
    assert.ok(mp3[0] === 0xff || String.fromCharCode(mp3[0]!, mp3[1]!, mp3[2]!) === 'ID3')
  })
  it('erreurs Gemini : clé refusée = pas configuré, le reste = réessayable', () => {
    assert.equal(ttsErrorFromResponse(403, 'denied').code, 'SPEECH_NOT_CONFIGURED')
    const e = ttsErrorFromResponse(503, 'overloaded')
    assert.equal(e.code, 'SPEECH_FAILED')
    assert.equal(e.retryable, true)
  })
})

describe('podcast long (plan + parties en parallèle)', () => {
  it('regroupe les parties du plan par trois', async () => {
    const { groupSegments } = await import('../src/lib/media/llm.ts')
    assert.deepEqual(groupSegments(7), [[0, 1, 2], [3, 4, 5], [6]])
  })
  it('refuse un nombre de parties différent du groupe demandé', async () => {
    const { parsePodcastPart } = await import('../src/lib/media/script-schema.ts')
    const two = JSON.stringify({ segments: [{ title: 'a', turns: [{ speaker: 'A', text: 'Oui.' }] }, { title: 'b', turns: [{ speaker: 'B', text: 'Non.' }] }] })
    assert.equal(parsePodcastPart(two, 2).ok, true)
    assert.equal(parsePodcastPart(two, 3).ok, false)
  })
  it('écrit le plan, puis chaque groupe avec le plan complet, et assemble dans l’ordre', async () => {
    const { generateLongPodcastScript } = await import('../src/lib/media/llm.ts')
    const outline = { title: 'Épisode', summary: 'Résumé.', segments: Array.from({ length: 5 }, (_, i) => ({ title: `Partie ${i + 1}`, points: ['point'] })) }
    const prompts: string[] = []
    const script = await generateLongPodcastScript({ sourceTitle: 'C', sourceText: 'cours', durationMinutes: 20, language: 'fr', hosts }, async (p) => {
      prompts.push(p)
      if (p.includes('écris seulement le plan')) return JSON.stringify(outline)
      const wanted = [...p.matchAll(/^(\d+)\. Partie \d+  ← À ÉCRIRE/gm)].map((m) => Number(m[1]))
      return JSON.stringify({ segments: wanted.map((n) => ({ title: `Partie ${n}`, turns: [{ speaker: 'A', text: `Question ${n}.` }, { speaker: 'B', text: `Réponse ${n}.` }] })) })
    })
    assert.equal(prompts.length, 3)               // plan + 2 groupes (3 + 2 parties)
    assert.ok(prompts[1]!.includes("C'est le début de l'épisode"))
    assert.ok(prompts[2]!.includes("C'est la fin de l'épisode"))
    assert.deepEqual(script.segments.map((s) => s.title), ['Partie 1', 'Partie 2', 'Partie 3', 'Partie 4', 'Partie 5'])
    assert.equal(script.kind, 'podcast')
    assert.deepEqual(script.hosts, hosts)
  })
})

describe('limites de Google (429)', () => {
  const ok = () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/L16;rate=24000', data: Buffer.alloc(48000, 1).toString('base64') } }] } }] }), { status: 200 })
  const perMinute = () => new Response(JSON.stringify({ error: { code: 429, details: [{ violations: [{ quotaId: 'GenerateRequestsPerMinutePerProjectPerModel-FreeTier' }] }, { retryDelay: '7s' }] } }), { status: 429 })
  const perDay = () => new Response(JSON.stringify({ error: { code: 429, details: [{ violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] }, { retryDelay: '37506s' }] } }), { status: 429 })

  it('lit le délai et le type de limite', async () => {
    const { parseRateLimit } = await import('../src/lib/media/gemini-tts.ts')
    assert.deepEqual(parseRateLimit(await perMinute().text()), { daily: false, retryAfterSeconds: 7 })
    assert.equal(parseRateLimit(await perDay().text()).daily, true)
  })
  it('limite par minute : attend le délai indiqué puis réessaie', async () => {
    const { synthesizeDialogue } = await import('../src/lib/media/gemini-tts.ts')
    process.env['GEMINI_API_KEY'] = 'test'
    const answers = [perMinute(), ok()]
    const waits: number[] = []
    const pcm = await synthesizeDialogue([{ speaker: 'A', text: 'Oui' }], { A: 'Puck', B: 'Kore' }, (async () => answers.shift()!) as unknown as typeof fetch, async (ms) => { waits.push(ms) })
    assert.deepEqual(waits, [8000])
    assert.equal(pcm.sampleRate, 24000)
    delete process.env['GEMINI_API_KEY']
  })
  it('limite par jour : échec net, sans attendre', async () => {
    const { synthesizeDialogue } = await import('../src/lib/media/gemini-tts.ts')
    process.env['GEMINI_API_KEY'] = 'test'
    const waits: number[] = []
    await assert.rejects(
      synthesizeDialogue([{ speaker: 'A', text: 'Oui' }], { A: 'Puck', B: 'Kore' }, (async () => perDay()) as unknown as typeof fetch, async (ms) => { waits.push(ms) }),
      /SPEECH_QUOTA_DAY/,
    )
    assert.deepEqual(waits, [])
    delete process.env['GEMINI_API_KEY']
  })
})
