import type { MediaStyle } from '@alpha-kelassi/types'

/**
 * Vignette de chaque style visuel (pure CSS) : l'élève voit l'ambiance avant
 * de choisir. Les vraies scènes sont rendues par la composition Remotion.
 */
export function StylePreview({ style }: { style: MediaStyle }) {
  switch (style) {
    case 'tableau_blanc':
      return (
        <div className="relative aspect-video bg-white p-3" aria-hidden>
          <div className="h-2 w-3/4 rounded-full bg-gray-800" />
          <div className="mt-2 h-1.5 w-1/2 rounded-full bg-gray-400" />
          <div className="absolute bottom-3 right-3 h-8 w-8 rounded-full border-2 border-dashed border-blue-500" />
          <div className="absolute bottom-4 left-3 h-1 w-10 -rotate-6 rounded-full bg-red-500" />
        </div>
      )
    case 'minimal_moderne':
      return (
        <div className="aspect-video bg-slate-900 p-3" aria-hidden>
          <div className="h-2 w-1/2 rounded bg-white" />
          <div className="mt-2 h-1 w-2/3 rounded bg-slate-500" />
          <div className="mt-1 h-1 w-1/2 rounded bg-slate-600" />
          <div className="mt-3 h-1 w-6 rounded bg-sky-400" />
        </div>
      )
    case 'cartoon_educatif':
      return (
        <div className="relative aspect-video bg-amber-200 p-3" aria-hidden>
          <div className="h-2.5 w-2/3 rounded-full bg-violet-600" />
          <div className="absolute bottom-2 left-3 h-7 w-7 rounded-full bg-pink-500" />
          <div className="absolute bottom-3 left-12 h-5 w-5 rotate-12 rounded-md bg-emerald-500" />
          <div className="absolute bottom-2 right-3 h-8 w-8 rounded-full bg-sky-500" />
        </div>
      )
    case 'anime_educatif':
      return (
        <div className="aspect-video bg-gradient-to-br from-fuchsia-500 to-indigo-700 p-3" aria-hidden>
          <div className="h-2 w-2/3 skew-x-[-12deg] bg-white" />
          <div className="mt-2 h-1 w-1/3 skew-x-[-12deg] bg-yellow-300" />
        </div>
      )
    case 'corporate':
      return (
        <div className="aspect-video bg-gray-100 p-3" aria-hidden>
          <div className="h-1.5 w-full bg-blue-800" />
          <div className="mt-2 flex gap-1.5">
            <div className="h-6 w-1/3 bg-white" /><div className="h-6 w-1/3 bg-white" /><div className="h-6 w-1/3 bg-white" />
          </div>
        </div>
      )
  }
}
