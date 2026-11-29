'use client'

import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Loader2, Save, Sparkles, Trash2, AlertTriangle } from 'lucide-react'
import { estimateNarrationSeconds, type CourseVideoScript, type Scene, type SceneVisualType } from '@alpha-kelassi/types'
import { isSpokenText } from '@/lib/media/script-schema'

/**
 * Éditeur simple du script avant la génération finale : l'élève corrige les
 * titres, la narration et le contenu affiché de chaque scène, réordonne ou
 * supprime des scènes. Le serveur revalide tout (Zod) à l'enregistrement.
 */

type FieldKind = 'text' | 'textarea' | 'lines' | 'index' | 'code'
interface FieldSpec { key: string; label: string; kind: FieldKind; optional?: boolean }

const VISUAL_LABELS: Record<SceneVisualType, string> = {
  teacher: 'Présentation',
  bullet_points: 'Points clés',
  code: 'Code',
  diagram: 'Schéma',
  quiz: 'Question',
  definition: 'Définition',
  example: 'Exemple',
  recap: 'Récapitulatif',
}

const FIELDS: Record<SceneVisualType, FieldSpec[]> = {
  teacher: [{ key: 'keyPhrase', label: 'Phrase affichée', kind: 'text' }],
  bullet_points: [{ key: 'items', label: 'Points (un par ligne)', kind: 'lines' }],
  code: [{ key: 'language', label: 'Langage', kind: 'text' }, { key: 'code', label: 'Code', kind: 'code' }],
  diagram: [{ key: 'items', label: 'Étiquettes du schéma (une par ligne)', kind: 'lines' }],
  quiz: [
    { key: 'question', label: 'Question', kind: 'text' },
    { key: 'choices', label: 'Choix (un par ligne)', kind: 'lines' },
    { key: 'correctIndex', label: 'Bonne réponse', kind: 'index' },
    { key: 'explanation', label: 'Explication', kind: 'textarea' },
  ],
  definition: [
    { key: 'term', label: 'Terme', kind: 'text' },
    { key: 'definition', label: 'Définition', kind: 'textarea' },
    { key: 'formula', label: 'Formule (LaTeX, facultatif)', kind: 'text', optional: true },
  ],
  example: [
    { key: 'statement', label: 'Énoncé', kind: 'textarea' },
    { key: 'steps', label: 'Étapes (une par ligne)', kind: 'lines' },
    { key: 'result', label: 'Résultat (facultatif)', kind: 'text', optional: true },
    { key: 'formula', label: 'Formule (LaTeX, facultatif)', kind: 'text', optional: true },
  ],
  recap: [{ key: 'points', label: 'Points à retenir (un par ligne)', kind: 'lines' }],
}

function setField(data: Record<string, unknown>, spec: FieldSpec, raw: string): Record<string, unknown> {
  const next = { ...data }
  if (spec.kind === 'lines') next[spec.key] = raw.split('\n')
  else if (spec.kind === 'index') next[spec.key] = Number(raw)
  else if (spec.optional && raw.trim() === '') delete next[spec.key]
  else next[spec.key] = raw
  return next
}

/** Nettoie les lignes vides avant l'envoi (elles servent seulement à la saisie). */
function cleanForSave(script: CourseVideoScript): CourseVideoScript {
  return {
    ...script,
    scenes: script.scenes.map((s) => ({
      ...s,
      visualData: Object.fromEntries(Object.entries(s.visualData).map(([k, v]) => [
        k, Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean) : v,
      ])),
    })),
  }
}

