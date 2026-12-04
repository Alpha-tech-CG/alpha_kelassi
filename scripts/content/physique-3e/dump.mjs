// Exporte l'état actuel de la Physique-Chimie 3e (BEPC) dans dump/ pour relecture.
import { readFileSync, writeFileSync, mkdirSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
const __dirname = dirname(fileURLToPath(import.meta.url))
const env = Object.fromEntries(readFileSync(join(__dirname, '..', '..', '..', 'apps', 'web', '.env.local'), 'utf-8').split(/\r?\n/).filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] }))
const URL = env.NEXT_PUBLIC_SUPABASE_URL, KEY = env.SUPABASE_SERVICE_ROLE_KEY
const sb = async (p) => { const r = await fetch(`${URL}/rest/v1${p}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } }); if (!r.ok) throw new Error(p + ' ' + r.status + await r.text()); return r.json() }
const subs = await sb(`/subjects?level=eq.bepc&select=id,name`)
console.log(subs.map(s=>s.name).join(' | '))
const [s] = subs.filter((x) => /physique/i.test(x.name))
const chs = await sb(`/chapters?subject_id=eq.${s.id}&select=id,title,order_index&order=order_index`)
const lss = await sb(`/lessons?chapter_id=in.(${chs.map((c) => c.id).join(',')})&select=id,chapter_id,type,title,order_index,content&order=order_index`)
const exs = await sb(`/exercises?chapter_id=in.(${chs.map((c) => c.id).join(',')})&deleted_at=is.null&select=id,chapter_id,title`)
mkdirSync(join(__dirname, 'dump'), { recursive: true })
for (const c of chs) {
  const ls = lss.filter((l) => l.chapter_id === c.id)
  const ex = exs.filter((e) => e.chapter_id === c.id)
  const imgs = ls.reduce((n, l) => n + ((l.content ?? '').match(/!\[/g) ?? []).length, 0)
  console.log(`[${c.order_index}] ${c.title} — ${ls.length} leçons (${ls.map(l=>l.type).join(',')}), ${imgs} images, ${ex.length} exos, ${ls.reduce((n,l)=>n+(l.content??'').length,0)}c`)
  writeFileSync(join(__dirname, 'dump', `${String(c.order_index).padStart(2, '0')}.md`), `<!-- chapter: ${c.title} -->\n` + ls.map((l) => `\n\n=== LESSON ${l.type} « ${l.title} » ===\n\n${l.content}`).join(''))
}
console.log('subject', s.id)
