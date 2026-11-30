import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SilenceDetector, speakable, takeSentences } from '../src/lib/speechText.ts'

test('les phrases complètes partent dès qu’elles arrivent, la suite attend', () => {
  assert.deepEqual(takeSentences('Bonne question ! Que vaut'), { ready: ['Bonne question !'], rest: 'Que vaut' })
  assert.deepEqual(takeSentences('x vaut 3.5 environ'), { ready: [], rest: 'x vaut 3.5 environ' })
  assert.deepEqual(takeSentences('Premier point.\nDeuxième'), { ready: ['Premier point.'], rest: 'Deuxième' })
  assert.deepEqual(takeSentences('Que vaut x ?', true), { ready: ['Que vaut x ?'], rest: '' })
  assert.deepEqual(takeSentences('   ', true), { ready: [], rest: '   ' })
})

test('une phrase interminable est coupée à une virgule pour commencer à parler', () => {
  const long = 'Imagine le marché de Poto-Poto un samedi matin, ' + 'les vendeuses rangent les tas de manioc '.repeat(6)
  const { ready, rest } = takeSentences(long)
  assert.equal(ready.length, 1)
  assert.ok(ready[0]!.length <= 221)
  assert.equal(ready[0]! + ' ' + rest.trim(), long.trim())
})

test('le balisage n’est pas lu à voix haute', () => {
  assert.equal(speakable('## Méthode\n**Étape 1** : calcule $x^2$'), 'Méthode Étape 1 : calcule x au carré')
  assert.equal(speakable('- un\n- deux'), 'un deux')
  assert.equal(speakable('$a^3 + 2^{n}$'), 'a au cube + 2 puissance n')
})

test('fin de parole : silence après avoir parlé, ou rien entendu du tout', () => {
  const d = new SilenceDetector(1000, 5000)
  let t = 0
  const step = (db: number) => { t += 100; return d.push(db, t) }
  for (let i = 0; i < 6; i++) assert.equal(step(-55), 'continue')    // bruit de fond
  for (let i = 0; i < 10; i++) assert.equal(step(-18), 'continue')   // l'élève parle
  let r: string = 'continue'
  for (let i = 0; i < 12 && r === 'continue'; i++) r = step(-54)
  assert.equal(r, 'done')

  const quiet = new SilenceDetector(1000, 2000)
  let u = 0, out: string = 'continue'
  while (out === 'continue' && u < 5000) { u += 100; out = quiet.push(-60, u) }
  assert.equal(out, 'nothing')
  assert.ok(u > 2000)
})
