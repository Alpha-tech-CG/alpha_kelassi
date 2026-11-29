import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { CourseVideoScript } from '@alpha-kelassi/types'
import {
  updateScene, updateVisual, moveScene, removeScene, visualValue, scriptSeconds, formatSeconds, sameScript,
} from '../src/lib/studioScript.ts'

const script: CourseVideoScript = {
  title: 'Les fractions', language: 'fr', targetDurationSeconds: 60, style: 'tableau_blanc', summary: 'Résumé.',
  scenes: [
    { id: 's1', title: 'Intro', narration: 'Bonjour à tous.', visualType: 'teacher', visualData: { keyPhrase: 'Fractions' }, animation: 'fade', durationSeconds: 3 },
    { id: 's2', title: 'Points', narration: 'Trois idées.', visualType: 'bullet_points', visualData: { items: ['a', 'b'] }, animation: 'fade', durationSeconds: 3 },
    { id: 's3', title: 'Exemple', narration: 'Un exemple.', visualType: 'example', visualData: { statement: 'x', result: '1/2' }, animation: 'fade', durationSeconds: 3 },
  ],
}

test('modifie une scène sans toucher au script d’origine', () => {
  const next = updateScene(script, 's1', 'narration', 'Salut.')
  assert.equal(next.scenes[0]!.narration, 'Salut.')
  assert.equal(script.scenes[0]!.narration, 'Bonjour à tous.')
})

test('listes : une ligne par élément ; champ facultatif vidé = retiré', () => {
  const a = updateVisual(script, 's2', 'items', 'un\ndeux\ntrois', 'lines')
  assert.deepEqual(a.scenes[1]!.visualData['items'], ['un', 'deux', 'trois'])
  assert.equal(visualValue(a.scenes[1]!, 'items'), 'un\ndeux\ntrois')
  const b = updateVisual(script, 's3', 'result', '  ', 'text')
  assert.equal('result' in b.scenes[2]!.visualData, false)
  assert.equal(script.scenes[2]!.visualData['result'], '1/2')
})

test('déplace une scène, sans sortir des bornes', () => {
  assert.deepEqual(moveScene(script, 's2', -1).scenes.map((s) => s.id), ['s2', 's1', 's3'])
  assert.equal(moveScene(script, 's1', -1), script)
  assert.equal(moveScene(script, 's3', 1), script)
})

test('garde au moins deux scènes', () => {
  const two = removeScene(script, 's3')
  assert.equal(two.scenes.length, 2)
  assert.equal(removeScene(two, 's1'), two)
})

test('durée lue et comparaison des scripts', () => {
  assert.equal(scriptSeconds(script), 9)
  assert.equal(formatSeconds(75), '1 min 15')
  assert.equal(formatSeconds(42), '42 s')
  const reordered = JSON.parse(JSON.stringify({ ...script, title: script.title }))
  assert.equal(sameScript(script, { summary: script.summary, ...reordered }), true)
  assert.equal(sameScript(script, updateScene(script, 's1', 'title', 'X')), false)
})
