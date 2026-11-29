/**
 * Tests du contrat de rendu du Studio : minutage des scènes, mots horodatés,
 * sous-titres VTT/SRT, durée et assemblage des MP3.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  sceneTimeline, wordsFromAlignment, buildCues, toVtt, toSrt, cueAt,
  id3v2Size, mp3DurationSeconds, concatMp3, INTRO_SECONDS, OUTRO_SECONDS, SCENE_TAIL_SECONDS, MEDIA_RENDER_FPS,
} from '../src/media-render.ts'

function alignment(text: string, perChar = 0.05) {
  const characters = [...text]
  return {
    characters,
    character_start_times_seconds: characters.map((_, i) => i * perChar),
    character_end_times_seconds: characters.map((_, i) => (i + 1) * perChar),
  }
}

describe('sceneTimeline', () => {
  it('enchaîne les scènes après le titre, en images entières', () => {
    const { entries, totalFrames } = sceneTimeline([{ id: 'a', audioSeconds: 4 }, { id: 'b', audioSeconds: 2.01 }])
    const fps = MEDIA_RENDER_FPS
    assert.equal(entries[0]!.from, Math.round(INTRO_SECONDS * fps))
    assert.equal(entries[0]!.durationInFrames, Math.ceil((4 + SCENE_TAIL_SECONDS) * fps))
    assert.equal(entries[1]!.from, entries[0]!.from + entries[0]!.durationInFrames)
    assert.ok(Number.isInteger(entries[1]!.durationInFrames))
    assert.equal(totalFrames, entries[1]!.from + entries[1]!.durationInFrames + Math.round(OUTRO_SECONDS * fps))
  })
  it('donne au moins 2 s à une scène sans voix', () => {
    const { entries } = sceneTimeline([{ id: 'a', audioSeconds: 0 }])
    assert.equal(entries[0]!.durationInFrames, Math.ceil((2 + SCENE_TAIL_SECONDS) * MEDIA_RENDER_FPS))
  })
})

describe('wordsFromAlignment', () => {
  it('regroupe les caractères en mots horodatés', () => {
    const words = wordsFromAlignment(alignment('La vitesse  augmente.'))
    assert.deepEqual(words.map((w) => w.text), ['La', 'vitesse', 'augmente.'])
    assert.equal(words[0]!.start, 0)
    assert.equal(words[0]!.end, 0.1)
    assert.ok(Math.abs(words[1]!.start - 0.15) < 1e-9)
  })
  it('accepte une absence d’horodatage', () => {
    assert.deepEqual(wordsFromAlignment(null), [])
  })
})

describe('buildCues', () => {
  const words = wordsFromAlignment(alignment('Une réaction chimique transforme des réactifs en produits. La vitesse mesure cette transformation au cours du temps.'))
  const cues = buildCues([{ offsetSeconds: 10, words }])

  it('coupe en sous-titres courts, décalés au début de la scène', () => {
    assert.ok(cues.length >= 2)
    for (const c of cues) assert.ok(c.text.length <= 42, c.text)
    assert.ok(cues[0]!.start >= 10)
    assert.equal(cues.map((c) => c.text).join(' ').split(' ').length, words.length)
  })
  it('coupe après un point', () => {
    assert.ok(cues.some((c) => c.text.endsWith('produits.')))
  })
  it('ne fait jamais se chevaucher deux sous-titres', () => {
    for (let i = 0; i < cues.length - 1; i++) assert.ok(cues[i]!.end <= cues[i + 1]!.start)
  })
  it('retrouve le sous-titre affiché à un instant donné', () => {
    assert.equal(cueAt(cues, cues[1]!.start + 0.01)?.text, cues[1]!.text)
    assert.equal(cueAt(cues, 0), null)
  })
})

describe('toVtt / toSrt', () => {
  const cues = [{ start: 1.5, end: 3.25, text: 'Bonjour' }, { start: 3661.001, end: 3662, text: 'Fin' }]
  it('écrit un WebVTT valide', () => {
    const vtt = toVtt(cues)
    assert.ok(vtt.startsWith('WEBVTT\n\n1\n00:00:01.500 --> 00:00:03.250\nBonjour'))
    assert.ok(vtt.includes('01:01:01.001 --> 01:01:02.000'))
  })
  it('écrit un SRT avec des virgules', () => {
    assert.ok(toSrt(cues).startsWith('1\n00:00:01,500 --> 00:00:03,250\nBonjour\n\n2\n'))
  })
})

describe('MP3', () => {
  const id3 = new Uint8Array([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 5, 1, 2, 3, 4, 5])
  const frames = (n: number, v: number) => new Uint8Array(n).fill(v)

  it('mesure l’en-tête ID3v2', () => {
    assert.equal(id3v2Size(id3), 15)
    assert.equal(id3v2Size(frames(20, 0xff)), 0)
  })
  it('calcule la durée d’un MP3 à 128 kb/s', () => {
    assert.equal(mp3DurationSeconds(frames(16_000, 0xff)), 1)
  })
  it('met les morceaux bout à bout sans les en-têtes suivants', () => {
    const a = new Uint8Array([...id3, ...frames(3, 0xaa)])
    const b = new Uint8Array([...id3, ...frames(2, 0xbb)])
    const out = concatMp3([a, b])
    assert.equal(out.length, a.length + 2)
    assert.deepEqual([...out.subarray(a.length)], [0xbb, 0xbb])
  })
})