function SceneCard({ scene, index, total, onChange, onMove, onDelete }: {
  scene: Scene
  index: number
  total: number
  onChange: (s: Scene) => void
  onMove: (dir: -1 | 1) => void
  onDelete: () => void
}) {
  const spoken = isSpokenText(scene.narration)
  const choices = Array.isArray(scene.visualData['choices']) ? (scene.visualData['choices'] as string[]) : []

  return (
    <li className="space-y-3 rounded-2xl border bg-white p-4">
      <div className="flex items-center gap-2">
        <span className="rounded-lg bg-gray-100 px-2 py-0.5 text-xs font-bold text-gray-600">Scène {index + 1}</span>
        <span className="rounded-lg bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">{VISUAL_LABELS[scene.visualType]}</span>
        <span className="text-xs text-gray-400">≈ {estimateNarrationSeconds(scene.narration)} s</span>
        <div className="ml-auto flex gap-1">
          <button type="button" onClick={() => onMove(-1)} disabled={index === 0} aria-label="Monter la scène" className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
          <button type="button" onClick={() => onMove(1)} disabled={index === total - 1} aria-label="Descendre la scène" className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
          <button type="button" onClick={onDelete} disabled={total <= 2} aria-label="Supprimer la scène" className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>
        </div>
      </div>

      <input value={scene.title} onChange={(e) => onChange({ ...scene, title: e.target.value })} maxLength={120} aria-label="Titre de la scène" className="w-full rounded-xl border px-3 py-2 text-sm font-semibold" />

      <label className="block text-sm">
        <span className="mb-1 block font-medium text-gray-700">Narration (lue par la voix)</span>
        <textarea value={scene.narration} onChange={(e) => onChange({ ...scene, narration: e.target.value })} rows={4} maxLength={1200} className={`w-full rounded-xl border px-3 py-2 text-sm ${spoken ? '' : 'border-amber-400 bg-amber-50'}`} />
        {!spoken && (
          <span className="mt-1 flex items-center gap-1 text-xs text-amber-700"><AlertTriangle className="h-3.5 w-3.5" aria-hidden />Écris les formules en toutes lettres (« x au carré », pas « x^2 ») : la voix lit tout tel quel.</span>
        )}
      </label>

      <div className="grid gap-2 sm:grid-cols-2">
        {FIELDS[scene.visualType].map((spec) => {
          const value = scene.visualData[spec.key]
          const common = 'w-full rounded-xl border px-3 py-2 text-sm'
          const update = (raw: string) => onChange({ ...scene, visualData: setField(scene.visualData, spec, raw) })
          return (
            <label key={spec.key} className={`block text-xs ${spec.kind === 'textarea' || spec.kind === 'lines' || spec.kind === 'code' ? 'sm:col-span-2' : ''}`}>
              <span className="mb-1 block font-medium text-gray-600">{spec.label}</span>
              {spec.kind === 'index' ? (
                <select value={Number(value ?? 0)} onChange={(e) => update(e.target.value)} className={common}>
                  {choices.map((c, i) => <option key={i} value={i}>{c || `Choix ${i + 1}`}</option>)}
                </select>
              ) : spec.kind === 'lines' ? (
                <textarea value={Array.isArray(value) ? (value as string[]).join('\n') : ''} onChange={(e) => update(e.target.value)} rows={3} className={common} />
              ) : spec.kind === 'textarea' || spec.kind === 'code' ? (
                <textarea value={typeof value === 'string' ? value : ''} onChange={(e) => update(e.target.value)} rows={spec.kind === 'code' ? 6 : 3} className={`${common} ${spec.kind === 'code' ? 'font-mono text-xs' : ''}`} />
              ) : (
                <input value={typeof value === 'string' ? value : ''} onChange={(e) => update(e.target.value)} className={`${common} ${spec.key === 'formula' ? 'font-mono' : ''}`} />
              )}
            </label>
          )
        })}
      </div>
    </li>
  )
}

export interface EditorNotice { tone: 'ok' | 'error'; text: string; issues?: string[] | undefined }

/**
 * `notice` est tenu par l'écran parent : l'éditeur est recréé à chaque
 * nouvelle version du script (clé = version) et perdrait sinon son message.
 */
