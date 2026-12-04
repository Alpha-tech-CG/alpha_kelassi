import { useCallback, useEffect, useState } from 'react'
import { Alert } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import * as SecureStore from 'expo-secure-store'
import * as FileSystem from 'expo-file-system/legacy'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { supabase } from './supabase'
import { api } from './billing'
import { base64ToBytes } from './uploads'
import type { SheetOption } from '../components/ActionSheet'

/**
 * Photo de profil et photo de couverture (migr 087).
 *
 * Bucket PRIVÉ `profile-media`, chemin `<uid>/<avatar|cover>-<suffixe>.jpg` :
 * l'appli recadre et réduit l'image (512 px / 1280 px, ~60-150 Ko pour les
 * données mobiles), la dépose, puis POST /api/profile/photo l'enregistre sur le
 * profil. Affichage par URL signée, mise en cache le temps de la session (le
 * chemin change à chaque nouvelle photo).
 */

export type PhotoKind = 'avatar' | 'cover'

const BUCKET = 'profile-media'
const WIDTH: Record<PhotoKind, number> = { avatar: 512, cover: 1280 }
const ASPECT: Record<PhotoKind, [number, number]> = { avatar: [1, 1], cover: [16, 9] }
const SIGN_SECONDS = 7 * 24 * 3600

// ── URLs signées, partagées par tous les écrans ─────────────────────────────
const signed = new Map<string, { url: string; exp: number }>()

/** URLs signées pour des chemins de photos (soi-même ou co-membres de groupe). */
export async function signProfilePhotos(paths: (string | null | undefined)[]): Promise<Record<string, string>> {
  const now = Date.now()
  const out: Record<string, string> = {}
  const todo: string[] = []
  for (const p of new Set(paths.filter((x): x is string => !!x))) {
    const hit = signed.get(p)
    if (hit && hit.exp > now + 3600_000) out[p] = hit.url
    else todo.push(p)
  }
  if (todo.length) {
    const { data } = await supabase.storage.from(BUCKET).createSignedUrls(todo, SIGN_SECONDS)
    for (const d of data ?? []) {
      if (d.path && d.signedUrl) {
        signed.set(d.path, { url: d.signedUrl, exp: now + SIGN_SECONDS * 1000 })
        out[d.path] = d.signedUrl
      }
    }
  }
  return out
}

/** URL déjà signée (sans réseau), pour un premier rendu immédiat. */
export function cachedProfilePhoto(path: string | null | undefined): string | undefined {
  return path ? signed.get(path)?.url : undefined
}

// ── Mes photos : petit magasin partagé (accueil + profil restent synchronisés) ──
export interface MyPhotos { avatarPath: string | null; coverPath: string | null; avatarUrl?: string; coverUrl?: string }

let mine: MyPhotos | null = null
let loading: Promise<void> | null = null
const listeners = new Set<(p: MyPhotos) => void>()

function publish(next: MyPhotos) {
  mine = next
  listeners.forEach((l) => l(next))
}

async function loadMine(force = false) {
  if (loading && !force) return loading
  loading = (async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase.from('users').select('avatar_path, cover_path').eq('id', user.id).maybeSingle()
    const row = (data ?? {}) as { avatar_path?: string | null; cover_path?: string | null }
    const avatarPath = row.avatar_path ?? null
    const coverPath = row.cover_path ?? null
    const urls = await signProfilePhotos([avatarPath, coverPath])
    publish({
      avatarPath, coverPath,
      avatarUrl: avatarPath ? urls[avatarPath] : undefined,
      coverUrl: coverPath ? urls[coverPath] : undefined,
    })
    // Requête séparée : une colonne absente (migr 091 pas encore appliquée) ne
    // doit jamais masquer les photos ci-dessus.
    void notifyRejections(user.id)
  })().catch(() => { /* colonnes absentes (migration non appliquée) ou hors ligne : pas de photo */ })
    .finally(() => { loading = null })
  return loading
}

