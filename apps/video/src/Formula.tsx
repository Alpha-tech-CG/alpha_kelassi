import katex from 'katex'
import 'katex/dist/katex.min.css'

/** Formule LaTeX affichée (jamais lue : la voix lit la narration en toutes lettres). */
export function Formula({ latex, size, color }: { latex: string; size: number; color: string }) {
  const html = katex.renderToString(latex, { throwOnError: false, displayMode: true, output: 'html', strict: 'ignore' })
  return <div style={{ fontSize: size, color }} dangerouslySetInnerHTML={{ __html: html }} />
}
