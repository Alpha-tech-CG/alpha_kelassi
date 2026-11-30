import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isMissingColumn, reactionSummary, waveform } from '../src/lib/messaging.ts'

test('réactions regroupées par emoji, les plus fréquentes d’abord, la mienne repérée', () => {
  const s = reactionSummary({ a: '😂', b: '👍', c: '😂', me: '👍', d: '😂' }, 'me')
  assert.deepEqual(s, [
    { emoji: '😂', count: 3, mine: false },
    { emoji: '👍', count: 2, mine: true },
  ])
  assert.deepEqual(reactionSummary(null, 'me'), [])
  assert.deepEqual(reactionSummary({}, null), [])
})

test('base pas encore migrée : colonne absente reconnue (42703)', () => {
  assert.equal(isMissingColumn({ code: '42703', message: 'column group_messages.reactions does not exist' }), true)
  assert.equal(isMissingColumn({ message: 'column public_profiles.avatar_path does not exist' }), true)
  assert.equal(isMissingColumn({ code: '42501', message: 'permission denied' }), false)
  assert.equal(isMissingColumn(null), false)
})

test('onde sonore : stable pour un même message, dans les bornes, différente d’un message à l’autre', () => {
  const a = waveform('msg-1')
  assert.equal(a.length, 30)
  assert.deepEqual(a, waveform('msg-1'))
  assert.notDeepEqual(a, waveform('msg-2'))
  for (const h of [...a, ...waveform('x', 50)]) assert.ok(h >= 4 && h <= 22, String(h))
})
