import { test } from 'node:test'
import assert from 'node:assert/strict'
import { imageMime, localImageUris, needsRichRender } from '../src/lib/richContent.ts'

test('formules et tableaux : WebView (critère historique)', () => {
  assert.equal(needsRichRender('Soit $f(x) = 2x$.'), true)
  assert.equal(needsRichRender('$$\n\\int_0^1 x\\,dx\n$$'), true)
  assert.equal(needsRichRender('| a | b |\n|---|---|\n| 1 | 2 |'), true)
})

test('contenus du lycée technique (encadrés, légendes, italique) : WebView', () => {
  assert.equal(needsRichRender('> **🎯 À retenir**\n>\n> Le commerçant est…'), true)
  assert.equal(needsRichRender('Texte\n\n> **📘 Définition**\n> Une ligne.'), true)
  assert.equal(needsRichRender('*Les « Trois Grands » à Yalta (février 1945)*'), true)
  assert.equal(needsRichRender('I am a student. *(Je suis un élève.)*'), true)
  assert.equal(needsRichRender('<small>Image : X — CC0, via Wikimedia Commons</small>'), true)
  assert.equal(needsRichRender('Première ligne\\\nSeconde ligne'), true)
  assert.equal(needsRichRender('![Carte](https://example.org/carte.png)'), true)
  assert.equal(needsRichRender('Mot en _italique_ ici.'), true)
})

test('contenu simple : rendu natif conservé (encarts POUR COMMENCER, Astuce…)', () => {
  const plain = [
    '# Les fractions',
    '## Introduction',
    'Une fraction représente une **partie** d’un tout.',
    '## 💡 Astuce CEPE',
    '- **Numérateur** : le nombre du haut',
    '* puce avec astérisque',
    '1. Premier point',
    '3 * 4 = 12 et a*b*c',
    'Complète : le chat ____ dort.',
    'Variable nom_de_fichier et x < 3 > 2',
  ].join('\n')
  assert.equal(needsRichRender(plain), false)
  assert.equal(needsRichRender(''), false)
  assert.equal(needsRichRender(null), false)
  assert.equal(needsRichRender('**Gras** puis **encore gras**'), false)
})

test('images du cache hors-ligne', () => {
  const md = '![A](file:///data/user/0/app/files/lesson-cache/images/abc.png)\n![B](https://x.org/b.jpg)\n![A bis](file:///data/user/0/app/files/lesson-cache/images/abc.png "titre")'
  assert.deepEqual(localImageUris(md), ['file:///data/user/0/app/files/lesson-cache/images/abc.png'])
  assert.deepEqual(localImageUris('pas d’image'), [])
  assert.equal(imageMime('file:///a/b.PNG'), 'image/png')
  assert.equal(imageMime('file:///a/b.webp'), 'image/webp')
  assert.equal(imageMime('file:///a/b.jpg'), 'image/jpeg')
  assert.equal(imageMime('file:///a/b'), 'image/jpeg')
})
