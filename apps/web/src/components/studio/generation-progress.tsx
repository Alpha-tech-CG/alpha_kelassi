import { Check, Loader2 } from 'lucide-react'
import { mediaStageIndexFor, mediaStagesFor, type MediaContentType, type MediaJobStatus } from '@alpha-kelassi/types'

function formatRemaining(seconds: number | null): string | null {
  if (seconds === null) return null
  if (seconds < 60) return 'moins d’une minute'
  const m = Math.round(seconds / 60)
  return `environ ${m} minute${m > 1 ? 's' : ''}`
}

/** Barre de progression par étapes (5 pour une vidéo, 4 pour un podcast), lisible sans la couleur. */
export function GenerationProgress({ status, progress, estimatedTimeRemaining, contentType }: {
  status: MediaJobStatus
  progress: number
  estimatedTimeRemaining: number | null
  contentType: MediaContentType
}) {
  const stages = mediaStagesFor(contentType)
  const current = mediaStageIndexFor(contentType, status, progress)
  const waiting = status === 'awaiting_script_approval'
  const remaining = formatRemaining(estimatedTimeRemaining)

  return (
    <div className="space-y-4">
      <div className="h-2 overflow-hidden rounded-full bg-gray-100" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label="Avancement de la génération">
        <div className="h-full rounded-full bg-blue-600 transition-all duration-700" style={{ width: `${Math.max(3, progress)}%` }} />
      </div>
      <ol className={`grid gap-2 ${stages.length === 4 ? 'sm:grid-cols-4' : 'sm:grid-cols-5'}`}>
        {stages.map((stage, i) => {
          const done = i < current || status === 'completed'
          const active = i === current && status !== 'completed'
          return (
            <li key={stage.key} className={`flex items-center gap-2 rounded-xl border p-2.5 text-sm ${done ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : active ? 'border-blue-200 bg-blue-50 font-semibold text-blue-800' : 'border-gray-200 text-gray-400'}`}>
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-xs">
                {done ? <Check className="h-3.5 w-3.5" aria-hidden /> : active && !waiting ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : i + 1}
              </span>
              <span>{stage.label}{done ? <span className="sr-only"> (terminé)</span> : active ? <span className="sr-only"> (en cours)</span> : null}</span>
            </li>
          )
        })}
      </ol>
      {remaining && !waiting && (
        <p className="text-xs text-gray-500">Temps restant estimé : {remaining}. Tu peux fermer cette page : la génération continue et tu la retrouveras dans « Mes créations ».</p>
      )}
    </div>
  )
}
