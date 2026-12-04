import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pickHomeSubjects, pushRecent } from '../src/lib/homeSubjects.ts'

const S = [
  { id: 'ang', progress: 0 }, { id: 'chi', progress: 40 }, { id: 'fra', progress: 0 },
  { id: 'mat', progress: 75 }, { id: 'phy', progress: 10 },
]

test('les deux dernières matières ouvertes, la plus récente d’abord', () => {
  const r = [{ id: 'fra', at: 1 }, { id: 'phy', at: 3 }, { id: 'ang', at: 2 }]
  assert.deepEqual(pickHomeSubjects(S, r).map((s) => s.id), ['phy', 'ang'])
})

test('pas encore d’historique : les matières les plus avancées', () => {
  assert.deepEqual(pickHomeSubjects(S, []).map((s) => s.id), ['mat', 'chi'])
})

test('une seule ouverte (ou une matière hors du parcours) : on complète', () => {
  const r = [{ id: 'svt-autre-classe', at: 9 }, { id: 'fra', at: 5 }]
  assert.deepEqual(pickHomeSubjects(S, r).map((s) => s.id), ['fra', 'mat'])
  assert.deepEqual(pickHomeSubjects([], r), [])
  assert.deepEqual(pickHomeSubjects([S[0]!], []).map((s) => s.id), ['ang'])
})

test('historique : sans doublon, plus récente en tête, 10 au plus', () => {
  let list = pushRecent([], 'a', 1)
  list = pushRecent(list, 'b', 2)
  list = pushRecent(list, 'a', 3)
  assert.deepEqual(list.map((r) => r.id), ['a', 'b'])
  for (let i = 0; i < 20; i++) list = pushRecent(list, `x${i}`, 10 + i)
  assert.equal(list.length, 10)
  assert.equal(list[0]!.id, 'x19')
})
