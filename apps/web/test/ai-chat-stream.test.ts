import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openFirstResponsiveStream, VoiceTranscriptSplitter, withTimeout } from '../src/lib/ai/chat-stream.ts'
import { validateProfilePhotoPath } from '../src/lib/profile/photos.ts'

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function* chunks(items: string[], delayMs = 0) {
  for (const t of items) { if (delayMs) await sleep(delayMs); yield { text: t } }
}

test('withTimeout : résout à temps, rejette sinon', async () => {
  assert.equal(await withTimeout(Promise.resolve(3), 50), 3)
  let fired = false
  await assert.rejects(withTimeout(sleep(80), 20, () => { fired = true }), /TIMEOUT/)
  assert.ok(fired)
})

test('un modèle muet trop longtemps cède la place au suivant', async () => {
  const aborted: string[] = []
  const logs: string[] = []
  const res = await openFirstResponsiveStream(
    ['lent', 'rapide'],
    async (model, signal) => {
      signal.addEventListener('abort', () => aborted.push(model))
      return model === 'lent' ? chunks(['trop tard'], 200) : chunks(['Bonjour', ' !'])
    },
    30,
    (m) => logs.push(m),
  )
  assert.equal(res.model, 'rapide')
  assert.equal(res.first?.text, 'Bonjour')
  assert.equal((await res.rest.next()).value?.text, ' !')
  assert.deepEqual(aborted, ['lent'])
  assert.deepEqual(logs, ['lent'])
})

test('une erreur (503, 404, quota) fait aussi basculer ; le dernier modèle attend sans délai', async () => {
  const res = await openFirstResponsiveStream(
    ['sature', 'dernier'],
    async (model) => {
      if (model === 'sature') throw new Error('503 high demand')
      return chunks(['ok'], 60)   // plus lent que le délai, mais c'est le dernier
    },
    20,
  )
  assert.equal(res.model, 'dernier')
  assert.equal(res.first?.text, 'ok')
})

test('tous les modèles en échec : la dernière erreur remonte', async () => {
  await assert.rejects(
    openFirstResponsiveStream(['a', 'b'], async (m) => { throw new Error(`KO ${m}`) }, 10),
    /KO b/,
  )
})

test('mode vocal : la transcription est séparée de la réponse, même coupée en morceaux', () => {
  const s = new VoiceTranscriptSplitter()
  let out = ''
  for (const c of ['Q: comment on ré', 'sout x au carré', ' égale 4 ?\nBonne ', 'question ! Que vaut x ?']) out += s.push(c)
  out += s.flush()
  assert.equal(s.transcript, 'comment on résout x au carré égale 4 ?')
  assert.equal(out, 'Bonne question ! Que vaut x ?')
})

test('mode vocal : audio inaudible ou format oublié par le modèle', () => {
  const a = new VoiceTranscriptSplitter()
  const outA = a.push('**Q:** (inaudible)\nPeux-tu répéter ?') + a.flush()
  assert.equal(a.transcript, null)
  assert.equal(outA, 'Peux-tu répéter ?')

  const b = new VoiceTranscriptSplitter()
  const outB = b.push('Bonjour ! ') + b.push('Je t’écoute.') + b.flush()
  assert.equal(b.transcript, null)
  assert.equal(outB, 'Bonjour ! Je t’écoute.')
})

test('photo de profil : seul un chemin à soi, du bon type, est accepté', () => {
  const uid = '0d6f2c4e-1b2a-4c3d-9e8f-123456789abc'
  assert.equal(validateProfilePhotoPath(`${uid}/avatar-1732912345abc.jpg`, uid, 'avatar'), 'image/jpeg')
  assert.equal(validateProfilePhotoPath(`${uid}/cover-1732912345abc.png`, uid, 'cover'), 'image/png')
  assert.equal(validateProfilePhotoPath(`${uid}/cover-1732912345abc.jpg`, uid, 'avatar'), null)       // mauvais type
  assert.equal(validateProfilePhotoPath(`11111111-1111-1111-1111-111111111111/avatar-1732912345.jpg`, uid, 'avatar'), null)   // dossier d'un autre
  assert.equal(validateProfilePhotoPath(`${uid}/../avatar-1732912345.jpg`, uid, 'avatar'), null)
  assert.equal(validateProfilePhotoPath(`${uid}/avatar-1732912345.gif`, uid, 'avatar'), null)
  assert.equal(validateProfilePhotoPath(`${uid}/sub/avatar-1732912345.jpg`, uid, 'avatar'), null)
})
