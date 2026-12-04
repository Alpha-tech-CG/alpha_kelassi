/**
 * Remet en forme une leçon de Chimie Tle C à partir de son contenu D'ORIGINE (la sauvegarde
 * la plus ancienne de backups/), selon un plan ligne par ligne (specs/<leçon>.mjs) :
 *   h   : { n: '### 2) Titre' }      remplace la ligne n (titre, intitulé en gras…)
 *   del : [[a, b], …]                supprime les lignes a à b
 *   ins : { n: 'texte' }             insère après la ligne n (avant si n est négatif : -n)
 *   box : [[a, b, '📐 Titre'], …]     met les lignes a à b dans un encadré
 * Règles communes : « Remarque : », « NB : », « Exemple : » en gras ; lignes vides réduites.
 * Le contenu n'est pas réécrit : seuls la structure et la présentation changent.
 *
 * Usage : node scripts/content/chimie-tle/restructure.mjs c1-l0   → écrit lecons/c1-l0.md
 */
import { readFileSync, readdirSync, writeFileSync } from 'fs'
import { fileURLToPath, pathToFileURL } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const name = process.argv[2]
const spec = (await import(pathToFileURL(join(__dirname, 'specs', `${name}.mjs`)).href)).default
const backups = readdirSync(join(__dirname, 'backups')).filter((f) => f.startsWith('chimie-tle-cd-')).sort()
const backup = JSON.parse(readFileSync(join(__dirname, 'backups', backups[0]), 'utf8'))
const [, c, l] = /^c(\d+)-l(\d+)$/.exec(name)
const lesson = backup.bac_c.find((ch) => ch.order_index === c - 1).lessons.find((x) => x.order_index === +l)
const src = lesson.content.split('\n')

const LABEL = /^(Remarques?|NB|N\.B\.?|Exemples?|exemples?|ex|Exemple)\s*:\s*/
function tidy(line) {
  // puces parasites de l'import (« * * Loi… », « *** Équation… », « * **Remarque :** »)
  let s = line.replace(/\s+$/, '').replace(/^\s*\*\s+\*\s+/, '').replace(/^\s*\*\*\*\s+/, '').replace(/^\s*\*\s+(?=\S)/, '').replace(/^\s+/, '')
  if (/^(Remarques?|Exemples?|exemples?)\s*:?$/.test(s)) return `**${s.replace(/\s*:?$/, '').replace(/^e/, 'E')} :**`
  const m = LABEL.exec(s)
  if (m && !s.startsWith('**')) {
    const lab = m[1] === 'ex' ? 'Exemple' : m[1].replace(/^e/, 'E')
    s = `**${lab} :** ${s.slice(m[0].length)}`
  }
  return s
}

const del = new Set()
for (const [a, b] of spec.del ?? []) for (let i = a; i <= b; i++) del.add(i)
const boxStart = new Map((spec.box ?? []).map(([a, b, title]) => [a, { b, title }]))
const out = []
const emit = (s) => out.push(s)
const insert = (n) => {
  const v = spec.ins?.[n]
  if (v !== undefined) emit(''), emit(v), emit('')
}
for (let i = 1; i <= src.length; i++) {
  insert(-i)
  if (del.has(i)) { insert(i); continue }
  const box = boxStart.get(i)
  if (box) {
    emit(''), emit(`> **${box.title}**`), emit('>')
    let first = true
    for (let j = i; j <= box.b; j++) {
      if (del.has(j)) continue
      const s = spec.h?.[j] ?? tidy(src[j - 1])
      if (!s.trim()) continue
      if (!first) emit('>')
      emit(`> ${s.trim()}`)
      first = false
    }
    emit('')
    insert(box.b)
    i = box.b
    continue
  }
  const s = spec.h?.[i] ?? tidy(src[i - 1])
  if (/^#{2,4} /.test(s) || /^\*\*[^*]+\*\*$/.test(s)) emit(''), emit(s), emit('')
  else emit(s)
  insert(i)
}
const text = out.join('\n').replace(/\n[ \t]*\n(?:[ \t]*\n)+/g, '\n\n').trim() + '\n'
writeFileSync(join(__dirname, 'lecons', `${name}.md`), text)
const heads = text.split('\n').filter((x) => /^#{2,4} /.test(x))
console.log(`${name} : ${text.length} car., ${heads.length} titres, ${(text.match(/^> \*\*/gm) || []).length} encadrés`)
for (const h of heads) console.log('  ' + h)
