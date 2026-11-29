import * as FileSystem from 'expo-file-system/legacy'
import * as ImagePicker from 'expo-image-picker'
import { isDark } from './theme'

/**
 * Fond d'écran des groupes (réglage du téléphone, propre à chaque groupe) :
 * motifs de couleur, uni, ou une photo de la galerie copiée dans l'appli.
 */

export type WallpaperId = 'cognix' | 'menthe' | 'lavande' | 'sable' | 'rose' | 'nuit' | 'uni' | 'photo'

export interface WallpaperStyle { label: string; background: string; doodle: string | null }

export const WALLPAPERS: Record<Exclude<WallpaperId, 'photo'>, WallpaperStyle> = {
  cognix:  { label: 'Cognix',  background: '#E8EEF7', doodle: '#1E74E8' },
  menthe:  { label: 'Menthe',  background: '#E3F3EA', doodle: '#0F8F4F' },
  lavande: { label: 'Lavande', background: '#EEE9FA', doodle: '#6D28D9' },
  sable:   { label: 'Sable',   background: '#F6EEDF', doodle: '#A16207' },
  rose:    { label: 'Rose',    background: '#FBE8F0', doodle: '#BE185D' },
  nuit:    { label: 'Nuit',    background: '#0F1828', doodle: '#9BB8E8' },
  uni:     { label: 'Uni',     background: isDark ? '#0F1828' : '#ECEFF4', doodle: null },
}

export interface Wallpaper { id: WallpaperId; uri?: string }

const DEFAULT: Wallpaper = { id: isDark ? 'nuit' : 'cognix' }
const FILE = FileSystem.documentDirectory ? `${FileSystem.documentDirectory}cognix-wallpapers.json` : null
const DIR = FileSystem.documentDirectory ? `${FileSystem.documentDirectory}wallpapers/` : null
let cache: Record<string, Wallpaper> | null = null

async function readAll(): Promise<Record<string, Wallpaper>> {
  if (cache) return cache
  try { cache = FILE ? JSON.parse(await FileSystem.readAsStringAsync(FILE)) as Record<string, Wallpaper> : {} }
  catch { cache = {} }
  return cache
}

async function writeAll(all: Record<string, Wallpaper>) {
  cache = all
  if (FILE) await FileSystem.writeAsStringAsync(FILE, JSON.stringify(all)).catch(() => null)
}

export async function getWallpaper(groupId: string): Promise<Wallpaper> {
  const w = (await readAll())[groupId]
  if (w?.id === 'photo' && w.uri) {
    const info = await FileSystem.getInfoAsync(w.uri).catch(() => null)
    if (!info?.exists) return DEFAULT
  }
  return w ?? DEFAULT
}

async function dropPhoto(groupId: string) {
  const old = (await readAll())[groupId]
  if (old?.uri) await FileSystem.deleteAsync(old.uri, { idempotent: true }).catch(() => null)
}

export async function setWallpaper(groupId: string, id: Exclude<WallpaperId, 'photo'>): Promise<Wallpaper> {
  await dropPhoto(groupId)
  const all = { ...(await readAll()), [groupId]: { id } }
  await writeAll(all)
  return { id }
}

/** Choisit une photo dans la galerie et la garde dans l'appli comme fond de ce groupe. */
export async function setWallpaperPhoto(groupId: string): Promise<Wallpaper | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
  if (!perm.granted) throw new Error('Autorise l’accès aux photos dans les réglages du téléphone.')
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsEditing: true, aspect: [9, 16] })
  if (res.canceled || !res.assets?.[0]) return null
  if (!DIR) return { id: 'photo', uri: res.assets[0].uri }
  await FileSystem.makeDirectoryAsync(DIR, { intermediates: true }).catch(() => null)
  await dropPhoto(groupId)
  const uri = `${DIR}${groupId}-${Date.now()}.jpg`
  await FileSystem.copyAsync({ from: res.assets[0].uri, to: uri })
  const w: Wallpaper = { id: 'photo', uri }
  await writeAll({ ...(await readAll()), [groupId]: w })
  return w
}
