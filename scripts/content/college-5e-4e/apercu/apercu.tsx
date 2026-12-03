/**
 * Aperçu local des cours de 5e/4e, rendus avec le vrai MarkdownRenderer du site.
 * Regroupé par esbuild (voir apercu/README dans build-apercu.sh), écrit apercu/site/.
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { MarkdownRenderer } from '../../../../apps/web/src/components/markdown-renderer'
import { buildAll } from '../build.mjs'
import { readFileSync, writeFileSync, mkdirSync } from 'fs'
import { join } from 'path'

const ROOT = process.argv[2]
const OUT = join(ROOT, 'scripts/content/college-5e-4e/apercu/site')
mkdirSync(OUT, { recursive: true })
const css = ['globals.css', 'callouts.css'].map((f) => readFileSync(join(ROOT, 'apps/web/src/app', f), 'utf8')).join('\n').replace(/@import[^;]*;/g, '')
const head = (title: string) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<script src="https://cdn.tailwindcss.com/3.4.1"></script><style type="text/tailwindcss">${css}</style>
<style>body{background:#f8fafc;font-family:Arial,Helvetica,sans-serif}.wrap{max-width:820px;margin:0 auto;padding:16px}.card{background:#fff;border-radius:14px;padding:20px;box-shadow:0 1px 3px #0001;margin-bottom:16px}
.nav a{color:#0F8F4F;text-decoration:none}.ex{border:1px solid #e5e7eb;border-radius:10px;padding:12px 14px;margin:10px 0}.ex summary{cursor:pointer;color:#2563eb;font-weight:bold;margin-top:8px}
.md-content img{max-width:100%;height:auto;border-radius:8px}</style></head><body><div class="wrap">`
const md = (s: string) => renderToStaticMarkup(<MarkdownRenderer content={s} prose />)
const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const all = buildAll({ strict: true })
let index = head('Cours 5e et 4e — aperçu') + '<div class="card"><h1 style="font-size:26px;font-weight:bold">Cours de 5e et 4e — aperçu</h1><p style="color:#6b7280">Rendu avec le moteur d\'affichage du site Cognix. Les classes sont encore fermées aux élèves.</p></div>'
for (const classe of ['5e', '4e']) {
  index += `<div class="card"><h2 style="font-size:22px;font-weight:bold;color:#0F8F4F">${classe}</h2>`
  for (const s of all.filter((x) => x.classe === classe)) {
    index += `<h3 style="font-size:18px;font-weight:bold;margin-top:14px">${s.subject}</h3><ol style="margin-left:22px;list-style:decimal">`
    s.chapters.forEach((ch, i) => {
      const file = `${classe}-${slug(s.subject)}-${String(i + 1).padStart(2, '0')}.html`
      const prev = i > 0 ? `${classe}-${slug(s.subject)}-${String(i).padStart(2, '0')}.html` : null
      const next = i < s.chapters.length - 1 ? `${classe}-${slug(s.subject)}-${String(i + 2).padStart(2, '0')}.html` : null
      index += `<li class="nav"><a href="${file}">${ch.title}</a>${ch.devoir ? ' <small style="color:#ea7a1f">(devoir)</small>' : ''}</li>`
      const nav = `<p class="nav"><a href="index.html">← Sommaire</a> · ${classe} · ${s.subject}${prev ? ` · <a href="${prev}">‹ précédent</a>` : ''}${next ? ` · <a href="${next}">suivant ›</a>` : ''}</p>`
      const exos = ch.exercises.map((e) => `<div class="ex"><b>${e.title}</b>${md(e.statement)}<details><summary>Voir le corrigé</summary>${md(e.solution)}</details></div>`).join('')
      writeFileSync(join(OUT, file), head(ch.title) + nav + `<div class="card"><h1 style="font-size:24px;font-weight:bold;margin-bottom:12px">${ch.title}</h1>${md(ch.course)}</div><div class="card"><h2 style="font-size:20px;font-weight:bold">Exercices (${ch.exercises.length})</h2>${exos}</div>` + nav + '</div></body></html>')
    })
    index += '</ol>'
  }
  index += '</div>'
}
writeFileSync(join(OUT, 'index.html'), index + '</div></body></html>')
console.log(`Aperçu écrit dans ${OUT}`)
