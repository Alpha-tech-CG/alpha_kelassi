/**
 * Tests de la bibliothèque partagée du Studio (clé) et du cache des réponses
 * de Cognix IA : deux demandes identiques partagent la même clé, tout ce qui
 * changerait le résultat change la clé.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { libraryCacheKey, libraryFolder, sourceHash, type LibraryKeyInput } from '../src/lib/media/library-key.ts'
import { answerCacheKey, isCacheableQuestion, isStorableAnswer, normalizeQuestion } from '../src/lib/ai/answer-cache.ts'

const base: LibraryKeyInput = {
  contentType: 'podcast', chapterId: '0B6A2A52-6C5A-4D0E-9D55-0F3B3A2A9C11', partKey: null, voiceId: 'duo-lea-sam',
  style: 'tableau_blanc', formats: [], includeQuiz: false, includeSubtitles: true, language: 'fr',
  sourceText: 'La vitesse d’une réaction mesure la transformation des réactifs.',
}

describe('clé de la bibliothèque', () => {
  it('même demande = même clé (casse de l’identifiant et espaces du texte ignorés)', () => {
    const k = libraryCacheKey(base)
    assert.equal(libraryCacheKey({ ...base, chapterId: base.chapterId.toLowerCase(), sourceText: `  ${base.sourceText.replace(' ', '   ')} ` }), k)
    assert.match(k, /^podcast:v1:[0-9a-f]{40}$/)
  })
  it('podcast : style, formats, quiz et sous-titres n’entrent pas en compte', () => {
    assert.equal(libraryCacheKey({ ...base, style: 'cartoon_educatif', formats: ['16:9'], includeQuiz: true, includeSubtitles: false }), libraryCacheKey(base))
  })
  it('vidéo : style et formats (ordre indifférent) comptent', () => {
    const v = { ...base, contentType: 'video' as const, voiceId: 'calme-ines', formats: ['9:16', '16:9'] }
    assert.equal(libraryCacheKey(v), libraryCacheKey({ ...v, formats: ['16:9', '9:16', '16:9'] }))
    assert.notEqual(libraryCacheKey(v), libraryCacheKey({ ...v, style: 'cartoon_educatif' }))
    assert.notEqual(libraryCacheKey(v), libraryCacheKey({ ...v, formats: ['16:9'] }))
  })
  it('partie, voix, cours modifié ou nouvelle version : nouvelle production', () => {
    const k = libraryCacheKey(base)
    assert.notEqual(libraryCacheKey({ ...base, partKey: `${base.chapterId}:2` }), k)
    assert.notEqual(libraryCacheKey({ ...base, voiceId: 'duo-awa-noe' }), k)
    assert.notEqual(libraryCacheKey({ ...base, sourceText: base.sourceText + ' Ajout du professeur.' }), k)
    assert.notEqual(libraryCacheKey(base, 2), k)
  })
  it('empreinte et dossier de stockage', () => {
    assert.equal(sourceHash('a  b'), sourceHash('a b'))
    assert.equal(libraryFolder('podcast:v1:abc'), 'library/podcast-v1-abc')
  })
})

describe('cache des réponses de Cognix IA', () => {
  it('normalise casse, accents, apostrophes et ponctuation', () => {
    assert.equal(normalizeQuestion('  Qu’est-ce que la PHOTOSYNTHÈSE ?? '), 'qu est-ce que la photosynthese')
    assert.equal(answerCacheKey('bac_d', 'Qu’est-ce que la photosynthèse ?'), answerCacheKey('bac_d', "qu'est-ce que la photosynthese"))
  })
  it('la classe fait partie de la clé', () => {
    assert.notEqual(answerCacheKey('bac_d', 'Qu’est-ce que la photosynthèse ?'), answerCacheKey('bepc', 'Qu’est-ce que la photosynthèse ?'))
    assert.match(answerCacheKey(null, 'Qu’est-ce que la photosynthèse ?'), /^tous:/)
  })
  it('les formules de conversation ne sont pas mises en cache', () => {
    for (const q of ['oui', 'Merci beaucoup', 'je ne comprends pas', 'Je ne comprends pas trop', 'Explique encore stp', 'pourquoi ?']) {
      assert.equal(isCacheableQuestion(q), false, q)
    }
    for (const q of ['Qu’est-ce que la photosynthèse ?', 'Comment calculer la vitesse moyenne d’une réaction ?', 'Explique le théorème de Pythagore']) {
      assert.equal(isCacheableQuestion(q), true, q)
    }
  })
  it('une réponse trop courte n’est pas gardée', () => {
    assert.equal(isStorableAnswer('Oui.'), false)
    assert.equal(isStorableAnswer('x'.repeat(120)), true)
  })
})
