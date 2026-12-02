import { loadFont as loadKalam } from '@remotion/google-fonts/Kalam'
import { loadFont as loadInter } from '@remotion/google-fonts/Inter'
import { loadFont as loadFredoka } from '@remotion/google-fonts/Fredoka'

/**
 * Styles visuels proposés à l'élève (packages/types : MEDIA_STYLES).
 * Les styles pas encore ouverts retombent sur le plus proche.
 */

const kalam = loadKalam('normal', { weights: ['400', '700'], subsets: ['latin', 'latin-ext'] })
const inter = loadInter('normal', { weights: ['400', '600', '800'], subsets: ['latin', 'latin-ext'] })
const fredoka = loadFredoka('normal', { weights: ['400', '600', '700'], subsets: ['latin', 'latin-ext'] })

export interface Theme {
  id: string
  background: string
  surface: string
  ink: string
  muted: string
  accent: string
  accent2: string
  success: string
  danger: string
  /** Police des titres et du texte affiché. */
  font: string
  /** Police du corps (lisibilité des listes et définitions). */
  bodyFont: string
  radius: number
  /** Trait « feutre » (tableau blanc) ou cadre net. */
  border: string
  shadow: string
  /** Fond décoratif (motif CSS). */
  pattern: string
}

const tableauBlanc: Theme = {
  id: 'tableau_blanc',
  background: '#FBFBF8',
  surface: '#FFFFFF',
  ink: '#1F2937',
  muted: '#6B7280',
  accent: '#1D4ED8',
  accent2: '#DC2626',
  success: '#15803D',
  danger: '#B91C1C',
  font: kalam.fontFamily,
  bodyFont: kalam.fontFamily,
  radius: 18,
  border: '4px solid #1F2937',
  shadow: 'none',
  pattern: 'linear-gradient(rgba(31,41,55,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(31,41,55,0.035) 1px, transparent 1px)',
}

const minimalModerne: Theme = {
  id: 'minimal_moderne',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  ink: '#0F172A',
  muted: '#64748B',
  accent: '#2563EB',
  accent2: '#0EA5E9',
  success: '#16A34A',
  danger: '#DC2626',
  font: inter.fontFamily,
  bodyFont: inter.fontFamily,
  radius: 24,
  border: '1px solid #E2E8F0',
  shadow: '0 20px 50px rgba(15,23,42,0.08)',
  pattern: 'radial-gradient(circle at 85% 10%, rgba(37,99,235,0.10), transparent 40%)',
}

const cartoon: Theme = {
  id: 'cartoon_educatif',
  background: '#FFF6E5',
  surface: '#FFFFFF',
  ink: '#1E1B4B',
  muted: '#6D5F8D',
  accent: '#F97316',
  accent2: '#8B5CF6',
  success: '#10B981',
  danger: '#EF4444',
  font: fredoka.fontFamily,
  bodyFont: fredoka.fontFamily,
  radius: 36,
  border: '6px solid #1E1B4B',
  shadow: '10px 10px 0 #1E1B4B',
  pattern: 'radial-gradient(circle, rgba(249,115,22,0.12) 3px, transparent 4px)',
}

const corporate: Theme = { ...minimalModerne, id: 'corporate', background: '#FFFFFF', accent: '#1E3A8A', accent2: '#0F766E', radius: 8 }

const THEMES: Record<string, Theme> = {
  tableau_blanc: tableauBlanc,
  minimal_moderne: minimalModerne,
  cartoon_educatif: cartoon,
  anime_educatif: { ...cartoon, id: 'anime_educatif', accent: '#EC4899', accent2: '#6366F1' },
  corporate,
}

export function themeFor(style: string): Theme {
  return THEMES[style] ?? minimalModerne
}
