/**
 * Simulation sur le PC du parcours d'un élève dans le Studio, avec les VRAIS
 * modules du serveur, sans base modifiée ni stockage :
 *   matière → chapitre → partie (sélecteurs) → durée automatique → crédits →
 *   script du podcast (Gemini) → voix à deux animateurs (Gemini TTS) → MP3.
 *
 *   node --import ./test/register.mjs scripts/studio-simulation.ts [--chapter <uuid>] [--part <n° dans la liste>] [--duo duo-lea-sam] [--script-only]
 *
 * Depuis apps/web. Lit apps/web/.env.local. Sortie : apps/video/out/studio-test/simulation/.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { DIALOGUE_WORDS_PER_SECOND, autoDurationMinutes, mediaCreditCost, podcastTranscript, podcastWords } from '@alpha-kelassi/types'
import { extractChapterPart, listChapterParts, stripExerciseSections } from '../src/lib/media/chapter-parts.ts'
import { assembleChapterText } from '../src/lib/media/source-text.ts'
import { generatePodcastScript } from '../src/lib/media/llm.ts'
import { chunkDialogue, encodeMp3, joinPcm, pcmSeconds, type Pcm } from '../src/lib/media/dialogue-audio.ts'
import { synthesizeDialogue } from '../src/lib/media/gemini-tts.ts'

for (const line of readFileSync('.env.local', 'utf-8').split(/\r?\n/)) {
  const i = line.indexOf('=')
  if (i > 0 && !line.startsWith('#')) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim()
}
const arg = (name: string, fallback?: string) => { const i = process.argv.indexOf(`--${name}`); return i > -1 ? process.argv[i + 1] : fallback }
const DUOS: Record<string, { voices: { A: string; B: string }; hosts: { A: string; B: string } }> = {
  'duo-lea-sam': { voices: { A: 'Puck', B: 'Kore' }, hosts: { A: 'Sam', B: 'Léa' } },
  'duo-awa-noe': { voices: { A: 'Charon', B: 'Aoede' }, hosts: { A: 'Noé', B: 'Awa' } },
}
const url = process.env['NEXT_PUBLIC_SUPABASE_URL']!, key = process.env['SUPABASE_SERVICE_ROLE_KEY']!
const get = (q: string) => fetch(`${url}/rest/v1/${q}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } }).then((r) => r.json())
const step = (n: number, t: string) => console.log(`\n${n}. ${t}`)

// Chapitre : par défaut celui de la génération de test « Cinétique chimique ».
let chapterId = arg('chapter')
if (!chapterId) chapterId = (await get('media_generation_jobs?select=source_id&id=eq.c0ee779a-560b-4695-9138-fba83592ee40'))[0].source_id as string
const [chapter] = await get(`chapters?select=id,title,subject_id,subjects(name,level)&id=eq.${chapterId}`)

step(1, 'Sélecteur « Matière »')
console.log(`   → ${chapter.subjects?.name} (${chapter.subjects?.level})`)
step(2, 'Sélecteur « Chapitre »')
console.log(`   → ${chapter.title}`)

const lessons = await get(`lessons?select=id,title,content,order_index&chapter_id=eq.${chapterId}&type=in.(cours,resume,fiche)&order=order_index`)
const parts = listChapterParts(lessons)
step(3, 'Sélecteur « Partie (facultatif) » — ce que la liste propose :')
console.log('   0. Tout le chapitre')
parts.forEach((p, i) => console.log(`   ${i + 1}. ${'   '.repeat(p.level - 1)}${p.title} (${p.chars} car.)`))
const choice = Number(arg('part', String(parts.findIndex((p) => p.chars > 1200 && p.chars < 2500) + 1)))
const part = choice > 0 ? parts[choice - 1] : undefined
console.log(`   → choix de l'élève : ${part ? `${choice}. ${part.title}` : 'Tout le chapitre'}`)

const source = part
  ? extractChapterPart(lessons, part.key)!
  : { title: chapter.title, text: assembleChapterText(chapter.title, lessons.map((l: { content: string | null }) => ({ ...l, content: stripExerciseSections(l.content ?? '') }))) }
const duo = DUOS[arg('duo', 'duo-lea-sam')!]!
const minutes = autoDurationMinutes('podcast', source.text.length, Boolean(part))
const credits = mediaCreditCost({ durationMinutes: minutes, wantVideo: false, wantPodcast: true, formats: [] })
step(4, 'Durée et crédits décidés par le serveur')
console.log(`   ${source.text.length} caractères de cours → podcast de ${minutes} min, ${credits} crédit(s)`)

step(5, `Écriture de la discussion (${duo.hosts.A} & ${duo.hosts.B})…`)
let t = Date.now()
const script = await generatePodcastScript({ sourceTitle: part ? `${chapter.title} — ${source.title}` : chapter.title, sourceText: source.text, durationMinutes: minutes, language: 'fr', hosts: duo.hosts })
const words = podcastWords(script)
console.log(`   « ${script.title} » : ${script.segments.length} parties, ${words} mots (~${(words / DIALOGUE_WORDS_PER_SECOND / 60).toFixed(1)} min), en ${((Date.now() - t) / 1000).toFixed(0)} s`)

const out = '../video/out/studio-test/simulation'
mkdirSync(out, { recursive: true })
const base = `${out}/podcast-${part ? `partie-${choice}` : 'chapitre'}-${minutes}min`
writeFileSync(`${base}.txt`, podcastTranscript(script))
if (process.argv.includes('--script-only')) { console.log(`\n→ ${base}.txt`); process.exit(0) }

const chunks = chunkDialogue(script)
step(6, `Enregistrement des voix (${chunks.length} requête(s) Gemini)…`)
const pcm: Pcm[] = []
for (const [i, lines] of chunks.entries()) {
  t = Date.now()
  const p = await synthesizeDialogue(lines, duo.voices)
  pcm.push(p)
  console.log(`   morceau ${i + 1}/${chunks.length} : ${pcmSeconds(p).toFixed(0)} s d'audio en ${((Date.now() - t) / 1000).toFixed(0)} s`)
}
step(7, 'Montage du podcast')
t = Date.now()
const all = joinPcm(pcm)
const mp3 = await encodeMp3(all)
writeFileSync(`${base}.mp3`, mp3)
console.log(`   ${(pcmSeconds(all) / 60).toFixed(1)} min, ${(mp3.length / 1e6).toFixed(1)} Mo, en ${((Date.now() - t) / 1000).toFixed(1)} s`)
console.log(`\n→ ${base}.mp3 (+ .txt)`)
