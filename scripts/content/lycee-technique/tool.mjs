/**
 * Remise en forme du contenu du lycée technique (séries G2, G3, BG, R, F3), par lot.
 *
 *   node scripts/content/lycee-technique/tool.mjs export  <lot> <subjectId…>  sauvegarde + groupes
 *   node scripts/content/lycee-technique/tool.mjs build   <lot>               lecons/<lot>/<id8>.md + contrôle
 *   node scripts/content/lycee-technique/tool.mjs publish <lot> [id8…]        écrit en base
 *
 * Les mêmes textes existent souvent en plusieurs séries sans être des copies liées
 * (ex. Économie G2 et BG) : `export` regroupe les leçons au contenu identique, `build` ne
 * traite chaque texte qu'une fois, `publish` l'écrit dans toutes les leçons du groupe puis
 * resynchronise les copies liées (rpc sync_chapter_copies).
 *
 * `build` part toujours de la sauvegarde la plus ancienne du lot, applique d'abord les
 * corrections ciblées de specs/<lot>.mjs ({ [id8]: [[ancien, nouveau], …] }), puis
 * restructure.mjs, et les images de images.json ({{img:clé}} dans une spec). Il refuse tout
 * texte dont la suite des lettres a changé hors des corrections de la spec.
 */
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'fs'
import { createHash } from 'crypto'
import { fileURLToPath, pathToFileURL } from 'url'
import { dirname, join } from 'path'
import { restructure, sameWords, letters } from './restructure.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const env = Object.fromEntries(readFileSync(join(__dirname, '..', '..', '..', 'apps', 'web', '.env.local'), 'utf-8').split(/\r?\n/).filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] }))
const URL = env.NEXT_PUBLIC_SUPABASE_URL, KEY = env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }
const get = async (p) => { const r = await fetch(`${URL}/rest/v1/${p}`, { headers: H }); if (!r.ok) throw new Error(`${p} -> ${r.status} ${await r.text()}`); return r.json() }

const [cmd, lot, ...rest] = process.argv.slice(2)
if (!cmd || !lot) throw new Error('Usage : tool.mjs export|build|publish <lot> …')
const BACKUPS = join(__dirname, 'backups')
mkdirSync(BACKUPS, { recursive: true })
const oldest = () => {
  const f = readdirSync(BACKUPS).filter((x) => x.startsWith(`${lot}-`)).sort()[0]
  if (!f) throw new Error(`Pas de sauvegarde pour ${lot} : lancer export d'abord`)
  return JSON.parse(readFileSync(join(BACKUPS, f), 'utf8'))
}
const images = existsSync(join(__dirname, 'images.json')) ? JSON.parse(readFileSync(join(__dirname, 'images.json'), 'utf8')) : {}

/** Bloc image + légende + crédit (auteur, licence, lien vers la page Commons). */
/**
 * Compatibilité avec l'appli mobile : une leçon SANS « $ » y est affichée par LessonContent,
 * qui ne connaît que **gras**, titres, listes, tableaux et images, et fait une boîte par ligne
 * « > ». On évite donc : les lignes « > » vides (boîtes vides → retour à la ligne forcé « ␣␣ »),
 * le retour à la ligne « \ » (affiché tel quel) et, en anglais, l'italique des traductions.
 */
function mobileSafe(md, { english = false } = {}) {
  const L = md.split('\n'), out = []
  for (let i = 0; i < L.length; i++) {
    const l = L[i].replace(/\\$/, '  ')
    if (/^>\s*$/.test(l)) {
      const p = out[out.length - 1] ?? '', n = L[i + 1] ?? ''
      // une ligne vide reste nécessaire avant un tableau ; sinon le paragraphe suivant
      // de l'encadré passe à la ligne
      if (/^> \|/.test(n) || (/^> (- |\d{1,2}\. )/.test(p) && !/^> (- |\d{1,2}\. )/.test(n))) { out.push('>'); continue }
      if (/^> /.test(p) && /^> /.test(n) && !/ {2}$/.test(p)) out[out.length - 1] = `${p}  `
      continue
    }
    out.push(english ? l.replace(/(?<!\*)\*(\([^*\n]+\))\*(?!\*)/g, '$1') : l)
  }
  return out.join('\n')
}

