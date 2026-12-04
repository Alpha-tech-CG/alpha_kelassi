import type { CSSProperties, ReactNode } from 'react'
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion'
import type { RenderScene } from '@alpha-kelassi/types'
import { entrance, revealFrame, revealFrameFromWords, useLayout } from '../anim'
import { Formula } from '../Formula'
import type { Theme } from '../theme'

/**
 * Un composant par type de scène (SCENE_VISUAL_TYPES). La forme de
 * `visualData` est garantie par la validation Zod du serveur
 * (apps/web/src/lib/media/script-schema.ts).
 */

export interface VisualProps {
  scene: RenderScene
  theme: Theme
  durationInFrames: number
}

const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback)
const list = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])

function Card({ theme, children, style }: { theme: Theme; children: ReactNode; style?: CSSProperties }) {
  const { u } = useLayout()
  return (
    <div style={{
      background: theme.surface, border: theme.border, borderRadius: theme.radius * u, boxShadow: theme.shadow,
      padding: `${40 * u}px ${48 * u}px`, ...style,
    }}>{children}</div>
  )
}

/** Moments d'apparition des éléments d'une liste, calés sur la voix si possible. */
function useReveals(items: string[], scene: RenderScene, durationInFrames: number): number[] {
  const { fps } = useVideoConfig()
  let after = 0
  return items.map((text, i) => {
    const f = revealFrameFromWords(text, scene.words, revealFrame(i, items.length, durationInFrames, fps), fps, after)
    after = f + 6
    return f
  })
}

function Teacher({ scene, theme }: VisualProps) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const { u } = useLayout()
  const phrase = str(scene.visualData['keyPhrase'], scene.title)
  // Petit « professeur » stylisé : une bulle qui parle au rythme de la voix.
  const talking = scene.words.some((w) => frame / fps >= w.start && frame / fps <= w.end)
  const mouth = talking ? 10 + 8 * Math.abs(Math.sin(frame / 2.2)) : 4
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 50 * u }}>
      <svg width={260 * u} height={260 * u} viewBox="0 0 260 260" style={entrance(frame, fps, 'pop', 0, u)}>
        <circle cx="130" cy="130" r="120" fill={theme.accent} opacity="0.15" />
        <circle cx="130" cy="115" r="62" fill={theme.surface} stroke={theme.ink} strokeWidth="7" />
        <circle cx="108" cy="105" r="8" fill={theme.ink} />
        <circle cx="152" cy="105" r="8" fill={theme.ink} />
        <ellipse cx="130" cy="140" rx="18" ry={mouth / 2} fill={theme.ink} />
        <path d="M60 235 Q130 175 200 235" fill={theme.accent} stroke={theme.ink} strokeWidth="7" />
      </svg>
      <div style={{ ...entrance(frame, fps, scene.animation, 8, u), fontFamily: theme.font, fontSize: 68 * u, fontWeight: 700, color: theme.ink, textAlign: 'center', lineHeight: 1.2, maxWidth: '85%' }}>
        {phrase}
      </div>
    </div>
  )
}

function Bullets({ scene, theme, durationInFrames }: VisualProps) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const { u } = useLayout()
  const items = list(scene.visualData['items'])
  const reveals = useReveals(items, scene, durationInFrames)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 26 * u, width: '100%' }}>
      {items.map((item, i) => (
        <div key={i} style={{ ...entrance(frame, fps, scene.animation === 'fade' ? 'slide_up' : scene.animation, reveals[i], u), display: 'flex', alignItems: 'flex-start', gap: 24 * u }}>
          <div style={{ flexShrink: 0, width: 54 * u, height: 54 * u, borderRadius: 999, background: theme.accent, color: '#fff', fontFamily: theme.font, fontWeight: 700, fontSize: 30 * u, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{i + 1}</div>
          <div style={{ fontFamily: theme.bodyFont, fontSize: 46 * u, color: theme.ink, lineHeight: 1.3 }}>{item}</div>
        </div>
      ))}
    </div>
  )
}

