#!/usr/bin/env node
// Publication en une commande : site web + mise à jour OTA de l'appli.
//
//   pnpm release                      site + OTA (production et preview)
//   pnpm release --web                site seulement
//   pnpm release --ota                OTA seulement
//   pnpm release --build              lance les builds Android EAS (APK preview + AAB production)
//   pnpm release --message "…"        texte de la mise à jour OTA (sinon : dernier commit)
//   pnpm release --from D:/cx-ota-groupes   OTA publiée depuis une autre copie du dépôt
//   pnpm release --dry-run            montre ce qui serait fait, sans rien publier
//
// Garde-fou OTA : une mise à jour n'atteint que les applis dont le code natif est
// identique (même « empreinte » / runtime). Le script calcule l'empreinte de la
// copie publiée et la compare aux builds EAS terminés : s'il n'y a aucun build
// correspondant (module natif ajouté, version changée…), il refuse de publier
// (personne ne la recevrait) et explique quoi faire.
//
// Le site est déployé depuis un export propre du dernier commit (git archive) :
// les fichiers non commités ne partent jamais en production.

import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const VERCEL = { projectId: 'prj_h3UXAdmOHyUiGPIs9AOBRC3x8iaI', orgId: 'team_MNFI5ZEtGyLXkFPPVAgX0vuQ', scope: 'mastefox2742s-projects' }
const SITES = ['https://cognixlearning.com', 'https://alpha-kelassi-web.vercel.app']
const OTA_CHANNELS = ['production', 'preview']

// ── Arguments ────────────────────────────────────────────────────────────────
const args = process.argv.slice(2)
const has = (f) => args.includes(f)
const val = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined }
const dryRun = has('--dry-run')
const onlyWeb = has('--web'), onlyOta = has('--ota'), doBuild = has('--build')
const doWeb = onlyWeb || (!onlyOta && !doBuild)
const doOta = onlyOta || (!onlyWeb && !doBuild)
const otaRoot = val('--from') ? resolve(val('--from')) : ROOT

// ── Utilitaires ──────────────────────────────────────────────────────────────
const step = (t) => console.log(`\n\x1b[1m▶ ${t}\x1b[0m`)
const ok = (t) => console.log(`  \x1b[32m✔\x1b[0m ${t}`)
const warn = (t) => console.log(`  \x1b[33m!\x1b[0m ${t}`)
function fail(t) { console.error(`\n\x1b[31m✖ ${t}\x1b[0m`); process.exit(1) }

function sh(cmd, cmdArgs, opts = {}) {
  return execFileSync(cmd, cmdArgs, { encoding: 'utf8', shell: process.platform === 'win32', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024, ...opts }).trim()
}
function run(cmd, cmdArgs, opts = {}) {
  console.log(`  $ ${cmd} ${cmdArgs.join(' ')}`)
  if (dryRun) return
  const r = spawnSync(cmd, cmdArgs, { stdio: 'inherit', shell: process.platform === 'win32', ...opts })
  if (r.status !== 0) fail(`La commande a échoué : ${cmd} ${cmdArgs.join(' ')}`)
}
const git = (a, cwd = ROOT) => sh('git', a, { cwd })

// ── 0. État du dépôt ─────────────────────────────────────────────────────────
step('Vérification du dépôt')
const head = git(['rev-parse', '--short', 'HEAD'])
const branch = git(['rev-parse', '--abbrev-ref', 'HEAD'])
ok(`Branche ${branch}, commit ${head} : ${git(['log', '-1', '--format=%s'])}`)
const dirty = git(['status', '--porcelain', '--', 'apps', 'packages', 'supabase']).split('\n').filter((l) => l && !l.startsWith('??') && !l.includes('tsconfig.tsbuildinfo'))
if (dirty.length) warn(`${dirty.length} fichier(s) modifié(s) non commité(s) : ils ne partiront PAS (seul le dernier commit est publié).`)
try {
  const ahead = git(['rev-list', '--count', `alphatech/${branch}..HEAD`])
  if (Number(ahead) > 0) warn(`${ahead} commit(s) pas encore poussé(s) sur GitHub (git push alphatech ${branch}).`)
} catch { /* pas de branche distante : rien à signaler */ }

