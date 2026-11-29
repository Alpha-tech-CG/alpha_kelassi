import type { CourseVideoScript, Scene } from '@alpha-kelassi/types'

/**
 * Modifications du script dans l'application (module pur, testé par
 * node --test). Le serveur revalide tout à l'enregistrement : ici on ne fait
 * qu'éditer, sans jamais muter l'objet reçu.
 */

export type SceneField = 'title' | 'narration'

export function updateScene(script: CourseVideoScript, sceneId: string, field: SceneField, value: string): CourseVideoScript {
  return { ...script, scenes: script.scenes.map((s) => (s.id === sceneId ? { ...s, [field]: value } : s)) }
}

/** Met à jour un champ affiché (visualData). Les listes s'éditent une ligne par élément. */
export function updateVisual(script: CourseVideoScript, sceneId: string, key: string, raw: string, kind: 'text' | 'lines'): CourseVideoScript {
  return {
    ...script,
    scenes: script.scenes.map((s) => {
      if (s.id !== sceneId) return s
      const visualData = { ...s.visualData }
      if (kind === 'lines') visualData[key] = raw.split('\n')
      else if (raw.trim() === '' && OPTIONAL_KEYS.has(key)) delete visualData[key]
      else visualData[key] = raw
      return { ...s, visualData }
    }),
  }
}

const OPTIONAL_KEYS = new Set(['formula', 'result'])

export function moveScene(script: CourseVideoScript, sceneId: string, delta: -1 | 1): CourseVideoScript {
  const i = script.scenes.findIndex((s) => s.id === sceneId)
  const j = i + delta
  if (i < 0 || j < 0 || j >= script.scenes.length) return script
  const scenes = [...script.scenes]
  ;[scenes[i], scenes[j]] = [scenes[j]!, scenes[i]!]
  return { ...script, scenes }
}

/** Une vidéo garde au moins 2 scènes (règle du serveur). */
export function removeScene(script: CourseVideoScript, sceneId: string): CourseVideoScript {
  if (script.scenes.length <= 2) return script
  return { ...script, scenes: script.scenes.filter((s) => s.id !== sceneId) }
}

/** Champs affichés modifiables dans l'application, par type de scène. */
export const EDITABLE_VISUALS: Record<string, { key: string; label: string; kind: 'text' | 'lines' }[]> = {
  teacher: [{ key: 'keyPhrase', label: 'Phrase affichée', kind: 'text' }],
  bullet_points: [{ key: 'items', label: 'Points (un par ligne)', kind: 'lines' }],
  diagram: [{ key: 'items', label: 'Étiquettes (une par ligne)', kind: 'lines' }],
  definition: [
    { key: 'term', label: 'Terme', kind: 'text' },
    { key: 'definition', label: 'Définition', kind: 'text' },
  ],
  example: [
    { key: 'statement', label: 'Énoncé', kind: 'text' },
    { key: 'steps', label: 'Étapes (une par ligne)', kind: 'lines' },
    { key: 'result', label: 'Résultat (facultatif)', kind: 'text' },
  ],
  recap: [{ key: 'points', label: 'À retenir (un par ligne)', kind: 'lines' }],
  quiz: [
    { key: 'question', label: 'Question', kind: 'text' },
    { key: 'explanation', label: 'Explication', kind: 'text' },
  ],
  code: [],
}

export function visualValue(scene: Pick<Scene, 'visualData'>, key: string): string {
  const v = scene.visualData[key]
  if (Array.isArray(v)) return v.join('\n')
  return typeof v === 'string' ? v : ''
}

/** Durée lue estimée (≈ 150 mots par minute), pour guider l'élève. */
export function scriptSeconds(script: Pick<CourseVideoScript, 'scenes'>): number {
  return script.scenes.reduce((n, s) => n + Math.max(3, Math.round(s.narration.trim().split(/\s+/).filter(Boolean).length / 2.5)), 0)
}

export function formatSeconds(total: number): string {
  const s = Math.max(0, Math.round(total))
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}`
}

/** Une modification non enregistrée ? (comparaison indépendante de l'ordre des clés) */
export function sameScript(a: unknown, b: unknown): boolean {
  return canonical(a) === canonical(b)
}

function canonical(value: unknown): string {
  return JSON.stringify(value, (_k, v: unknown) => (
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([x], [y]) => x.localeCompare(y)))
      : v
  ))
}
