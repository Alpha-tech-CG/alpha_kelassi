/**
 * Préproduction de la bibliothèque du Studio, pilotée depuis le PC : appelle
 * la passe du Studio en production toutes les N secondes. Chaque passe relance
 * les productions en cours et lance les podcasts manquants (dans la limite du
 * jour réglée sur Vercel : MEDIA_LIBRARY_DAILY_LIMIT).
 *
 *   node scripts/media/library-fill.mjs [--every 60] [--batch 5] [--max-minutes 120]
 *
 * Lit CRON_SECRET dans apps/web/.env.local (même valeur que sur Vercel).
 * S'arrête tout seul quand tout le programme est produit ou que la limite du
 * jour est atteinte et que plus rien ne tourne.
 */
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const env = Object.fromEntries(
  readFileSync(join(root, 'apps', 'web', '.env.local'), 'utf-8').split(/\r?\n/)
    .filter((l) => l && !l.startsWith('#') && l.includes('='))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')] }),
)
const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i > -1 ? Number(process.argv[i + 1]) : fallback }
const every = arg('every', 60)
const batch = arg('batch', 5)
const maxMinutes = arg('max-minutes', 120)
const base = env.STUDIO_BASE_URL || 'https://alpha-kelassi-web.vercel.app'
if (!env.CRON_SECRET) { console.error('CRON_SECRET manquant dans apps/web/.env.local'); process.exit(1) }

const until = Date.now() + maxMinutes * 60_000
let idle = 0
while (Date.now() < until) {
  const res = await fetch(`${base}/api/cron/media-generations?batch=${batch}`, { headers: { Authorization: `Bearer ${env.CRON_SECRET}` } })
  const json = await res.json().catch(() => ({}))
  const lib = json.library ?? {}
  console.log(`${new Date().toLocaleTimeString('fr-FR')}  relancées ${json.resumed ?? '?'}  lancées ${lib.created ?? 0}  aujourd'hui ${lib.startedToday ?? '?'}/${lib.dailyLimit ?? '?'}${lib.enabled === false ? '  (préproduction désactivée)' : ''}`)
  if (!res.ok) { console.error('Réponse', res.status, JSON.stringify(json).slice(0, 200)); break }
  if (lib.enabled === false) break
  idle = (json.resumed ?? 0) === 0 && (lib.created ?? 0) === 0 ? idle + 1 : 0
  if (idle >= 3) { console.log(lib.done ? 'Tout le programme est produit.' : 'Limite du jour atteinte et plus rien ne tourne : à demain.'); break }
  await new Promise((r) => setTimeout(r, every * 1000))
}
