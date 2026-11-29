import type { PodcastScript, PodcastSpeaker } from '@alpha-kelassi/types'

/**
 * Audio des podcasts à deux voix (module pur, testé par node --test) :
 * découpage de la discussion en morceaux synthétisés séparément, lecture des
 * WAV renvoyés par Gemini, assemblage du PCM, encodage MP3.
 */

export interface DialogueLine {
  speaker: PodcastSpeaker
  text: string
}

/**
 * Taille d'un morceau envoyé à la synthèse vocale (en caractères). Environ
 * 3,5 minutes de parole (≈ 6 requêtes pour 20 min) : assez long pour une intonation suivie, assez court
 * pour qu'une requête aboutisse vite et qu'un échec coûte peu à refaire.
 */
export const DIALOGUE_CHUNK_CHARS = 4000

/**
 * Découpe la discussion en morceaux de taille voisine (≤ maxChars), sans
 * jamais couper une réplique : pas de petit morceau isolé à la fin.
 */
export function chunkDialogue(script: Pick<PodcastScript, 'segments'>, maxChars = DIALOGUE_CHUNK_CHARS): DialogueLine[][] {
  const lines: DialogueLine[] = script.segments.flatMap((seg) => seg.turns)
    .map((t) => ({ speaker: t.speaker, text: t.text.trim() }))
    .filter((l) => l.text)
  let remaining = lines.reduce((n, l) => n + l.text.length, 0)
  if (!remaining) return []
  // Nombre de morceaux visé ; la taille cible est recalculée à chaque morceau
  // d'après ce qui reste, pour que le dernier ne soit pas un petit reliquat.
  let left = Math.ceil(remaining / (maxChars * 0.92))
  const chunks: DialogueLine[][] = []
  let current: DialogueLine[] = []
  let size = 0
  let target = remaining / left
  for (const line of lines) {
    const next = size + line.text.length
    // On ferme quand la limite serait dépassée, ou quand la cible est atteinte
    // et que la réplique suivante en éloignerait davantage.
    if (current.length && left > 1 && (next > maxChars || (next - target > target - size))) {
      chunks.push(current)
      remaining -= size
      left -= 1
      target = remaining / left
      current = []
      size = 0
    }
    current.push(line)
    size += line.text.length
  }
  if (current.length) chunks.push(current)
  // Sécurité : un dernier morceau trop long (répliques très inégales) est recoupé à la limite.
  const last = chunks[chunks.length - 1]!
  if (last.reduce((n, l) => n + l.text.length, 0) > maxChars) {
    chunks.pop()
    let part: DialogueLine[] = []
    let n = 0
    for (const line of last) {
      if (part.length && n + line.text.length > maxChars) { chunks.push(part); part = []; n = 0 }
      part.push(line)
      n += line.text.length
    }
    if (part.length) chunks.push(part)
  }
  return chunks
}

/** Corps de la requête Gemini TTS multi-voix (une partie par réplique, avec son locuteur). */
export function buildDialogueTtsBody(lines: DialogueLine[], voices: { A: string; B: string }): Record<string, unknown> {
  return {
    contents: [{ role: 'user', parts: lines.map((l) => ({ text: l.text, speechMetadata: { speaker: l.speaker } })) }],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        multiSpeakerVoiceConfig: {
          speakerVoiceConfigs: [
            { speaker: 'A', voiceConfig: { prebuiltVoiceConfig: { voiceName: voices.A } } },
            { speaker: 'B', voiceConfig: { prebuiltVoiceConfig: { voiceName: voices.B } } },
          ],
        },
      },
    },
  }
}

/** « Puck|Kore » → { A: 'Puck', B: 'Kore' } (media_voices.provider_voice_id d'un duo). */
export function parseDuoVoices(providerVoiceId: string): { A: string; B: string } | null {
  const [A, B] = providerVoiceId.split('|').map((v) => v.trim())
  return A && B ? { A, B } : null
}

export interface Pcm {
  samples: Int16Array
  sampleRate: number
}

/**
 * Lit l'audio renvoyé par Gemini : un WAV (RIFF, PCM 16 bits mono) ou du PCM
 * brut (audio/L16;rate=24000).
 */