/** Écriture avec nouvel essai : Windows verrouille parfois un fichier un court instant (antivirus, aperçu). */
function writeRetry(file, data) {
  for (let n = 0; ; n++) {
    try { return writeFileSync(file, data) } catch (e) {
      if (n >= 8) throw e
      const until = Date.now() + 300 * (n + 1)
      while (Date.now() < until) { /* attente active courte */ }
    }
  }
}

function imageBlock(key) {
  const im = images[key]
  if (!im) throw new Error(`Image inconnue : ${key}`)
  // tableau du polycopié reproduit en image : ni légende ni crédit sous chacun (note en fin de leçon)
  if (im.bare) return `![${im.caption}](${im.url})`
  return `![${im.caption}](${im.url})\n\n*${im.caption}*  \n${im.credit}`
}

if (cmd === 'export') {
  const groups = new Map()
  for (const sid of rest) {
    const [subject] = await get(`subjects?id=eq.${sid}&select=id,name,level`)
    if (!subject) throw new Error(`Matière ${sid} introuvable`)
    const chapters = await get(`chapters?subject_id=eq.${sid}&source_chapter_id=is.null&select=id,title&order=order_index`)
    for (const ch of chapters) {
      const lessons = await get(`lessons?chapter_id=eq.${ch.id}&select=id,type,title,content,chapter_id,order_index&order=order_index`)
      for (const l of lessons) {
        const h = createHash('md5').update(l.content ?? '').digest('hex')
        if (!groups.has(h)) groups.set(h, { id: l.id, title: l.title, type: l.type, content: l.content ?? '', members: [] })
        groups.get(h).members.push({ id: l.id, chapter_id: l.chapter_id, level: subject.level, subject: subject.name, chapter: ch.title })
      }
    }
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const list = [...groups.values()]
  writeFileSync(join(BACKUPS, `${lot}-${stamp}.json`), JSON.stringify(list, null, 1))
  console.log(`${list.length} textes (${list.reduce((a, g) => a + g.members.length, 0)} leçons) → backups/${lot}-${stamp}.json`)
} else if (cmd === 'build') {
  const groups = oldest()
  const specFile = join(__dirname, 'specs', `${lot}.mjs`)
  const spec = existsSync(specFile) ? (await import(pathToFileURL(specFile).href)).default : {}
  mkdirSync(join(__dirname, 'lecons', lot), { recursive: true })

  // En-têtes de fiche pédagogique égarés : chaque leçon se termine souvent par l'en-tête de la
  // fiche SUIVANTE (thème, objectifs, durée, plan sans contenu). On le retire, et ses objectifs
  // vont en tête de la leçon dont le titre correspond au thème.
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/^.*?[—:–]\s*/, '').replace(/[^a-z]+/g, ' ').trim()
  const objectives = new Map() // id du groupe cible → bloc d'objectifs
  const cut = new Map()        // id du groupe → contenu sans l'en-tête final
  for (const g of groups) {
    const i = g.content.search(/\n#{0,4}\s*FICHE\s*N\s*[°o]/i)
    if (i < 0) continue
    const tail = g.content.slice(i)
    if (!/OBJECTIF/i.test(tail)) continue
    const text = tail.split('\n').filter((l) => l.trim() && !/^#/.test(l.trim()) && !/^\|/.test(l.trim()))
    if (text.join(' ').length > 1000) continue // pas un simple en-tête : on n'y touche pas
    cut.set(g.id, g.content.slice(0, i).trimEnd() + '\n')
    const theme = /THEME\s*:\s*(.+)/i.exec(tail)?.[1]?.replace(/[#*]/g, '').trim()
    const og = /OBJECTIF\s+G[EÉ]N[EÉ]RAL\s*:\s*(.+)/i.exec(tail)?.[1]?.trim()
    const os = /OBJECTIF\S*\s+SP[EÉ]CIFIQUES?\s*:\s*([\s\S]+?)(?=\n\s*(?:DUR[EÉ]E|CHAP|Plan|#|\|)|$)/i.exec(tail)?.[1]
      ?.split('\n').map((l) => l.trim().replace(/\s*;$/, '')).filter(Boolean).join(' ; ')
    const sameClass = (t) => t.members.some((m) => g.members.some((n) => n.subject === m.subject && n.level === m.level))
    // la fiche annonce le chapitre suivant : par son thème, sinon la leçon suivante du même type
    const byTheme = theme && groups.find((t) => t !== g && t.type === g.type && sameClass(t) && norm(t.title) && (norm(theme).includes(norm(t.title)) || norm(t.title).includes(norm(theme))))
    const target = byTheme ?? groups.slice(groups.indexOf(g) + 1).find((t) => t.type === g.type && sameClass(t))
    if (target && (og || os)) {
      objectives.set(target.id, ['> **🎯 Objectifs**', '>', og && `> - **Objectif général :** ${og.replace(/\.$/, '')}.`, os && `> - **Objectif spécifique :** ${os.replace(/\.$/, '')}.`].filter(Boolean).join('\n'))
      console.log(`  fiche « ${theme} » : retirée de ${g.id.slice(0, 8)}, objectifs → ${target.id.slice(0, 8)}`)
    } else console.log(`  fiche « ${theme ?? '?'} » : retirée de ${g.id.slice(0, 8)} (pas de leçon cible trouvée)`)
  }

  let bad = 0
  for (const g of groups) {
    const k = g.id.slice(0, 8)
    if ((spec.__skip ?? []).includes(k)) { console.log(`${k} ignoré (spec)`); continue }
    let md = cut.get(g.id) ?? g.content
    if (objectives.has(g.id) && !/🎯 Objectifs/.test(md)) {
      md = /^## .+\n/.test(md) ? md.replace(/^(## .+\n)/, `$1\n${objectives.get(g.id)}\n`) : `${objectives.get(g.id)}\n\n${md}`
    }
    // Titre du cours répété en gras en tête de la leçon (« **CHAPITRE 2 : L'AUTONOMIE …** ») ou
    // bandeau « **🇬🇧 ENGLISH — TERMINALE G2** » : la page affiche déjà le titre.
    // Même chose pour « ## Introduction à la comptabilité … » puis « ## CHAPITRE N° 1 : L'INTRODUCTION A LA
    // COMPTABILITE » + « ANALYTIQUE DE GESTION » (fin du titre passée à la ligne) des polycopiés METPFQE.
    const bare = (s) => letters(s.replace(/^\W*(chapitre|chapter)\s*(n°)?\s*[-–]?\s*[\divxlc]*\s*[:—–-]?\s*/i, '')).normalize('NFD').replace(/\p{M}/gu, '')
    const lt = bare(g.title)
    for (let n = 0; n < 3; n++) {
      const head = /^\s*(?:\*\*([^*\n]+)\*\*|#{1,3}\s+([^\n]+))[ \t]*\n/.exec(md)
      if (!head) break
      const text = head[1] ?? head[2]
      const t = bare(text)
      const same = t.length > 5 && lt.length > 5 && (t === lt || t.includes(lt) || lt.includes(t) || lt.includes(t.replace(/^l/, '')))
      if (/ENGLISH\s+—\s+TERMINALE/i.test(text) || same || (head[2] && /^chapitre\s*(n°)?\s*[-–]?\s*[\divxlc]+\b/i.test(text) && lt.startsWith(t.slice(0, 8)))) {
        md = md.slice(head[0].length).replace(/^\s+/, '')
        // suite du titre en capitales sur la ligne suivante
        const cont = /^([A-ZÀ-Ý' ’-]{4,60})\n/.exec(md)
        const first = cont && letters(cont[1].split(/\s+/)[0]).normalize('NFD').replace(/\p{M}/gu, '')
        if (cont && first.length > 3 && lt.includes(first)) md = md.slice(cont[0].length).replace(/^\s+/, '')
      } else break
    }
    for (const [a, b] of spec[k] ?? []) {
      const found = a instanceof RegExp ? a.test(md) : md.includes(a)
      if (!found) throw new Error(`${k} (${g.title}) : texte introuvable → ${String(a).slice(0, 70)}`)
      md = md.replace(a, b)
    }
    // specs/<lot>/<id8>.md : leçon réécrite à la main (passages illisibles de l'original,
    // erreurs de fond) ; elle remplace le texte, sans contrôle des lettres.
    const manual = join(__dirname, 'specs', lot, `${k}.md`)
    if (existsSync(manual)) md = readFileSync(manual, 'utf8')
    const reference = md // après corrections volontaires
    // __keep : texte déjà propre, on n'applique que la spec (images, corrections)
    // __keepAll : relecture d'un lot déjà publié (seule la passe mobile s'applique)
    if (!spec.__keepAll && !(spec.__keep ?? []).includes(k) && !existsSync(manual)) md = restructure(md, { english: /anglais/i.test(g.members[0].subject) })
    if (!sameWords(reference, md)) {
      bad++
      const A = letters(reference), B = letters(md)
      let i = 0; while (i < A.length && A[i] === B[i]) i++
      console.log(`✗ ${k} ${g.title} : texte modifié vers « …${A.slice(Math.max(0, i - 30), i + 30)} » / « …${B.slice(Math.max(0, i - 30), i + 30)} »`)
    }
    // toute formule du résultat doit exister telle quelle dans le texte d'origine
    const spans = (s) => (s.replace(/\$\$[\s\S]*?\$\$/g, ' ').match(/(?<!\$)\$(?!\$)[^$\n]{1,300}?\$(?!\$)/g) || []).map((x) => x.replace(/\\text\{([^{}]*)\}/g, '$1').replace(/\\,/g, '').replace(/\\times\b/g, 'x').replace(/\s+/g, ''))
    const known = new Set(spans(reference))
    const odd = spans(md).filter((x) => !known.has(x))
    if (odd.length) { bad++; console.log(`✗ ${k} ${g.title} : formule(s) inattendue(s) → ${odd.slice(0, 2).join(' | ')}`) }
    md = md.replace(/\{\{img:([\w-]+)\}\}/g, (_, key) => imageBlock(key))
    // même critère que l'appli (hasMath) : une leçon avec formules passe par MathLessonView,
    // qui sait tout afficher ; les autres passent par LessonContent
    if (!/\$[^$\n]+\$|\$\$|^[ \t]*\$[ \t]*$/m.test(md)) md = mobileSafe(md, { english: /anglais/i.test(g.members[0].subject) })
    writeRetry(join(__dirname, 'lecons', lot, `${k}.md`), md)
    const heads = md.split('\n').filter((x) => /^#{2,6} /.test(x))
    console.log(`${k} ${g.members.length}× ${g.title.slice(0, 60)} — ${g.content.length} → ${md.length} car., ${heads.length} titres, ${(md.match(/^\*\*[^*]+ :\*\*/gm) || []).length} intitulés, ${(md.match(/!\[/g) || []).length} images`)
  }
  if (bad) throw new Error(`${bad} texte(s) dont le fond a changé : corriger avant de publier.`)
} else if (cmd === 'publish') {
  const groups = oldest()
  const specFile = join(__dirname, 'specs', `${lot}.mjs`)
  const skip = existsSync(specFile) ? (await import(pathToFileURL(specFile).href)).default.__skip ?? [] : []
  const chapters = new Set()
  for (const g of groups) {
    const k = g.id.slice(0, 8)
    if (rest.length && !rest.includes(k)) continue
    if (skip.includes(k)) continue
    const f = join(__dirname, 'lecons', lot, `${k}.md`)
    if (!existsSync(f)) continue
    const content = readFileSync(f, 'utf8')
    for (const m of g.members) {
      // ne jamais écraser une leçon modifiée depuis la sauvegarde (console admin, autre session)
      const [now] = await get(`lessons?id=eq.${m.id}&select=content`)
      if ((now?.content ?? '') !== g.content && now?.content !== content) { console.log(`! ${m.id.slice(0, 8)} modifiée depuis l'export : ignorée`); continue }
      if (now?.content === content) continue
      const r = await fetch(`${URL}/rest/v1/lessons?id=eq.${m.id}`, { method: 'PATCH', headers: { ...H, Prefer: 'return=minimal' }, body: JSON.stringify({ content }) })
      if (!r.ok) throw new Error(`${m.id} -> ${r.status} ${await r.text()}`)
      chapters.add(m.chapter_id)
    }
    console.log(`${k} publié (${g.members.length} leçon(s) : ${[...new Set(g.members.map((m) => m.level))].join(', ')})`)
  }
  for (const ch of chapters) {
    const r = await fetch(`${URL}/rest/v1/rpc/sync_chapter_copies`, { method: 'POST', headers: H, body: JSON.stringify({ p_chapter: ch }) })
    if (!r.ok) throw new Error(`synchro ${ch} -> ${r.status} ${await r.text()}`)
    const n = await r.text()
    if (n !== '0') console.log(`chapitre ${ch.slice(0, 8)} : ${n} copie(s) synchronisée(s)`)
  }
}