function Code({ scene, theme }: VisualProps) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const { u } = useLayout()
  const code = str(scene.visualData['code'])
  const lines = code.split('\n')
  // Les lignes s'écrivent une à une.
  const shown = Math.floor(interpolate(frame, [0.3 * fps, 0.3 * fps + lines.length * 0.5 * fps], [0, lines.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  return (
    <div style={{ ...entrance(frame, fps, 'zoom', 0, u), width: '100%', background: '#0F172A', borderRadius: 20 * u, padding: 40 * u, boxShadow: theme.shadow }}>
      <div style={{ fontFamily: 'monospace', color: '#93C5FD', fontSize: 24 * u, marginBottom: 16 * u }}>{str(scene.visualData['language'], 'code')}</div>
      <pre style={{ margin: 0, fontFamily: 'Menlo, Consolas, monospace', fontSize: 34 * u, lineHeight: 1.45, color: '#E2E8F0', whiteSpace: 'pre-wrap' }}>
        {lines.slice(0, Math.max(1, shown)).join('\n')}
      </pre>
    </div>
  )
}

function Diagram({ scene, theme, durationInFrames }: VisualProps) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const { u, portrait } = useLayout()
  const items = list(scene.visualData['items'])
  const layout = str(scene.visualData['layout'], 'flow')
  const reveals = useReveals(items, scene, durationInFrames)
  const box = (text: string, i: number, extra: CSSProperties = {}) => (
    <div key={i} style={{ ...entrance(frame, fps, 'pop', reveals[i], u), background: theme.surface, border: theme.border, borderRadius: theme.radius * u, boxShadow: theme.shadow, padding: `${28 * u}px ${32 * u}px`, fontFamily: theme.font, fontSize: (portrait ? 50 : 40) * u, color: theme.ink, textAlign: 'center', boxSizing: 'border-box', ...extra }}>{text}</div>
  )
  const arrow = (i: number, vertical: boolean) => (
    <div key={`a${i}`} style={{ ...entrance(frame, fps, 'fade', reveals[i + 1], u), color: theme.accent, fontSize: 60 * u, fontWeight: 700, lineHeight: 1 }}>{vertical ? '↓' : '→'}</div>
  )

  if (layout === 'compare') {
    const half = Math.ceil(items.length / 2)
    const cols = [items.slice(0, half), items.slice(half)]
    return (
      <div style={{ display: 'flex', flexDirection: portrait ? 'column' : 'row', gap: 40 * u, width: '100%' }}>
        {cols.map((col, c) => (
          <div key={c} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 20 * u, borderTop: `${10 * u}px solid ${c ? theme.accent2 : theme.accent}`, paddingTop: 20 * u }}>
            {col.map((t, j) => box(t, c * half + j))}
          </div>
        ))}
      </div>
    )
  }

  if (layout === 'cycle') {
    const n = items.length
    const r = (portrait ? 330 : 300) * u
    const size = 2 * r + 300 * u
    const turn = interpolate(frame, [0, durationInFrames], [0, 30])
    return (
      <div style={{ position: 'relative', width: size, height: size }}>
        <div style={{ position: 'absolute', left: size / 2 - r, top: size / 2 - r, width: 2 * r, height: 2 * r, borderRadius: '50%', border: `${6 * u}px dashed ${theme.accent}`, opacity: 0.5, transform: `rotate(${turn}deg)` }} />
        {items.map((t, i) => {
          const a = (2 * Math.PI * i) / n - Math.PI / 2
          return (
            <div key={i} style={{ position: 'absolute', left: size / 2 + r * Math.cos(a), top: size / 2 + r * Math.sin(a), transform: 'translate(-50%, -50%)', width: 280 * u }}>
              {box(t, i)}
            </div>
          )
        })}
      </div>
    )
  }

  // flow : étapes à la suite.
  const vertical = portrait || items.length > 4
  return (
    <div style={{ display: 'flex', flexDirection: vertical ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', gap: 18 * u, width: '100%' }}>
      {items.flatMap((t, i) => {
        const b = box(t, i, vertical ? { width: portrait ? '80%' : '60%' } : { flex: 1 })
        return i < items.length - 1 ? [b, arrow(i, vertical)] : [b]
      })}
    </div>
  )
}

function Quiz({ scene, theme, durationInFrames }: VisualProps) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const { u } = useLayout()
  const choices = list(scene.visualData['choices'])
  const correct = Number(scene.visualData['correctIndex'] ?? 0)
  // La bonne réponse est montrée sur le dernier tiers de la scène.
  const revealAt = Math.round(durationInFrames * 0.66)
  const revealed = frame >= revealAt
  const countdown = Math.max(0, Math.ceil((revealAt - frame) / fps))
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 * u, width: '100%' }}>
      <div style={{ ...entrance(frame, fps, 'slide_up', 0, u), fontFamily: theme.font, fontSize: 52 * u, fontWeight: 700, color: theme.ink, lineHeight: 1.25 }}>
        {str(scene.visualData['question'])}
      </div>
      {choices.map((c, i) => {
        const good = revealed && i === correct
        const dim = revealed && i !== correct
        return (
          <div key={i} style={{
            ...entrance(frame, fps, 'pop', 10 + i * 6, u),
            display: 'flex', alignItems: 'center', gap: 22 * u, padding: `${20 * u}px ${28 * u}px`, borderRadius: theme.radius * u,
            border: good ? `${5 * u}px solid ${theme.success}` : theme.border, background: good ? `${theme.success}22` : theme.surface,
            opacity: dim ? 0.45 : undefined, fontFamily: theme.bodyFont, fontSize: 42 * u, color: theme.ink,
          }}>
            <span style={{ fontWeight: 700, color: good ? theme.success : theme.accent }}>{String.fromCharCode(65 + i)}</span>
            <span>{c}</span>
            {good && <span style={{ marginLeft: 'auto', color: theme.success, fontWeight: 700 }}>✓</span>}
          </div>
        )
      })}
      {!revealed && countdown > 0 && (
        <div style={{ alignSelf: 'flex-end', fontFamily: theme.font, fontSize: 40 * u, color: theme.muted }}>Réfléchis… {countdown}</div>
      )}
      {revealed && (
        <div style={{ ...entrance(frame, fps, 'fade', revealAt + 6, u), fontFamily: theme.bodyFont, fontSize: 36 * u, color: theme.muted, lineHeight: 1.35 }}>
          {str(scene.visualData['explanation'])}
        </div>
      )}
    </div>
  )
}

