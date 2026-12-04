import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groupPushBody, validateGroupPhotoPath } from '../src/lib/groups/settings.ts'
import { buildExpoMessages, previewText } from '../src/lib/push-messages.ts'

const G = '0d6f2c4e-1b2a-4c3d-9e8f-123456789abc'
const U = '11111111-2222-4333-8444-555555555555'

test('photo de groupe : dossier du groupe ET du créateur, préfixe group-', () => {
  assert.equal(validateGroupPhotoPath(`${G}/${U}/group-abc123xyz.jpg`, G, U), 'image/jpeg')
  assert.equal(validateGroupPhotoPath(`${G}/${U}/group-abc123xyz.webp`, G, U), 'image/webp')
  assert.equal(validateGroupPhotoPath(`${G}/${U}/photo-abc123xyz.jpg`, G, U), null)          // pas une photo de groupe
  assert.equal(validateGroupPhotoPath(`${G}/${G}/group-abc123xyz.jpg`, G, U), null)          // dossier d'un autre
  assert.equal(validateGroupPhotoPath(`${U}/${U}/group-abc123xyz.jpg`, G, U), null)          // autre groupe
  assert.equal(validateGroupPhotoPath(`${G}/${U}/../group-abc123xyz.jpg`, G, U), null)
})

test('aperçu d’un message de groupe dans la notification', () => {
  assert.equal(groupPushBody('Awa Mbemba', 'text', 'Qui a fait l’exo 3 ?'), 'Awa : Qui a fait l’exo 3 ?')
  assert.equal(groupPushBody('Noé', 'image', ''), 'Noé : 📷 Photo')
  assert.equal(groupPushBody(null, 'audio', ''), 'Quelqu’un : 🎤 Message vocal')
  assert.ok(groupPushBody('Sam', 'text', 'x'.repeat(400)).length <= 140)
})

test('messages Expo : canal par type, paquets de 100', () => {
  const tokens = Array.from({ length: 230 }, (_, i) => `ExponentPushToken[${i}]`)
  const chunks = buildExpoMessages(tokens, { title: 'T', body: 'B', data: { url: '/correction/1', kind: 'corrections' } })
  assert.deepEqual(chunks.map((c) => c.length), [100, 100, 30])
  assert.equal(chunks[0]![0]!.channelId, 'corrections')
  assert.equal(chunks[2]![29]!.to, 'ExponentPushToken[229]')
  assert.equal(previewText('  a   b  '), 'a b')
})
