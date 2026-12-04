import { test } from 'node:test'
import assert from 'node:assert/strict'
import { entriesOfDay, fromMinutes, nextEntry, reminderSlot, reminderText, toMinutes, weekdayOf } from '../src/lib/timetableTime.ts'

test('heures ↔ minutes', () => {
  assert.equal(toMinutes('08:30:00'), 510)
  assert.equal(toMinutes('18:05'), 1085)
  assert.equal(fromMinutes(510), '08:30')
  assert.equal(fromMinutes(-5), '23:55')
})

test('lundi = 1 … dimanche = 7', () => {
  assert.equal(weekdayOf(new Date(2026, 10, 30)), 1)   // lundi 30/11/2026
  assert.equal(weekdayOf(new Date(2026, 10, 29)), 7)   // dimanche
})

test('rappel hebdomadaire au format expo (1 = dimanche), y compris la veille', () => {
  assert.deepEqual(reminderSlot(1, '08:00:00', 10), { expoWeekday: 2, hour: 7, minute: 50 })   // lundi
  assert.deepEqual(reminderSlot(7, '15:00', 0), { expoWeekday: 1, hour: 15, minute: 0 })       // dimanche
  assert.deepEqual(reminderSlot(1, '00:05', 10), { expoWeekday: 1, hour: 23, minute: 55 })     // la veille (dimanche)
  assert.equal(reminderSlot(3, '10:00', null), null)
})

test('texte du rappel : cours ou révision', () => {
  const cours = reminderText({ kind: 'ecole', label: 'Maths', place: 'Salle 12', start_time: '08:00:00', end_time: '10:00:00', remind_minutes: 10 })
  assert.equal(cours.title, 'Cours : Maths')
  assert.equal(cours.body, 'À 08:00 · Salle 12 (dans 10 min).')
  const rev = reminderText({ kind: 'revision', label: 'Physique', place: null, start_time: '18:00', end_time: '19:30', remind_minutes: 0 })
  assert.match(rev.body, /^De 18:00 à 19:30, maintenant\./)
})

test('créneaux du jour triés et prochain créneau', () => {
  const e = [
    { id: 'a', weekday: 1, start_time: '10:00', end_time: '12:00' },
    { id: 'b', weekday: 1, start_time: '08:00', end_time: '10:00' },
    { id: 'c', weekday: 3, start_time: '14:00', end_time: '15:00' },
  ]
  assert.deepEqual(entriesOfDay(e, 1).map((x) => x.id), ['b', 'a'])
  const lundi9h = new Date(2026, 10, 30, 9, 0)
  assert.deepEqual(nextEntry(e, lundi9h), { entry: e[1], inDays: 0, ongoing: true })
  const lundi13h = new Date(2026, 10, 30, 13, 0)
  assert.deepEqual(nextEntry(e, lundi13h), { entry: e[2], inDays: 2, ongoing: false })
  assert.equal(nextEntry([], lundi9h), null)
})
