/**
 * Tests du compteur de chapitres de la console (matières à domaines du CEPE).
 * Exécution : `pnpm --filter @alpha-kelassi/web test`.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { chapterLabel, chapterTotals } from '../src/lib/subject-chapters.ts'

const subjects = [
  { id: 'fr', parent_subject_id: null },
  { id: 'gram', parent_subject_id: 'fr' },
  { id: 'conj', parent_subject_id: 'fr' },
  { id: 'hist', parent_subject_id: null },
  { id: 'vide', parent_subject_id: null },
]
const own: Record<string, number> = { fr: 0, gram: 19, conj: 12, hist: 5 }

describe('chapterTotals', () => {
  const t = chapterTotals(subjects, (id) => own[id] ?? 0)

  it('additionne les chapitres des domaines dans la matière mère', () => {
    assert.deepEqual(t.get('fr'), { own: 0, domains: 2, total: 31 })
  })
  it('laisse une matière sans domaine à ses propres chapitres', () => {
    assert.deepEqual(t.get('hist'), { own: 5, domains: 0, total: 5 })
    assert.deepEqual(t.get('gram'), { own: 19, domains: 0, total: 19 })
  })
  it('ignore un parent absent de la liste', () => {
    const lone = chapterTotals([{ id: 'x', parent_subject_id: 'ailleurs' }], () => 3)
    assert.deepEqual(lone.get('x'), { own: 3, domains: 0, total: 3 })
  })
})

describe('chapterLabel', () => {
  const t = chapterTotals(subjects, (id) => own[id] ?? 0)
  it('affiche domaines et chapitres pour une matière à domaines', () => {
    assert.equal(chapterLabel(t.get('fr')), '2 domaines · 31 chapitres')
  })
  it('accorde au singulier et au pluriel', () => {
    assert.equal(chapterLabel({ own: 1, domains: 0, total: 1 }), '1 chapitre')
    assert.equal(chapterLabel(t.get('vide')), '0 chapitre')
    assert.equal(chapterLabel(undefined), '0 chapitre')
  })
})