export function ScriptEditor({ jobId, script, scriptVersion, creditsCost, approveLabel, onUpdated, notice, onNotice }: {
  jobId: string
  script: CourseVideoScript
  scriptVersion: number
  creditsCost: number | null
  approveLabel: string
  onUpdated: () => void
  notice: EditorNotice | null
  onNotice: (notice: EditorNotice | null) => void
}) {
  const [draft, setDraft] = useState<CourseVideoScript>(script)
  const [busy, setBusy] = useState<'save' | 'approve' | 'rescript' | null>(null)
  const message = notice
  const setMessage = onNotice

  const totalSeconds = useMemo(() => draft.scenes.reduce((s, sc) => s + estimateNarrationSeconds(sc.narration), 0), [draft])
  const dirty = JSON.stringify(draft) !== JSON.stringify(script)

  function updateScene(i: number, scene: Scene) {
    setDraft((d) => ({ ...d, scenes: d.scenes.map((s, j) => (j === i ? scene : s)) }))
  }
  function moveScene(i: number, dir: -1 | 1) {
    setDraft((d) => {
      const scenes = [...d.scenes]
      const j = i + dir
      if (j < 0 || j >= scenes.length) return d
      ;[scenes[i], scenes[j]] = [scenes[j]!, scenes[i]!]
      return { ...d, scenes }
    })
  }
  function deleteScene(i: number) {
    setDraft((d) => ({ ...d, scenes: d.scenes.filter((_, j) => j !== i) }))
  }

  async function send(approve: boolean) {
    setBusy(approve ? 'approve' : 'save')
    setMessage(null)
    try {
      const res = await fetch(`/api/generation/${jobId}/script`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ script: cleanForSave(draft), scriptVersion, approve }),
      })
      const json = await res.json().catch(() => null) as { error?: { message?: string; issues?: string[] } } | null
      if (!res.ok) {
        setMessage({ tone: 'error', text: json?.error?.message ?? 'L’enregistrement a échoué.', issues: json?.error?.issues })
        // Le script a pu être enregistré avant un refus de lancement (voix non ouverte, crédits).
        if (res.status !== 422 && res.status !== 409) onUpdated()
        return
      }
      setMessage({ tone: 'ok', text: approve ? 'C’est parti ! La génération commence.' : 'Script enregistré.' })
      onUpdated()
    } catch {
      setMessage({ tone: 'error', text: 'Connexion impossible. Réessaie.' })
    } finally {
      setBusy(null)
    }
  }

  async function rescript() {
    if (dirty && !window.confirm('Tes modifications seront perdues : Cognix IA va réécrire tout le script. Continuer ?')) return
    setBusy('rescript')
    setMessage(null)
    const res = await fetch(`/api/generation/${jobId}/retry`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
      body: JSON.stringify({ from: 'script' }),
    }).catch(() => null)
    const json = await res?.json().catch(() => null) as { error?: { message?: string } } | null
    setBusy(null)
    if (!res?.ok) { setMessage({ tone: 'error', text: json?.error?.message ?? 'La relance a échoué.' }); return }
    onUpdated()
  }

  const target = draft.targetDurationSeconds
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border bg-white p-4">
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-gray-700">Titre de la vidéo</span>
          <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} maxLength={160} className="w-full rounded-xl border px-3 py-2 font-semibold" />
        </label>
        <label className="mt-3 block text-sm">
          <span className="mb-1 block font-medium text-gray-700">Résumé</span>
          <textarea value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} rows={3} maxLength={1500} className="w-full rounded-xl border px-3 py-2 text-sm" />
        </label>
        {draft.disclaimer && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">{draft.disclaimer}</p>}
        <p className="mt-3 text-xs text-gray-500">
          {draft.scenes.length} scènes · durée estimée {Math.floor(totalSeconds / 60)} min {String(totalSeconds % 60).padStart(2, '0')} s
          (visée : {Math.round(target / 60)} min). La durée exacte dépendra de la voix.
        </p>
      </div>

      <ol className="space-y-3">
        {draft.scenes.map((scene, i) => (
          <SceneCard key={scene.id} scene={scene} index={i} total={draft.scenes.length}
            onChange={(s) => updateScene(i, s)} onMove={(dir) => moveScene(i, dir)} onDelete={() => deleteScene(i)} />
        ))}
      </ol>

      {draft.quiz && draft.quiz.length > 0 && (
        <div className="rounded-2xl border bg-white p-4">
          <h3 className="mb-2 text-sm font-bold text-gray-900">Quiz de révision</h3>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-gray-700">
            {draft.quiz.map((q, i) => <li key={i}>{q.question} <span className="text-gray-400">— réponse : {q.choices[q.correctIndex]}</span></li>)}
          </ol>
        </div>
      )}

      {/* Barre d'actions collante. Le message vit dedans pour rester visible
          près des boutons ; pr-32 laisse la place au bouton flottant « Feedback ». */}
      <div className="sticky bottom-20 z-10 space-y-2 rounded-2xl border bg-white/95 p-3 pr-32 shadow-sm backdrop-blur md:bottom-4">
      {message && (
        <div role={message.tone === 'error' ? 'alert' : 'status'} className={`max-h-32 overflow-y-auto rounded-xl p-3 text-sm ${message.tone === 'error' ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800'}`}>
          {message.text}
          {message.issues && <ul className="mt-1 list-disc pl-5 text-xs">{message.issues.map((i) => <li key={i}>{i}</li>)}</ul>}
        </div>
      )}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <button type="button" onClick={rescript} disabled={busy !== null} className="inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50">
          {busy === 'rescript' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}Réécrire le script
        </button>
        <button type="button" onClick={() => send(false)} disabled={busy !== null || !dirty} className="inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50">
          {busy === 'save' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Enregistrer
        </button>
        <button type="button" onClick={() => send(true)} disabled={busy !== null} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:bg-gray-300 sm:ml-auto">
          {busy === 'approve' ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {approveLabel}{creditsCost ? ` (${creditsCost} crédit${creditsCost > 1 ? 's' : ''})` : ''}
        </button>
      </div>
      </div>
    </div>
  )
}
