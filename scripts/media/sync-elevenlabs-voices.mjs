/**
 * Vérifie les voix du Studio (table media_voices) contre le compte ElevenLabs
 * et renseigne l'extrait d'écoute (sample_url ← preview_url de l'API).
 *
 *   node scripts/media/sync-elevenlabs-voices.mjs          → rapport seul
 *   node scripts/media/sync-elevenlabs-voices.mjs --apply  → écrit sample_url
 *
 * Lit NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY et ELEVENLABS_API_KEY
 * dans apps/web/.env.local. Une voix introuvable est signalée, jamais modifiée :
 * corriger son provider_voice_id à la main (ou la désactiver : is_active=false).
 */
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const env = Object.fromEntries(
  readFileSync(join(__dirname, '..', '..', 'apps', 'web', '.env.local'), 'utf-8')
    .split(/\r?\n/).filter((l) => l && !l.startsWith('#') && l.includes('='))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')] }),
)
const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL
const SERVICE = env.SUPABASE_SERVICE_ROLE_KEY
const XI = env.ELEVENLABS_API_KEY
if (!SUPABASE_URL || !SERVICE || !XI) {
  console.error('NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY ou ELEVENLABS_API_KEY manquant dans apps/web/.env.local')
  process.exit(1)
}
const apply = process.argv.includes('--apply')
const rest = (path, init = {}) => fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
  ...init, headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) },
})

const voices = await (await rest('media_voices?select=id,label,provider_voice_id,sample_url,is_active&order=order_index')).json()
let ok = 0
for (const v of voices) {
  const res = await fetch(`https://api.elevenlabs.io/v1/voices/${encodeURIComponent(v.provider_voice_id)}`, { headers: { 'xi-api-key': XI } })
  if (!res.ok) {
    console.log(`✗ ${v.id} (${v.label}) : voix ${v.provider_voice_id} introuvable (${res.status})`)
    continue
  }
  const info = await res.json()
  ok++
  const preview = info.preview_url ?? null
  console.log(`✓ ${v.id} (${v.label}) → « ${info.name} », extrait : ${preview ? 'oui' : 'non'}${v.is_active ? '' : ' [inactive]'}`)
  if (apply && preview && preview !== v.sample_url) {
    const up = await rest(`media_voices?id=eq.${encodeURIComponent(v.id)}`, { method: 'PATCH', body: JSON.stringify({ sample_url: preview }) })
    console.log(up.ok ? '    sample_url mis à jour' : `    échec de la mise à jour (${up.status})`)
  }
}
console.log(`\n${ok}/${voices.length} voix trouvées chez ElevenLabs.${apply ? '' : ' (rapport seul : ajouter --apply pour écrire les extraits)'}`)
