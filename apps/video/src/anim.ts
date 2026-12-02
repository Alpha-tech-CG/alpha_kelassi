import type { CSSProperties } from 'react'
import { Easing, interpolate, spring, useVideoConfig } from 'remotion'

/** Unité de mise en page : 1 = 1 px sur une vidéo de 1080 px de petit côté. */
export function useLayout() {
  const { width, height } = useVideoConfig()
  const u = Math.min(width, height) / 1080
  return { u, width, height, portrait: height > width * 1.2, square: Math.abs(width - height) < 10 }
}

const EASE = Easing.bezier(0.16, 1, 0.3, 1)

/**
 * Entrée d'un élément selon l'animation choisie dans le script
 * (fade, slide_up, zoom, write, pop). Uniquement des calculs par image :
 * les transitions CSS ne fonctionnent pas au rendu.
 */
export function entrance(frame: number, fps: number, animation: string, delay = 0, u = 1): CSSProperties {
  const t = frame - delay
  const p = interpolate(t, [0, 0.6 * fps], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE })
  switch (animation) {
    case 'slide_up':
      return { opacity: p, transform: `translateY(${(1 - p) * 60 * u}px)` }
    case 'zoom':
      return { opacity: p, transform: `scale(${0.85 + 0.15 * p})` }
    case 'pop': {
      const s = spring({ frame: t, fps, config: { damping: 11, stiffness: 160, mass: 0.6 } })
      return { opacity: Math.min(1, t / 4), transform: `scale(${t < 0 ? 0 : s})` }
    }
    case 'write':
      // Révélation de gauche à droite, comme écrit au feutre.
      return { opacity: p > 0 ? 1 : 0, clipPath: `inset(0 ${(1 - p) * 100}% 0 0)` }
    default:
      return { opacity: p }
  }
}

/**
 * Image où apparaît l'élément i sur n : répartis sur les trois premiers
 * quarts de la narration, pour suivre la voix sans la devancer.
 */
export function revealFrame(i: number, n: number, sceneFrames: number, fps: number): number {
  const start = Math.round(0.4 * fps)
  if (n <= 1) return start
  const span = Math.max(0, sceneFrames * 0.75 - start)
  return start + Math.round((span * i) / n)
}

/**
 * Si les mots horodatés contiennent le début de l'élément, on le fait
 * apparaître quand la voix le prononce ; sinon répartition régulière.
 */
export function revealFrameFromWords(
  text: string, words: { text: string; start: number }[], fallback: number, fps: number, after = 0,
): number {
  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '')
  const key = text.split(/\s+/).map(norm).filter((w) => w.length > 3).slice(0, 2)
  if (!key.length) return fallback
  for (let i = 0; i < words.length; i++) {
    const w = words[i]!
    if (w.start * fps < after) continue
    if (norm(w.text) === key[0] && (key.length < 2 || norm(words[i + 1]?.text ?? '') === key[1])) {
      return Math.max(after, Math.round(w.start * fps) - 3)
    }
  }
  return fallback
}