function Definition({ scene, theme }: VisualProps) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const { u } = useLayout()
  const formula = str(scene.visualData['formula'])
  return (
    <Card theme={theme} style={{ ...entrance(frame, fps, 'zoom', 0, u), width: '100%', borderLeft: `${16 * u}px solid ${theme.accent}` }}>
      <div style={{ fontFamily: theme.font, fontSize: 30 * u, letterSpacing: 2 * u, textTransform: 'uppercase', color: theme.accent, fontWeight: 700 }}>Définition</div>
      <div style={{ ...entrance(frame, fps, scene.animation, 6, u), fontFamily: theme.font, fontSize: 64 * u, fontWeight: 700, color: theme.ink, margin: `${12 * u}px 0` }}>
        {str(scene.visualData['term'])}
      </div>
      <div style={{ ...entrance(frame, fps, 'fade', 18, u), fontFamily: theme.bodyFont, fontSize: 44 * u, color: theme.ink, lineHeight: 1.35 }}>
        {str(scene.visualData['definition'])}
      </div>
      {formula && (
        <div style={{ ...entrance(frame, fps, 'pop', 30, u), marginTop: 24 * u }}>
          <Formula latex={formula} size={52 * u} color={theme.ink} />
        </div>
      )}
    </Card>
  )
}

function Example({ scene, theme, durationInFrames }: VisualProps) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const { u } = useLayout()
  const steps = list(scene.visualData['steps'])
  const result = str(scene.visualData['result'])
  const formula = str(scene.visualData['formula'])
  const reveals = useReveals([...steps, result || ' '], scene, durationInFrames)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 * u, width: '100%' }}>
      <Card theme={theme} style={entrance(frame, fps, 'slide_up', 0, u)}>
        <div style={{ fontFamily: theme.font, fontSize: 30 * u, textTransform: 'uppercase', letterSpacing: 2 * u, color: theme.accent2, fontWeight: 700 }}>Exemple</div>
        <div style={{ fontFamily: theme.bodyFont, fontSize: 42 * u, color: theme.ink, lineHeight: 1.35, marginTop: 8 * u }}>{str(scene.visualData['statement'])}</div>
        {formula && <Formula latex={formula} size={46 * u} color={theme.ink} />}
      </Card>
      {steps.map((s, i) => (
        <div key={i} style={{ ...entrance(frame, fps, 'slide_up', reveals[i], u), display: 'flex', gap: 18 * u, fontFamily: theme.bodyFont, fontSize: 38 * u, color: theme.ink, lineHeight: 1.3 }}>
          <span style={{ color: theme.accent, fontWeight: 700 }}>{i + 1}.</span><span>{s}</span>
        </div>
      ))}
      {result && (
        <div style={{ ...entrance(frame, fps, 'pop', reveals[steps.length], u), alignSelf: 'flex-start', background: theme.accent, color: '#fff', borderRadius: theme.radius * u, padding: `${18 * u}px ${30 * u}px`, fontFamily: theme.font, fontSize: 42 * u, fontWeight: 700 }}>
          {result}
        </div>
      )}
    </div>
  )
}

function Recap({ scene, theme, durationInFrames }: VisualProps) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const { u } = useLayout()
  const points = list(scene.visualData['points'])
  const reveals = useReveals(points, scene, durationInFrames)
  return (
    <Card theme={theme} style={{ width: '100%', ...entrance(frame, fps, 'fade', 0, u) }}>
      <div style={{ fontFamily: theme.font, fontSize: 34 * u, textTransform: 'uppercase', letterSpacing: 2 * u, color: theme.accent, fontWeight: 700, marginBottom: 18 * u }}>À retenir</div>
      {points.map((p, i) => (
        <div key={i} style={{ ...entrance(frame, fps, 'write', reveals[i], u), display: 'flex', gap: 20 * u, fontFamily: theme.bodyFont, fontSize: 42 * u, color: theme.ink, lineHeight: 1.3, marginBottom: 16 * u }}>
          <span style={{ color: theme.success, fontWeight: 700 }}>✓</span><span>{p}</span>
        </div>
      ))}
    </Card>
  )
}

const VISUALS: Record<string, (p: VisualProps) => ReactNode> = {
  teacher: Teacher,
  bullet_points: Bullets,
  code: Code,
  diagram: Diagram,
  quiz: Quiz,
  definition: Definition,
  example: Example,
  recap: Recap,
}

export function SceneVisual(props: VisualProps) {
  const V = VISUALS[props.scene.visualType] ?? Teacher
  return <V {...props} />
}
