/**
 * Tests du script par scènes : validation Zod, lecture de la réponse du LLM,
 * normalisation, et boucle de génération (relance sur réponse invalide).
 * Exécution : `pnpm --filter @alpha-kelassi/web test`.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  parseCourseScript, parseScriptJson, extractJsonText, normalizeScript, checkScriptDuration, isSpokenText, canonicalJson,
} from '../src/lib/media/script-schema.ts'
import { generateCourseScript } from '../src/lib/media/llm.ts'
import { MediaError } from '../src/lib/media/errors.ts'

const words = (n: number) => Array.from({ length: n }, (_, i) => `mot${i}`).join(' ')

interface TestScene { id: string; title: string; narration: string; visualType: string; visualData: Record<string, unknown>; animation: string; durationSeconds: number }

function validScript(over: Record<string, unknown> = {}): { scenes: TestScene[]; [k: string]: unknown } {
  return {
    title: 'Les fonctions logarithmes',
    language: 'fr',
    targetDurationSeconds: 60,
    style: 'tableau_blanc',
    summary: 'Le logarithme népérien est la réciproque de l’exponentielle.',
    scenes: [
      { id: 'a', title: 'Introduction', narration: words(40), visualType: 'teacher', visualData: { keyPhrase: 'Le logarithme' }, animation: 'fade', durationSeconds: 16 },
      { id: 'b', title: 'Définition', narration: words(60), visualType: 'definition', visualData: { term: 'ln', definition: 'Réciproque de exp', formula: '\\ln(e^x) = x' }, animation: 'write', durationSeconds: 24 },
      { id: 'c', title: 'À retenir', narration: words(50), visualType: 'recap', visualData: { points: ['ln(1) = 0', 'ln est croissante'] }, animation: 'pop', durationSeconds: 20 },
    ],
    ...over,
  }
}

describe('CourseVideoScriptSchema', () => {
  it('accepte un script valide et garde les formules dans visualData', () => {
    const r = parseCourseScript(validScript())
    assert.equal(r.ok, true)
    if (r.ok) assert.equal(r.script.scenes[1]!.visualData['formula'], '\\ln(e^x) = x')
  })

  it('refuse du LaTeX ou des symboles dans la narration (lue par la voix)', () => {
    const s = validScript()
    s.scenes[0]!.narration = 'On calcule $x^2$ ici.'
    const r = parseCourseScript(s)
    assert.equal(r.ok, false)
    if (!r.ok) assert.match(r.issues.join(), /toutes lettres/)
    assert.equal(isSpokenText('x au carré plus deux'), true)
    assert.equal(isSpokenText('x^2'), false)
    assert.equal(isSpokenText('**gras**'), false)
  })

  it('vérifie la forme de visualData selon le type de scène', () => {
    const s = validScript()
    s.scenes[2]!.visualData = { items: ['mauvais champ'] }
    const r = parseCourseScript(s)
    assert.equal(r.ok, false)
    if (!r.ok) assert.match(r.issues.join(), /scenes\.2\.visualData\.points/)
  })

  it('refuse une bonne réponse de quiz hors des choix', () => {
    const s = validScript({ quiz: [{ question: 'Q ?', choices: ['a', 'b'], correctIndex: 3, explanation: 'car' }] })
    assert.equal(parseCourseScript(s).ok, false)
  })

  it('refuse les identifiants de scène en double', () => {
    const s = validScript()
    s.scenes[1]!.id = 'a'
    const r = parseCourseScript(s)
    assert.equal(r.ok, false)
    if (!r.ok) assert.match(r.issues.join(), /double/)
  })

  it('remplace une animation inconnue par fade', () => {
    const s = validScript()
    s.scenes[0]!.animation = 'explosion'
    const r = parseCourseScript(s)
    assert.equal(r.ok && r.script.scenes[0]!.animation, 'fade')
  })
})

describe('canonicalJson', () => {
  it('ignore l’ordre des clés (jsonb les réordonne) mais pas celui des tableaux', () => {
    assert.equal(canonicalJson({ b: 1, a: { d: [2, 1], c: 'x' } }), canonicalJson({ a: { c: 'x', d: [2, 1] }, b: 1 }))
    assert.notEqual(canonicalJson({ a: [1, 2] }), canonicalJson({ a: [2, 1] }))
  })
})

describe('lecture de la réponse du LLM', () => {
  it('retire les clôtures ```json et le texte autour', () => {
    assert.equal(extractJsonText('Voici :\n```json\n{"a":1}\n```\nBonne chance'), '{"a":1}')
    assert.equal(extractJsonText('blabla {"a":{"b":2}} fin'), '{"a":{"b":2}}')
  })
  it('signale un JSON invalide', () => {
    const r = parseScriptJson('{pas du json')
    assert.equal(r.ok, false)
  })
})

describe('normalizeScript', () => {
  it('impose style, langue et durée, renumérote et recalcule les durées', () => {
    const r = parseCourseScript(validScript({ style: 'cartoon_educatif', language: 'en' }))
    assert.ok(r.ok)
    if (!r.ok) return
    const n = normalizeScript(r.script, { style: 'tableau_blanc', language: 'fr', targetDurationSeconds: 180, includeQuiz: false }, { renumber: true })
    assert.equal(n.style, 'tableau_blanc')
    assert.equal(n.language, 'fr')
    assert.equal(n.targetDurationSeconds, 180)
    assert.deepEqual(n.scenes.map((s) => s.id), ['s1', 's2', 's3'])
    assert.equal(n.scenes[1]!.durationSeconds, 24) // 60 mots à 2,5 mots/s
  })
  it('retire les scènes et le tableau de quiz si le quiz n’est pas demandé', () => {
    const s = validScript({ quiz: [{ question: 'Q ?', choices: ['a', 'b'], correctIndex: 0, explanation: 'car' }] })
    s.scenes.splice(2, 0, { id: 'q', title: 'Quiz', narration: words(20), visualType: 'quiz', visualData: { question: 'Q ?', choices: ['a', 'b'], correctIndex: 0, explanation: 'car' }, animation: 'pop', durationSeconds: 8 })
    const r = parseCourseScript(s)
    assert.ok(r.ok)
    if (!r.ok) return
    const n = normalizeScript(r.script, { style: 'tableau_blanc', language: 'fr', targetDurationSeconds: 60, includeQuiz: false })
    assert.equal(n.scenes.some((x) => x.visualType === 'quiz'), false)
    assert.equal(n.quiz, undefined)
  })
  it('contrôle la durée totale par rapport à la cible', () => {
    assert.equal(checkScriptDuration({ targetDurationSeconds: 60, scenes: [{ durationSeconds: 60 }] as never }).ok, true)
    assert.equal(checkScriptDuration({ targetDurationSeconds: 180, scenes: [{ durationSeconds: 60 }] as never }).ok, false)
    assert.equal(checkScriptDuration({ targetDurationSeconds: 60, scenes: [{ durationSeconds: 120 }] as never }).ok, false)
  })
})

describe('generateCourseScript (générateur simulé)', () => {
  const req = { sourceTitle: 'Logarithmes', sourceText: 'Cours…', durationMinutes: 1, style: 'tableau_blanc' as const, language: 'fr', includeQuiz: false }

  it('renvoie le script validé dès la première réponse correcte', async () => {
    let calls = 0
    const script = await generateCourseScript(req, async () => { calls++; return JSON.stringify(validScript()) })
    assert.equal(calls, 1)
    assert.deepEqual(script.scenes.map((s) => s.id), ['s1', 's2', 's3'])
  })

  it('relance avec la liste des erreurs, puis accepte la correction', async () => {
    const prompts: string[] = []
    const answers = ['{"title": "incomplet"}', JSON.stringify(validScript())]
    const script = await generateCourseScript(req, async (p) => { prompts.push(p); return answers.shift()! })
    assert.equal(prompts.length, 2)
    assert.match(prompts[1]!, /RÉPONSE PRÉCÉDENTE ÉTAIT REFUSÉE/)
    assert.equal(script.title, 'Les fonctions logarithmes')
  })

  it('échoue proprement après deux réponses invalides', async () => {
    await assert.rejects(
      generateCourseScript(req, async () => 'pas du json'),
      (err: unknown) => err instanceof MediaError && err.code === 'LLM_INVALID_SCRIPT' && err.retryable,
    )
  })

  it('redemande un script trop court, mais garde le second même imparfait', async () => {
    const short = validScript()
    short.scenes = short.scenes.map((s) => ({ ...s, narration: words(5) }))
    const prompts: string[] = []
    const script = await generateCourseScript({ ...req, durationMinutes: 3 }, async (p) => { prompts.push(p); return JSON.stringify(short) })
    assert.equal(prompts.length, 2)
    assert.match(prompts[1]!, /trop court/)
    assert.equal(script.scenes.length, 3)
  })
})
