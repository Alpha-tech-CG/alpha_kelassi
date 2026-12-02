/**
 * Test du Studio de bout en bout SUR CE PC, sans AWS : le script d'une
 * génération déjà en base → narration ElevenLabs (with-timestamps, comme en
 * prod) → podcast MP3 + sous-titres VTT → vidéos rendues en local par
 * Remotion (apps/video) dans les styles et formats demandés.
 *
 *   node scripts/media/local-studio-test.mjs [--job <uuid>] [--voice ines|hugo|antoine|lea|marc|<id ElevenLabs>]
 *        [--styles tableau_blanc,minimal_moderne,cartoon_educatif] [--formats 9:16] [--no-render] [--reuse-audio]
 *
 * Sans --job : la génération la plus récente qui a un script.
 * Lit NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY et ELEVENLABS_API_KEY
 * dans apps/web/.env.local. Sortie : apps/video/out/studio-test/. Rien n'est
 * écrit en base ni dans le stockage. Coût ElevenLabs : la narration une fois
 * (≈ 1 000 caractères par minute), quel que soit le nombre de styles.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'fs'
import { createServer } from 'http'
import { spawn } from 'child_process'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import {
  wordsFromAlignment, mp3DurationSeconds, concatMp3, sceneTimeline, buildCues, toVtt, NARRATION_OUTPUT_FORMAT,
} from '../../packages/types/src/media-render.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const env = Object.fromEntries(
  readFileSync(join(root, 'apps', 'web', '.env.local'), 'utf-8').split(/\r?\n/)
    .filter((l) => l && !l.startsWith('#') && l.includes('='))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')] }),
)
const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i > -1 ? process.argv[i + 1] : fallback }
const styles = arg('styles', 'tableau_blanc,minimal_moderne,cartoon_educatif').split(',')
const formats = arg('formats', '9:16').split(',')
const VOICES = { ines: 'XrExE9yKIg1WjnnlVkGX', hugo: 'TX3LPaxmHKxFdv7VOQHJ', antoine: 'JBFqnCBsd6RMkjVDRZzb', lea: 'cgSgspJ2msm6clMCkdW9', marc: 'onwK4e9ZLuTAKqWW03F9' }
const voiceName = arg('voice', 'ines')
const voice = VOICES[voiceName] ?? voiceName
const model = env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2'

const rest = (path) => fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/${path}`, {
  headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` },
}).then((r) => r.json())

const jobId = arg('job')
const [job] = await rest(jobId
  ? `media_generation_jobs?select=id,source_title,script,include_subtitles&id=eq.${jobId}`
  : 'media_generation_jobs?select=id,source_title,script,include_subtitles&script=not.is.null&order=created_at.desc&limit=1')
if (!job?.script) { console.error('Aucune génération avec un script.'); process.exit(1) }
const script = job.script
console.log(`Génération ${job.id} — « ${script.title} », ${script.scenes.length} scènes`)

const out = join(root, 'apps', 'video', 'out', 'studio-test', voiceName)
mkdirSync(join(out, 'audio'), { recursive: true })

// 1. Narration, scène par scène (même requête que lib/media/speech.ts).
const audio = {}
let chars = 0
const metaFile = join(out, 'audio', 'meta.json')
const reuse = process.argv.includes('--reuse-audio')
// La narration enregistrée n'est réutilisée que pour la même génération.
const savedMeta = reuse ? (() => { try { return JSON.parse(readFileSync(metaFile, 'utf-8')) } catch { return {} } })() : {}
const saved = savedMeta.jobId === job.id ? savedMeta.scenes ?? {} : (savedMeta.jobId ? {} : savedMeta)
for (const [i, s] of script.scenes.entries()) {
  if (saved[s.id]) {
    audio[s.id] = { bytes: new Uint8Array(readFileSync(join(out, 'audio', `${s.id}.mp3`))), words: saved[s.id].words, seconds: saved[s.id].seconds }
    console.log(`  voix ${s.id} : réutilisée (${saved[s.id].seconds.toFixed(1)} s)`)
    continue
  }
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}/with-timestamps?output_format=${NARRATION_OUTPUT_FORMAT}`, {
    method: 'POST',
    headers: { 'xi-api-key': env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: s.narration, model_id: model,
      ...(script.scenes[i - 1] ? { previous_text: script.scenes[i - 1].narration } : {}),
      ...(script.scenes[i + 1] ? { next_text: script.scenes[i + 1].narration } : {}),
      voice_settings: { stability: 0.38, similarity_boost: 0.8, style: 0.35, use_speaker_boost: true, speed: 1.0 }, // = VOICE_SETTINGS (lib/media/speech.ts)
    }),
  })
  if (!res.ok) { console.error(`ElevenLabs ${res.status} :`, (await res.text()).slice(0, 300)); process.exit(1) }
  const json = await res.json()
  const bytes = new Uint8Array(Buffer.from(json.audio_base64, 'base64'))
  const words = wordsFromAlignment(json.alignment ?? json.normalized_alignment)
  const seconds = Math.max(mp3DurationSeconds(bytes), words.at(-1)?.end ?? 0)
  writeFileSync(join(out, 'audio', `${s.id}.mp3`), bytes)
  audio[s.id] = { bytes, words, seconds }
  chars += s.narration.length
  console.log(`  voix ${s.id} : ${seconds.toFixed(1)} s, ${words.length} mots`)
}
writeFileSync(metaFile, JSON.stringify({ jobId: job.id, scenes: Object.fromEntries(Object.entries(audio).map(([k, v]) => [k, { words: v.words, seconds: v.seconds }])) }))
console.log(`Narration : ${chars} caractères ElevenLabs`)

// 2. Podcast + sous-titres (mêmes fonctions qu'en prod).
writeFileSync(join(out, 'podcast.mp3'), concatMp3(script.scenes.map((s) => audio[s.id].bytes)))
const { entries } = sceneTimeline(script.scenes.map((s) => ({ id: s.id, audioSeconds: audio[s.id].seconds })))
const cues = buildCues(script.scenes.map((s, i) => ({ offsetSeconds: entries[i].startSeconds, words: audio[s.id].words })))
writeFileSync(join(out, 'sous-titres.vtt'), toVtt(cues))

if (process.argv.includes('--no-render')) {
  console.log(`\nPodcast et sous-titres dans ${out} (rendus vidéo sautés).`)
  process.exit(0)
}

// 3. Petit serveur local (CORS + requêtes Range, comme Supabase Storage) pour
//    que le rendu lise les narrations : @remotion/media lit l'audio par morceaux.
const server = createServer((req, res) => {
  const cors = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Range',
    'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges',
  }
  if (process.env.DEBUG_SERVER) console.error(`[serveur] ${req.method} ${req.url} range=${req.headers.range ?? '-'} origin=${req.headers.origin ?? '-'}`)
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return }
  let body
  try {
    body = readFileSync(join(out, 'audio', decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '').replace(/\.\./g, '')))
  } catch { res.writeHead(404, cors); res.end(); return }
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '')
  if (range) {
    const start = range[1] ? Number(range[1]) : Math.max(0, body.length - Number(range[2]))
    const end = range[1] && range[2] ? Math.min(Number(range[2]), body.length - 1) : body.length - 1
    res.writeHead(206, { ...cors, 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${start}-${end}/${body.length}`, 'Content-Length': end - start + 1 })
    res.end(req.method === 'HEAD' ? undefined : body.subarray(start, end + 1))
    return
  }
  res.writeHead(200, { ...cors, 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Content-Length': body.length })
  res.end(req.method === 'HEAD' ? undefined : body)
}).listen(0, '127.0.0.1')
await new Promise((r) => server.once('listening', r))
const base = `http://127.0.0.1:${server.address().port}`

// 4. Rendus Remotion locaux.
for (const style of styles) {
  for (const format of formats) {
    const props = {
      title: script.title, subtitle: job.source_title === script.title ? 'Cognix' : job.source_title,
      style, format, language: script.language, disclaimer: script.disclaimer ?? null,
      scenes: script.scenes.map((s) => ({
        id: s.id, title: s.title, visualType: s.visualType, visualData: s.visualData, animation: s.animation,
        audioUrl: `${base}/${s.id}.mp3`, audioSeconds: audio[s.id].seconds, words: audio[s.id].words,
      })),
      cues: job.include_subtitles === false ? [] : cues, showSubtitles: job.include_subtitles !== false,
    }
    const propsFile = join(out, `props-${style}-${format.replace(':', 'x')}.json`)
    writeFileSync(propsFile, JSON.stringify(props))
    const file = join(out, `${script.title.normalize('NFD').replace(/\p{Mn}/gu, '').replace(/[^A-Za-z0-9]+/g, '-')}-${voiceName}-${style}-${format.replace(':', 'x')}.mp4`)
    console.log(`Rendu ${style} ${format}…`)
    // Lancement asynchrone : le serveur ci-dessus doit continuer à répondre pendant le rendu.
    const status = await new Promise((resolve) => {
      const child = spawn('npx', ['remotion', 'render', 'src/index.ts', 'CourseExplainer', `"${file}"`, `--props="${propsFile}"`, '--concurrency=1', '--log=error'], {
        cwd: join(root, 'apps', 'video'), stdio: 'inherit', shell: true,
      })
      child.on('close', resolve)
    })
    if (status !== 0) console.error(`  échec du rendu ${style} ${format}`)
    else console.log(`  → ${file}`)
  }
}
server.close()
console.log(`\nFichiers dans ${out}`)