export function decodeTtsAudio(bytes: Uint8Array, mimeType = ''): Pcm {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const isRiff = bytes.length > 12 && String.fromCharCode(...bytes.subarray(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.subarray(8, 12)) === 'WAVE'
  if (!isRiff) {
    const rate = Number(/rate=(\d+)/.exec(mimeType)?.[1] ?? 24000)
    return { samples: new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + (bytes.length & ~1))), sampleRate: rate }
  }
  let offset = 12
  let sampleRate = 24000
  let channels = 1
  let bits = 16
  while (offset + 8 <= bytes.length) {
    const id = String.fromCharCode(...bytes.subarray(offset, offset + 4))
    const size = view.getUint32(offset + 4, true)
    const body = offset + 8
    if (id === 'fmt ') {
      channels = view.getUint16(body + 2, true)
      sampleRate = view.getUint32(body + 4, true)
      bits = view.getUint16(body + 14, true)
    } else if (id === 'data') {
      if (bits !== 16) throw new Error(`WAV ${bits} bits non géré`)
      const end = Math.min(bytes.length, body + size)
      const all = new Int16Array(bytes.buffer.slice(bytes.byteOffset + body, bytes.byteOffset + end - ((end - body) & 1)))
      if (channels === 1) return { samples: all, sampleRate }
      // Stéréo → mono (moyenne des canaux).
      const mono = new Int16Array(Math.floor(all.length / channels))
      for (let i = 0; i < mono.length; i++) {
        let sum = 0
        for (let c = 0; c < channels; c++) sum += all[i * channels + c]!
        mono[i] = Math.round(sum / channels)
      }
      return { samples: mono, sampleRate }
    }
    offset = body + size + (size & 1)
  }
  throw new Error('WAV sans données audio')
}

/** Met les morceaux bout à bout, avec un court silence entre deux morceaux. */
export function joinPcm(parts: Pcm[], gapSeconds = 0.25): Pcm {
  if (!parts.length) return { samples: new Int16Array(0), sampleRate: 24000 }
  const rate = parts[0]!.sampleRate
  if (parts.some((p) => p.sampleRate !== rate)) throw new Error('fréquences d’échantillonnage différentes')
  const gap = Math.round(gapSeconds * rate)
  const total = parts.reduce((n, p) => n + p.samples.length, 0) + gap * (parts.length - 1)
  const out = new Int16Array(total)
  let at = 0
  parts.forEach((p, i) => {
    out.set(p.samples, at)
    at += p.samples.length + (i < parts.length - 1 ? gap : 0)
  })
  return { samples: out, sampleRate: rate }
}

export function pcmSeconds(pcm: Pcm): number {
  return pcm.samples.length / pcm.sampleRate
}

/** Encode en MP3 mono (64 kb/s suffisent pour la voix : ~0,5 Mo par minute). */
export async function encodeMp3(pcm: Pcm, kbps = 64): Promise<Uint8Array> {
  const { Mp3Encoder } = await import('@breezystack/lamejs')
  const encoder = new Mp3Encoder(1, pcm.sampleRate, kbps)
  const blocks: Uint8Array[] = []
  const FRAME = 1152
  for (let i = 0; i < pcm.samples.length; i += FRAME) {
    const out = encoder.encodeBuffer(pcm.samples.subarray(i, i + FRAME))
    if (out.length) blocks.push(new Uint8Array(out))
  }
  const end = encoder.flush()
  if (end.length) blocks.push(new Uint8Array(end))
  const mp3 = new Uint8Array(blocks.reduce((n, b) => n + b.length, 0))
  let at = 0
  for (const b of blocks) { mp3.set(b, at); at += b.length }
  return mp3
}

/** WAV 16 bits mono (pour garder un morceau en stockage entre deux passages). */
export function encodeWav(pcm: Pcm): Uint8Array {
  const data = pcm.samples.length * 2
  const out = new Uint8Array(44 + data)
  const v = new DataView(out.buffer)
  const ascii = (o: number, s: string) => { for (let i = 0; i < s.length; i++) out[o + i] = s.charCodeAt(i) }
  ascii(0, 'RIFF'); v.setUint32(4, 36 + data, true); ascii(8, 'WAVE')
  ascii(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, pcm.sampleRate, true); v.setUint32(28, pcm.sampleRate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true)
  ascii(36, 'data'); v.setUint32(40, data, true)
  new Int16Array(out.buffer, 44, pcm.samples.length).set(pcm.samples)
  return out
}
