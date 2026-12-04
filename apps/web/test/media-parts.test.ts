/**
 * Tests des parties de chapitre (« la partie que je ne comprends pas ») et
 * de la requête de création sans durée.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { extractChapterPart, isExerciseHeading, listChapterParts, parsePartKey, splitSections, stripExerciseSections, PART_MIN_CHARS } from '../src/lib/media/chapter-parts.ts'
import { CreateGenerationSchema } from '../src/lib/media/requests.ts'

const L1 = '0b6a2a52-6c5a-4d0e-9d55-0f3b3a2a9c11'
const L2 = '1c7b3b63-7d6b-4e1f-8e66-1f4c4b3b0d22'
const long = (word: string) => Array.from({ length: 80 }, () => word).join(' ')

const lesson1 = [
  'Introduction courte.',
  '## I. La vitesse de réaction',
  long('vitesse'),
  '### 1. Vitesse moyenne',
  long('moyenne'),
  '### 2. Vitesse instantanée',
  long('instantanee'),
  '## II. Les facteurs **cinétiques**',
  long('facteur'),
  '```',
  '## pas un titre (code)',
  '```',
  '## III. Trop court',
  'Deux mots.',
].join('\n')

describe('découpage en parties', () => {
  it('repère les intertitres ## et ### avec leur étendue, hors code', () => {
    const s = splitSections(lesson1)
    assert.deepEqual(s.map((x) => [x.level, x.title]), [
      [2, 'I. La vitesse de réaction'], [3, '1. Vitesse moyenne'], [3, '2. Vitesse instantanée'],
      [2, 'II. Les facteurs cinétiques'], [2, 'III. Trop court'],
    ])
    // La partie I englobe ses sous-parties et s'arrête à la partie II.
    assert.equal(s[0]!.end, s[3]!.start)
    assert.equal(s[1]!.end, s[2]!.start)
  })

  it('liste les parties assez longues ; les leçons entières seulement s’il y en a plusieurs', () => {
    const one = listChapterParts([{ id: L1, title: 'Leçon 1', content: lesson1 }])
    assert.deepEqual(one.map((p) => p.title), ['I. La vitesse de réaction', '1. Vitesse moyenne', '2. Vitesse instantanée', 'II. Les facteurs cinétiques'])
    assert.ok(one.every((p) => p.chars >= PART_MIN_CHARS))
    assert.equal(one[1]!.key, `${L1}:1`)
    const two = listChapterParts([{ id: L1, title: 'Leçon 1', content: lesson1 }, { id: L2, title: 'Leçon 2', content: long('autre') }])
    assert.equal(two[0]!.key, L1)
    assert.equal(two[0]!.level, 1)
    assert.ok(two.some((p) => p.key === L2))
  })

  it('extrait exactement la partie choisie', () => {
    const lessons = [{ id: L1, title: 'Leçon 1', content: lesson1 }]
    const part = extractChapterPart(lessons, `${L1}:1`)
    assert.equal(part?.title, '1. Vitesse moyenne')
    assert.ok(part!.text.includes('moyenne'))
    assert.ok(!part!.text.includes('instantanee'))
    const whole = extractChapterPart(lessons, `${L1}:0`)
    assert.ok(whole!.text.includes('instantanee') && !whole!.text.includes('facteur'))
    assert.equal(extractChapterPart(lessons, `${L1}:99`), null)
    assert.equal(extractChapterPart(lessons, `${L2}:0`), null)
    assert.equal(extractChapterPart(lessons, L1)?.title, 'Leçon 1')
  })

  it('écarte les exercices et corrigés (le Studio explique le cours)', () => {
    const withEx = [lesson1, '## Exercices d’application', long('exo'), '### Exercice 1', long('exo1'), '## Solutions des exercices', long('sol')].join('\n')
    const parts = listChapterParts([{ id: L1, title: 'Leçon 1', content: withEx }])
    assert.ok(parts.every((p) => !/exercice|solution/i.test(p.title)), parts.map((p) => p.title).join(' / '))
    const course = stripExerciseSections(withEx)
    assert.ok(!course.includes('exo1') && !course.includes('sol ') && course.includes('facteur'))
    assert.equal(isExerciseHeading('Dissolution du sel'), false)
    assert.equal(isExerciseHeading('Résolution d’une équation'), false)
    assert.equal(isExerciseHeading('Corrigé type'), true)
  })

  it('refuse une clé mal formée', () => {
    assert.equal(parsePartKey('pas-une-cle'), null)
    assert.equal(parsePartKey(`${L1}:abc`), null)
    assert.deepEqual(parsePartKey(`${L1}:12`), { lessonId: L1, section: 12 })
  })
})

describe('création sans durée', () => {
  const base = { sourceType: 'chapter', courseSourceId: L1, style: 'tableau_blanc', voiceId: 'duo-lea-sam', contentType: 'podcast', formats: [] }
  it('la durée est facultative (choisie par le serveur)', () => {
    const r = CreateGenerationSchema.safeParse(base)
    assert.equal(r.success, true)
    if (r.success) assert.equal(r.data.duration, undefined)
  })
  it('accepte une partie valide, refuse une partie mal formée', () => {
    assert.equal(CreateGenerationSchema.safeParse({ ...base, part: `${L2}:3` }).success, true)
    assert.equal(CreateGenerationSchema.safeParse({ ...base, part: 'n’importe quoi' }).success, false)
  })
  it('une durée donnée reste vérifiée', () => {
    assert.equal(CreateGenerationSchema.safeParse({ ...base, duration: 3 }).success, false)
    assert.equal(CreateGenerationSchema.safeParse({ ...base, duration: 20 }).success, true)
  })
})