// ── Refus de modération : on prévient l'élève une seule fois (migr 091) ──────
// Le serveur vérifie la photo après coup ; si elle est refusée, il la retire et
// note la date du refus. Sans ça, la photo disparaissait au rechargement sans un
// mot. On garde en local la dernière date déjà annoncée, par type de photo.
const SEEN_REJECT_KEY: Record<PhotoKind, string> = {
  avatar: 'cognix_photo_avatar_rejet_vu',
  cover: 'cognix_photo_cover_rejet_vu',
}

async function notifyRejections(userId: string) {
  try {
    const { data, error } = await supabase
      .from('users').select('avatar_rejected_at, cover_rejected_at').eq('id', userId).maybeSingle()
    if (error || !data) return
    const row = data as { avatar_rejected_at?: string | null; cover_rejected_at?: string | null }
    for (const kind of ['avatar', 'cover'] as PhotoKind[]) {
      const at = kind === 'avatar' ? row.avatar_rejected_at : row.cover_rejected_at
      if (!at) continue
      const seen = await SecureStore.getItemAsync(SEEN_REJECT_KEY[kind]).catch(() => null)
      if (seen && new Date(seen).getTime() >= new Date(at).getTime()) continue
      Alert.alert(
        kind === 'avatar' ? 'Photo de profil' : 'Photo de couverture',
        `Ta photo de ${kind === 'avatar' ? 'profil' : 'couverture'} n’a pas pu être validée : elle ne respecte pas nos règles. Choisis-en une autre.`,
      )
      await SecureStore.setItemAsync(SEEN_REJECT_KEY[kind], at).catch(() => null)
    }
  } catch { /* colonnes absentes (migration non appliquée) ou hors ligne : silencieux */ }
}

// Changement de compte : on oublie les photos du précédent, on relit celles du nouveau.
// (Relecture différée : un appel Supabase dans ce rappel peut bloquer le verrou d'auth.)
supabase.auth.onAuthStateChange((event) => {
  if (event === 'SIGNED_OUT') publish({ avatarPath: null, coverPath: null })
  else if (event === 'SIGNED_IN' && mine) setTimeout(() => { loadMine(true) }, 0)
})

async function pickImage(kind: PhotoKind, source: 'camera' | 'library') {
  const picker = source === 'camera'
    ? { req: ImagePicker.requestCameraPermissionsAsync, launch: ImagePicker.launchCameraAsync }
    : { req: ImagePicker.requestMediaLibraryPermissionsAsync, launch: ImagePicker.launchImageLibraryAsync }
  const perm = await picker.req()
  if (!perm.granted) throw new Error('Autorise l’accès aux photos dans les réglages du téléphone.')
  const res = await picker.launch({ mediaTypes: ['images'], quality: 1, allowsEditing: true, aspect: ASPECT[kind] })
  if (res.canceled || !res.assets?.[0]) return null
  return res.assets[0]
}

/** Réduit une image à `maxWidth` px de large au plus, en JPEG (données mobiles). */
export async function shrinkImage(uri: string, maxWidth: number, width?: number) {
  const ctx = ImageManipulator.manipulate(uri)
  if (!width || width > maxWidth) ctx.resize({ width: maxWidth })
  const ref = await ctx.renderAsync()
  const out = await ref.saveAsync({ compress: 0.78, format: SaveFormat.JPEG })
  return out.uri
}

function shrink(uri: string, kind: PhotoKind, width: number | undefined) {
  return shrinkImage(uri, WIDTH[kind], width)
}

