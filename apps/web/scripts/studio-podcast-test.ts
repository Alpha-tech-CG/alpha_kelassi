/**
 * Test local d'un podcast à deux voix avec les VRAIS modules du serveur
 * (script Gemini → synthèse Gemini à deux voix par morceaux → MP3), sans base
 * ni stockage : le texte du cours est lu dans une génération existante.
 *
 *   node --import ./test/register.mjs scripts/studio-podcast-test.ts [--job <uuid>] [--minutes 5] [--duo duo-lea-sam]
 *
 * --script-only : s’arrête après le script (aucune requête de synthèse vocale).
 * Depuis apps/web. Lit apps/web/.env.local. Sortie : apps/video/out/studio-test/.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { DIALOGUE_WORDS_PER_SECOND, podcastTranscript, podcastWords } from '@alpha-kelassi/types'
import { generatePodcastScript } from '../src/lib/media/llm.ts'
import { chunkDialogue, encodeMp3, joinPcm, pcmSeconds, type Pcm } from '../src/lib/media/dialogue-audio.ts'
import { synthesizeDialogue } from '../src/lib/media/gemini-tts.ts'

for (const line of readFileSync('.env.local', 'utf-8').split(/\r?\n/)) {
  const i = line.indexOf('=')
  if (i > 0 && !line.startsWith('#')) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim()
}
const arg = (name: string, fallback: string) => { const i = process.argv.indexOf(`--${name}`); return i > -1 ? process.argv[i + 1]! : fallback }
const DUOS: Record<string, { voices: { A: string; B: string }; hosts: { A: string; B: string } }> = {
  'duo-lea-sam': { voices: { A: 'Puck', B: 'Kore' }, hosts: { A: 'Sam', B: 'Léa' } },
  'duo-awa-noe': { voices: { A: 'Charon', B: 'Aoede' }, hosts: { A: 'Noé', B: 'Awa' } },
}
const minutes = Number(arg('minutes', '5'))
const duoId = arg('duo', 'duo-lea-sam')
const duo = DUOS[duoId]!
const jobId = arg('job', 'c0ee779a-560b-4695-9138-fba83592ee40')

const url = process.env['NEXT_PUBLIC_SUPABASE_URL']!, key = process.env['SUPABASE_SERVICE_ROLE_KEY']!
const [job] = await fetch(`${url}/rest/v1/media_generation_jobs?select=source_title,source_text&id=eq.${jobId}`, {
  headers: { apikey: key, Authorization: `Bearer ${key}` },
}).then((r) => r.json()) as { source_title: string; source_text: string }[]
if (!job) throw new Error('génération introuvable')
console.log(`Cours « ${job.source_title} » (${job.source_text.length} caractères) → podcast ${minutes} min, ${duoId}`)

let t = Date.now()
const script = await generatePodcastScript({ sourceTitle: job.source_title, sourceText: job.source_text, durationMinutes: minutes, language: 'fr', hosts: duo.hosts })
const words = podcastWords(script)
console.log(`Script : « ${script.title} », ${script.segments.length} parties, ${words} mots (~${(words / DIALOGUE_WORDS_PER_SECOND / 60).toFixed(1)} min), en ${((Date.now() - t) / 1000).toFixed(0)} s`)

const out = '../video/out/studio-test/gemini'
mkdirSync(out, { recursive: true })
const base = `${out}/podcast-${duoId}-${minutes}min`
writeFileSync(`${base}.txt`, podcastTranscript(script))
if (process.argv.includes('--script-only')) { console.log(`→ ${base}.txt (script seul)`); process.exit(0) }

const chunks = chunkDialogue(script)
const parts: Pcm[] = []
let tokens = 0
for (const [i, lines] of chunks.entries()) {
  t = Date.now()
  const pcm = await synthesizeDialogue(lines, duo.voices)
  parts.push(pcm)
  tokens += pcm.audioTokens ?? 0
  console.log(`  morceau ${i + 1}/${chunks.length} : ${lines.length} répliques, ${pcmSeconds(pcm).toFixed(1)} s d'audio en ${((Date.now() - t) / 1000).toFixed(0)} s`)
}
t = Date.now()
const all = joinPcm(parts)
const mp3 = await encodeMp3(all)
writeFileSync(`${base}.mp3`, mp3)
console.log(`Podcast : ${(pcmSeconds(all) / 60).toFixed(1)} min, ${(mp3.length / 1e6).toFixed(1)} Mo, MP3 encodé en ${((Date.now() - t) / 1000).toFixed(1)} s, ${tokens} jetons audio`)
console.log(`→ ${base}.mp3 (+ .txt)`)
