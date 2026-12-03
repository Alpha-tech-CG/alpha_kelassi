import { parseFile } from './parse.mjs'
const [c, f] = process.argv.slice(2)
for (const ch of parseFile(c, f).filter((x) => x.kind === 'lecon')) console.log(`\n=== ${c} ${ch.num} ${ch.name}\n${ch.observe ? '[OBS] ' + ch.observe + '\n' : ''}${ch.retiens}`)