// ── 1. Site web ──────────────────────────────────────────────────────────────
if (doWeb) {
  step(`Site web : déploiement du commit ${head} en production`)
  const dir = mkdtempSync(join(tmpdir(), `cognix-deploy-${head}-`))
  try {
    if (!dryRun) {
      // git archive | tar -x, sans dépendre d'un shell POSIX.
      // Chemin relatif + cwd : le tar de Git for Windows lit « C:… » comme un serveur distant.
      const tar = join(dir, 'export.tar')
      execFileSync('git', ['archive', '--format=tar', '-o', tar, 'HEAD'], { cwd: ROOT })
      execFileSync('tar', ['-xf', 'export.tar'], { cwd: dir })
      rmSync(tar, { force: true })
      mkdirSync(join(dir, '.vercel'), { recursive: true })
      writeFileSync(join(dir, '.vercel', 'project.json'), JSON.stringify({ projectId: VERCEL.projectId, orgId: VERCEL.orgId }))
    }
    // --archive=tgz : obligatoire (le monorepo dépasse 15 000 fichiers).
    run('vercel', ['--prod', '--yes', '--archive=tgz', '--scope', VERCEL.scope], { cwd: dir })
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
  if (!dryRun) {
    for (const url of SITES) {
      const r = await fetch(url, { redirect: 'manual' }).catch(() => null)
      r && r.status < 500 ? ok(`${url} répond (${r.status})`) : warn(`${url} ne répond pas correctement (${r?.status ?? 'erreur réseau'})`)
    }
  }
}

// ── 2. Builds EAS (changement natif) ─────────────────────────────────────────
if (doBuild) {
  step('Builds Android EAS (APK de test + AAB Play Store)')
  const mobile = join(ROOT, 'apps', 'mobile')
  run('npx', ['eas-cli', 'build', '--platform', 'android', '--profile', 'preview', '--non-interactive', '--no-wait'], { cwd: mobile })
  run('npx', ['eas-cli', 'build', '--platform', 'android', '--profile', 'production', '--non-interactive', '--no-wait'], { cwd: mobile })
  ok('Builds lancés : suis-les sur expo.dev. Une fois installés, les OTA suivantes les viseront automatiquement.')
}

// ── 3. Mise à jour OTA ───────────────────────────────────────────────────────
if (doOta) {
  const mobile = join(otaRoot, 'apps', 'mobile')
  if (!existsSync(mobile)) fail(`Dossier introuvable : ${mobile}`)
  step(`Mise à jour OTA depuis ${otaRoot === ROOT ? 'ce dépôt' : otaRoot}`)

  const fingerprint = JSON.parse(sh('npx', ['expo-updates', 'fingerprint:generate', '--platform', 'android'], { cwd: mobile })).hash
  ok(`Empreinte du code natif : ${fingerprint.slice(0, 8)}`)

  const builds = JSON.parse(sh('npx', ['eas-cli', 'build:list', '--platform', 'android', '--status', 'finished', '--limit', '30', '--non-interactive', '--json'], { cwd: mobile }))
  const matching = builds.filter((b) => b.runtimeVersion === fingerprint)
  if (!matching.length) {
    const known = [...new Map(builds.map((b) => [b.runtimeVersion, b])).values()].slice(0, 4)
      .map((b) => `${b.appVersion} (versionCode ${b.appBuildVersion}) → ${String(b.runtimeVersion).slice(0, 8)}`).join('\n    ')
    fail(
      `Aucun build installé n'a ce code natif : une OTA publiée d'ici n'atteindrait personne.\n` +
      `  Builds existants :\n    ${known}\n` +
      `  Que faire :\n` +
      `    • nouvelle version native → pnpm release --build, puis installer / publier l'AAB ;\n` +
      `    • corriger la version déjà installée → pnpm release --ota --from <copie du dépôt au commit de ce build>.`,
    )
  }
  const channels = OTA_CHANNELS.filter((c) => matching.some((b) => b.channel === c))
  for (const b of matching.filter((x, i, a) => a.findIndex((y) => y.channel === x.channel) === i)) {
    ok(`Vise ${b.appVersion} (versionCode ${b.appBuildVersion}) sur le canal ${b.channel}`)
  }
  const raw = (val('--message') ?? git(['log', '-1', '--format=%s'], otaRoot)).replace(/"/g, "'")
  const message = process.platform === 'win32' ? `"${raw}"` : raw   // shell Windows : guillemets nécessaires
  for (const ch of channels) {
    run('npx', ['eas-cli', 'update', '--branch', ch, '--message', message, '--non-interactive'], { cwd: mobile })
  }
  ok('Les applis concernées s\'actualisent à la prochaine ouverture (écran « Mise à jour de Cognix… »).')
}

console.log(`\n\x1b[32m${dryRun ? 'Simulation terminée (rien n\'a été publié).' : 'Publication terminée.'}\x1b[0m`)
