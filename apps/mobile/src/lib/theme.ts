// Système de design « L'Élan National » — tokens exacts des maquettes Stitch.
// Thème vert Congo, cartes blanches, badges de niveau, accents par matière.

import { Appearance, DevSettings, Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'

// Palette EXACTE du logo Cognix (bleu / blanc, fond navy).
const light = {
  primary: '#1E74E8',            // bleu Cognix (C du logo)
  primaryContainer: '#145CC0',   // bleu foncé
  onPrimary: '#FFFFFF',
  primaryTint: '#E7F0FD',        // bleu très clair (icônes, pistes)

  background: '#F4F8FE',         // fond blanc bleuté
  card: '#FFFFFF',
  cardBorder: '#DCE6F5',
  surface: '#E8EEF7',            // fonds secondaires (chat, champs, pastilles neutres)
  divider: '#EEF2F8',

  text: '#0F1B2D',               // navy (texte)
  textMuted: '#5B6B82',
  outline: '#5B6B82',
  outlineVariant: '#C3D2E8',

  navy: '#0A0F1C',               // fond du logo / splash
  yellow: '#35C0F0',             // accent = cyan Cognix (nom conservé pour compat)
  onYellow: '#0A2A3D',           // texte sur accent cyan
  red: '#E53935',                // destructive
  onRed: '#FFFFFF',
  blue: '#1E74E8',
}

export type Palette = typeof light

// Mode sombre (demande des élèves, 30/11) : mêmes rôles, fonds navy du logo.
const dark: Palette = {
  primary: '#2F80ED',
  primaryContainer: '#1D5FC4',
  onPrimary: '#FFFFFF',
  primaryTint: '#16294A',

  background: '#0B1220',
  card: '#141D2F',
  cardBorder: '#26344D',
  surface: '#0F1828',
  divider: '#1F2B42',

  text: '#E6EDF7',
  textMuted: '#9AA9C0',
  outline: '#9AA9C0',
  outlineVariant: '#3A4A63',

  navy: '#0A0F1C',
  yellow: '#35C0F0',
  onYellow: '#0A2A3D',
  red: '#EF5350',
  onRed: '#FFFFFF',
  blue: '#2F80ED',
}

// ── Thème choisi ──────────────────────────────────────────────────────────────
// Les styles des écrans sont calculés au chargement des modules : le thème est
// donc lu ICI, une fois, au démarrage (lecture synchrone), et un changement de
// réglage redémarre l'appli (setThemePreference).
export type ThemePreference = 'light' | 'dark' | 'system'
const THEME_KEY = 'cognix_theme'

function readPreference(): ThemePreference {
  try {
    const v = SecureStore.getItem(THEME_KEY)
    return v === 'light' || v === 'dark' ? v : 'system'
  } catch {
    return 'system'
  }
}

export const themePreference: ThemePreference = readPreference()
export const isDark = themePreference === 'dark' || (themePreference === 'system' && Appearance.getColorScheme() === 'dark')

export const colors: Palette = isDark ? dark : light

/** Enregistre le thème puis redémarre l'appli pour l'appliquer partout. */
export async function setThemePreference(pref: ThemePreference): Promise<void> {
  await SecureStore.setItemAsync(THEME_KEY, pref)
  if (Platform.OS === 'web') { (globalThis as { location?: { reload: () => void } }).location?.reload(); return }
  try {
    const Updates = await import('expo-updates')
    await Updates.reloadAsync()
  } catch {
    DevSettings.reload()   // build de développement : pas de reloadAsync
  }
}

export const radius = { sm: 8, md: 12, lg: 16, xl: 24, full: 9999 } as const

// Polices du design final : Nunito (corps) + Poppins (titres).
export const fonts = {
  body: 'Nunito_700Bold',
  regular: 'Nunito_600SemiBold',
  heading: 'Poppins_800ExtraBold',
  headingBlack: 'Poppins_900Black',
} as const

export const cardShadow = {
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.05,
  shadowRadius: 12,
  elevation: 2,
} as const

// Ordre scolaire, par cycle (sert aussi à l'ordre des classes proposées). Les
// classes intermédiaires (migration 063) restent fermées aux élèves par la base
// tant que l'administration ne les ouvre pas.
export const LEVEL_LABEL: Record<string, string> = {
  cp1: 'CP1',
  cp2: 'CP2',
  ce1: 'CE1',
  ce2: 'CE2',
  cm1: 'CM1',
  cepe: 'CEPE',
  sixieme: '6e',
  cinquieme: '5e',
  quatrieme: '4e',
  bepc: 'BEPC',
  seconde_a: '2nde A',
  seconde_c: '2nde C',
  seconde_t: '2nde T',
  premiere_a: '1ère A',
  premiere_c: '1ère C',
  premiere_d: '1ère D',
  premiere_e: '1ère E',
  premiere_f3: '1ère F3',
  premiere_g2: '1ère G2',
  premiere_g3: '1ère G3',
  premiere_h: '1ère H',
  premiere_bg: '1ère BG',
  premiere_r: '1ère R',
  bac_a: 'BAC A',
  bac_c: 'BAC C',
  bac_d: 'BAC D',
  // Séries techniques (migrations 054 et 055)
  bac_e: 'BAC E',
  bac_f3: 'BAC F3',
  bac_g2: 'BAC G2',
  bac_g3: 'BAC G3',
  bac_h: 'BAC H',
  bac_bg: 'BAC BG',
  bac_r: 'BAC R',
}

/** Couleur du badge de niveau : BEPC en jaune, tous les BAC en rouge (comme les maquettes). */
export function levelBadgeStyle(level: string): { bg: string; fg: string } {
  if (level === 'bepc') return { bg: colors.yellow, fg: colors.onYellow }
  return { bg: colors.red, fg: colors.onRed }
}

// Design final : les icônes matières sont en vert primary sur fond vert clair
// (une seule matière peut être mise en accent jaune, gérée au cas par cas).
export function subjectAccent(_name: string): string {
  return colors.primary
}

