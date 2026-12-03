// Petit serveur statique pour l'aperçu : node serve.mjs [port]
import { createServer } from 'http'
import { readFile } from 'fs/promises'
import { join, normalize } from 'path'
import { fileURLToPath } from 'url'
const dir = join(fileURLToPath(new URL('.', import.meta.url)), 'site')
const port = Number(process.argv[2] ?? 4321)
createServer(async (req, res) => {
  const p = normalize(decodeURIComponent((req.url ?? '/').split('?')[0])).replace(/^([/\\])+/, '') || 'index.html'
  try {
    const body = await readFile(join(dir, p.includes('..') ? 'index.html' : p))
    res.writeHead(200, { 'Content-Type': p.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream' }).end(body)
  } catch { res.writeHead(404).end('introuvable') }
}).listen(port, () => console.log(`Aperçu sur http://localhost:${port}`))
