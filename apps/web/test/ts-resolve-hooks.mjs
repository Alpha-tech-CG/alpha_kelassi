/**
 * Crochets de résolution pour `node --test` (TS natif, sans bundler).
 *
 * Node ne sait pas résoudre ce que Next et tsc acceptent :
 *   - l'alias `@/…` (→ apps/web/src/…) ;
 *   - les imports relatifs sans extension (`./levels`), notamment dans le
 *     barrel `@alpha-kelassi/types`.
 * On essaie d'abord la résolution normale ; en cas d'échec, on ajoute `.ts`,
 * `.tsx` ou `/index.ts`. Chargé par test/register.mjs.
 */
import { statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const SRC = new URL('../src/', import.meta.url)
const EXTENSIONS = ['.ts', '.tsx', '/index.ts']

function isFile(url) {
  try { return statSync(fileURLToPath(url)).isFile() } catch { return false }
}

async function resolveWithExtensions(href, context, nextResolve, original) {
  if (isFile(href)) return nextResolve(href, context)
  for (const ext of EXTENSIONS) {
    const candidate = href + ext
    if (isFile(candidate)) return nextResolve(candidate, context)
  }
  throw original ?? new Error(`Module introuvable : ${href}`)
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('@/')) {
    return resolveWithExtensions(new URL(specifier.slice(2), SRC).href, context, nextResolve)
  }
  try {
    return await nextResolve(specifier, context)
  } catch (err) {
    const relative = specifier.startsWith('./') || specifier.startsWith('../')
    if (!relative || !context.parentURL || err?.code !== 'ERR_MODULE_NOT_FOUND') throw err
    return resolveWithExtensions(new URL(specifier, context.parentURL).href, context, nextResolve, err)
  }
}
