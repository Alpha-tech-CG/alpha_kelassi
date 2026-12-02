/**
 * Exporte les leçons de Chimie Tle C (original ; la Tle D en est une copie liée)
 * vers des fichiers .md éditables + une sauvegarde JSON horodatée (C et D).
 * Usage : node scripts/content/chimie-tle/export.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const env = Object.fromEntries(readFileSync(join(__dirname, '..', '..', '..', 'apps', 'web', '.env.local'), 'utf-8').split('\n').filter(l => l.includes('=') && !l.startsWith('#')).map(l => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] }))
const URL = env.NEXT_PUBLIC_SUPABASE_URL, KEY = env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: KEY, Authorization: `Bearer ${KEY}` }
const get = async (p) => { const r = await fetch(`${URL}/rest/v1/${p}`, { headers: H }); if (!r.ok) throw new Error(`${p} -> ${r.status} ${await r.text()}`); return r.json() }

const subjects = await get(`subjects?name=eq.Chimie&level=in.(bac_c,bac_d)&select=id,level`)
const backup = {}
for (const s of subjects) {
  const chapters = await get(`chapters?subject_id=eq.${s.id}&select=id,title,order_index,source_chapter_id&order=order_index`)
  backup[s.level] = []
  for (const c of chapters) {
    const lessons = await get(`lessons?chapter_id=eq.${c.id}&select=id,title,type,order_index,content,source_id&order=order_index`)
    backup[s.level].push({ ...c, lessons })
    if (s.level === 'bac_c') {
      for (const l of lessons) {
        const f = join(__dirname, 'lecons', `c${c.order_index + 1}-l${l.order_index}.md`)
        mkdirSync(dirname(f), { recursive: true })
        writeFileSync(f, l.content)
        console.log(f.split(/[\/]/).pop(), l.id, l.title)
      }
    }
  }
}
const stamp = new Date().toISOString().replace(/[:.]/g, '-')
writeFileSync(join(__dirname, 'backups', `chimie-tle-cd-${stamp}.json`), JSON.stringify(backup, null, 1))
console.log('backup écrit', stamp)
