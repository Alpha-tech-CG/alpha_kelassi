import { AbsoluteFill, Sequence, interpolate, useCurrentFrame, useVideoConfig } from 'remotion'
import { Audio } from '@remotion/media'
import { INTRO_SECONDS, cueAt, sceneTimeline, type CourseExplainerProps, type RenderScene } from '@alpha-kelassi/types'
import { entrance, useLayout } from './anim'
import { SceneVisual } from './scenes/Visuals'
import { themeFor, type Theme } from './theme'

/**
 * Vidéo explicative d'un cours : carton de titre, une séquence par scène
 * (narration ElevenLabs + visuel animé), sous-titres incrustés, carton de fin.
 * Durée et dimensions : calculateMetadata (Root.tsx), d'après la vraie durée
 * de chaque narration.
 */
export function CourseExplainer(props: CourseExplainerProps) {
  const theme = themeFor(props.style)
  const { fps, durationInFrames } = useVideoConfig()
  const { entries } = sceneTimeline(props.scenes, fps)
  const lastEnd = entries.length ? entries[entries.length - 1]!.from + entries[entries.length - 1]!.durationInFrames : Math.round(INTRO_SECONDS * fps)

  return (
    <AbsoluteFill style={{ background: theme.background, backgroundImage: theme.pattern, backgroundSize: theme.id === 'tableau_blanc' ? '48px 48px' : theme.id === 'cartoon_educatif' ? '60px 60px' : undefined }}>
      <Sequence durationInFrames={Math.round(INTRO_SECONDS * fps)} name="Titre">
        <TitleCard title={props.title} subtitle={props.subtitle} theme={theme} />
      </Sequence>

      {props.scenes.map((scene, i) => {
        const e = entries[i]!
        return (
          <Sequence key={scene.id} from={e.from} durationInFrames={e.durationInFrames} name={`${i + 1}. ${scene.title}`}>
            <SceneLayout scene={scene} index={i} total={props.scenes.length} theme={theme} durationInFrames={e.durationInFrames} />
            {scene.audioUrl && <Audio src={scene.audioUrl} />}
          </Sequence>
        )
      })}

      <Sequence from={lastEnd} durationInFrames={Math.max(1, durationInFrames - lastEnd)} name="Fin">
        <OutroCard title={props.title} disclaimer={props.disclaimer} theme={theme} />
      </Sequence>

      {props.showSubtitles && <Subtitles cues={props.cues} theme={theme} />}
    </AbsoluteFill>
  )
}

function Brand({ theme }: { theme: Theme }) {
  const { u } = useLayout()
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 * u, fontFamily: theme.font, fontWeight: 700, fontSize: 34 * u, color: theme.accent }}>
      <div style={{ width: 40 * u, height: 40 * u, borderRadius: 12 * u, background: theme.accent, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26 * u }}>C</div>
      Cognix
    </div>
  )
}

function TitleCard({ title, subtitle, theme }: { title: string; subtitle: string; theme: Theme }) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const { u } = useLayout()
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', padding: 80 * u, gap: 36 * u }}>
      <div style={entrance(frame, fps, 'fade', 0, u)}><Brand theme={theme} /></div>
      <div style={{ ...entrance(frame, fps, 'slide_up', 6, u), fontFamily: theme.font, fontWeight: 700, fontSize: 96 * u, color: theme.ink, textAlign: 'center', lineHeight: 1.1 }}>{title}</div>
      {subtitle && <div style={{ ...entrance(frame, fps, 'fade', 16, u), fontFamily: theme.bodyFont, fontSize: 40 * u, color: theme.muted, textAlign: 'center' }}>{subtitle}</div>}
    </AbsoluteFill>
  )
}

function OutroCard({ title, disclaimer, theme }: { title: string; disclaimer: string | null; theme: Theme }) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const { u } = useLayout()
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', padding: 90 * u, gap: 30 * u, textAlign: 'center' }}>
      <div style={entrance(frame, fps, 'pop', 0, u)}><Brand theme={theme} /></div>
      <div style={{ ...entrance(frame, fps, 'fade', 6, u), fontFamily: theme.font, fontSize: 56 * u, fontWeight: 700, color: theme.ink }}>Bravo, tu as révisé « {title} » !</div>
      {disclaimer && <div style={{ ...entrance(frame, fps, 'fade', 12, u), fontFamily: theme.bodyFont, fontSize: 30 * u, color: theme.danger, maxWidth: '85%' }}>⚠ {disclaimer}</div>}
      <div style={{ ...entrance(frame, fps, 'fade', 18, u), fontFamily: theme.bodyFont, fontSize: 26 * u, color: theme.muted }}>Vidéo générée par IA à partir de ton cours — vérifie-la avec ton professeur.</div>
    </AbsoluteFill>
  )
}

function SceneLayout({ scene, index, total, theme, durationInFrames }: { scene: RenderScene; index: number; total: number; theme: Theme; durationInFrames: number }) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const { u, portrait } = useLayout()
  const pad = (portrait ? 70 : 90) * u
  const progress = interpolate(frame, [0, durationInFrames], [index / total, (index + 1) / total], { extrapolateRight: 'clamp' })
  // Fondu de sortie, pour enchaîner les scènes en douceur.
  const out = interpolate(frame, [durationInFrames - 8, durationInFrames], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <div style={{ position: 'absolute', top: 0, left: 0, height: 10 * u, width: `${progress * 100}%`, background: theme.accent }} />
      <AbsoluteFill style={{ padding: pad, paddingBottom: pad + 150 * u, display: 'flex', flexDirection: 'column', gap: 40 * u }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 30 * u }}>
          <div style={{ ...entrance(frame, fps, 'slide_up', 0, u), fontFamily: theme.font, fontWeight: 700, fontSize: (portrait ? 64 : 58) * u, color: theme.ink, lineHeight: 1.15 }}>{scene.title}</div>
          <div style={{ fontFamily: theme.bodyFont, fontSize: 28 * u, color: theme.muted, whiteSpace: 'nowrap' }}>{index + 1} / {total}</div>
        </div>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 0 }}>
          <SceneVisual scene={scene} theme={theme} durationInFrames={durationInFrames} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}

function Subtitles({ cues, theme }: { cues: CourseExplainerProps['cues']; theme: Theme }) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const { u, portrait } = useLayout()
  const cue = cueAt(cues, frame / fps)
  if (!cue) return null
  return (
    <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: (portrait ? 220 : 50) * u, pointerEvents: 'none' }}>
      <div style={{
        maxWidth: '86%', background: 'rgba(15,23,42,0.82)', color: '#fff', borderRadius: 14 * u,
        padding: `${12 * u}px ${26 * u}px`, fontFamily: theme.bodyFont, fontSize: 40 * u, lineHeight: 1.3, textAlign: 'center',
      }}>{cue.text}</div>
    </AbsoluteFill>
  )
}