async function uploadAndSave(kind: PhotoKind, source: 'camera' | 'library'): Promise<MyPhotos | null> {
  const asset = await pickImage(kind, source)
  if (!asset) return null
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Ta session a expiré. Reconnecte-toi.')

  const uri = await shrink(asset.uri, kind, asset.width)
  const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 })
  const path = `${user.id}/${kind}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}.jpg`
  const { error } = await supabase.storage.from(BUCKET).upload(path, base64ToBytes(base64), { contentType: 'image/jpeg', upsert: false })
  if (error) throw new Error('Envoi de la photo impossible. Vérifie ta connexion et réessaie.')

  const res = await api('/api/profile/photo', { method: 'POST', body: JSON.stringify({ kind, path }) })
  if (!res.ok) throw new Error(res.json.error?.message ?? 'La photo n’a pas pu être enregistrée. Réessaie.')

  // Affichage immédiat avec le fichier local, URL signée ensuite.
  const base = mine ?? { avatarPath: null, coverPath: null }
  const next: MyPhotos = kind === 'avatar'
    ? { ...base, avatarPath: path, avatarUrl: uri }
    : { ...base, coverPath: path, coverUrl: uri }
  publish(next)
  signProfilePhotos([path]).catch(() => null)
  return next
}

async function removePhoto(kind: PhotoKind) {
  const res = await api('/api/profile/photo', { method: 'POST', body: JSON.stringify({ kind, path: null }) })
  if (!res.ok) throw new Error(res.json.error?.message ?? 'La photo n’a pas pu être retirée. Réessaie.')
  const base = mine ?? { avatarPath: null, coverPath: null }
  publish(kind === 'avatar'
    ? { ...base, avatarPath: null, avatarUrl: undefined }
    : { ...base, coverPath: null, coverUrl: undefined })
}

/**
 * Mes photos de profil et de couverture, et l'action « changer / retirer ».
 * L'écran affiche la feuille de choix avec `<ActionSheet {...sheet} />`.
 */
export function useMyPhotos() {
  const [photos, setPhotos] = useState<MyPhotos | null>(mine)
  const [busy, setBusy] = useState<PhotoKind | null>(null)
  const [sheetFor, setSheetFor] = useState<PhotoKind | null>(null)

  useEffect(() => {
    listeners.add(setPhotos)
    if (!mine) loadMine()
    return () => { listeners.delete(setPhotos) }
  }, [])

  const run = useCallback(async (kind: PhotoKind, job: () => Promise<unknown>, successMsg?: string) => {
    const title = kind === 'avatar' ? 'Photo de profil' : 'Photo de couverture'
    setBusy(kind)
    try {
      // `null` = l'élève a fermé le sélecteur sans choisir : rien à confirmer.
      const result = await job()
      if (successMsg && result !== null) Alert.alert(title, successMsg)
    }
    catch (e) { Alert.alert(title, (e as Error).message) }
    finally { setBusy(null) }
  }, [])

  const changePhoto = useCallback((kind: PhotoKind) => setSheetFor(kind), [])
  const refresh = useCallback(() => loadMine(true), [])

  const kind = sheetFor ?? 'avatar'
  const has = kind === 'avatar' ? !!photos?.avatarPath : !!photos?.coverPath
  const sheet: SheetProps = {
    visible: !!sheetFor,
    onClose: () => setSheetFor(null),
    title: kind === 'avatar' ? 'Photo de profil' : 'Photo de couverture',
    message: kind === 'avatar'
      ? 'Visible par toi et les membres de tes groupes.'
      : 'Elle remplace le bandeau bleu en haut de ton profil et de l’accueil.',
    options: [
      { key: 'camera', label: 'Prendre une photo', icon: 'camera', onPress: () => run(kind, () => uploadAndSave(kind, 'camera'), 'Ta nouvelle photo est enregistrée.') },
      { key: 'library', label: 'Choisir dans la galerie', icon: 'images', onPress: () => run(kind, () => uploadAndSave(kind, 'library'), 'Ta nouvelle photo est enregistrée.') },
      ...(has ? [{ key: 'remove', label: 'Retirer la photo', icon: 'trash-outline' as const, danger: true, onPress: () => run(kind, () => removePhoto(kind), 'Photo retirée.') }] : []),
    ],
  }

  return { photos, busy, changePhoto, refresh, sheet }
}

export interface SheetProps { visible: boolean; onClose: () => void; title: string; message: string; options: SheetOption[] }
