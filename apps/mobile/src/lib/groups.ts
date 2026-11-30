import { Share } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import * as FileSystem from 'expo-file-system/legacy'
import { supabase } from './supabase'
import { API_URL } from './config'
import { api } from './billing'
import { shrinkImage } from './profilePhotos'
export { REACTIONS, reactionSummary, isMissingColumn } from './messaging'

/** Lien d'invitation web : ouvre l'appli et inscrit l'élève (page /rejoindre/[code]). */
export function inviteLink(code: string) {
  return `${API_URL}/rejoindre/${code}`
}

/** Partage le lien d'invitation d'un groupe (WhatsApp, SMS…). Réservé au créateur dans l'UI. */
export async function shareGroupInvite(name: string, code: string) {
  await Share.share({
    message: `Rejoins mon groupe de révision « ${name} » sur Cognix 👇\n${inviteLink(code)}\n\nOu dans l'appli : Groupes → Rejoindre avec un code → ${code}`,
  }).catch(() => null)
}

// ── Médias du chat (bucket privé group-media, chemin <group>/<user>/<fichier>) ──

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
function base64ToBytes(b64: string): Uint8Array {
  const clean = b64.replace(/=+$/, '')
  const out = new Uint8Array((clean.length * 3) >> 2)
  let bits = 0, acc = 0, p = 0
  for (let i = 0; i < clean.length; i++) {
    const v = B64.indexOf(clean[i]!)
    if (v < 0) continue
    acc = (acc << 6) | v; bits += 6
    if (bits >= 8) { bits -= 8; out[p++] = (acc >> bits) & 0xff }
  }
  return out
}

/** Une photo (appareil) ou jusqu'à 10 photos d'un coup (galerie), comme dans les messageries. */
export async function pickGroupPhotos(source: 'camera' | 'library') {
  const picker = source === 'camera'
    ? { req: ImagePicker.requestCameraPermissionsAsync, launch: ImagePicker.launchCameraAsync }
    : { req: ImagePicker.requestMediaLibraryPermissionsAsync, launch: ImagePicker.launchImageLibraryAsync }
  const perm = await picker.req()
  if (!perm.granted) throw new Error('Autorisation refusée. Active l’accès dans les réglages du téléphone.')
  const res = await picker.launch({
    mediaTypes: ['images'], quality: 0.6, allowsEditing: false,
    ...(source === 'library' ? { allowsMultipleSelection: true, selectionLimit: 10, orderedSelection: true } : {}),
  })
  if (res.canceled || !res.assets?.length) return []
  return res.assets.slice(0, 10)
}

/** Téléverse un fichier local dans le dossier du groupe ; renvoie le chemin de stockage. */
export async function uploadGroupMedia(groupId: string, localUri: string, ext: string, contentType: string) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Session expirée.')
  const base64 = await FileSystem.readAsStringAsync(localUri, { encoding: FileSystem.EncodingType.Base64 })
  const path = `${groupId}/${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const { error } = await supabase.storage.from('group-media').upload(path, base64ToBytes(base64), { contentType, upsert: false })
  if (error) throw new Error('Envoi du fichier impossible. Vérifie ta connexion.')
  return path
}

// ── Réglages du groupe (créateur) : photo et description (migr 088) ─────────

/** PATCH /api/groups/:id ; renvoie le message d'erreur à afficher, ou null. */
export async function updateGroup(groupId: string, patch: { description?: string | null; photo_path?: string | null }) {
  const res = await api(`/api/groups/${groupId}`, { method: 'PATCH', body: JSON.stringify(patch) })
  return res.ok ? null : (res.json.error?.message as string | undefined) ?? 'La modification n’a pas pu être enregistrée. Réessaie.'
}

/** Choisit, recadre, réduit et enregistre la photo du groupe. Renvoie le fichier local (affichage immédiat). */
export async function changeGroupPhoto(groupId: string): Promise<{ path: string; uri: string } | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
  if (!perm.granted) throw new Error('Autorise l’accès aux photos dans les réglages du téléphone.')
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1, allowsEditing: true, aspect: [1, 1] })
  if (res.canceled || !res.assets?.[0]) return null
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Ta session a expiré. Reconnecte-toi.')
  const uri = await shrinkImage(res.assets[0].uri, 512, res.assets[0].width)
  const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 })
  const path = `${groupId}/${user.id}/group-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}.jpg`
  const { error } = await supabase.storage.from('group-media').upload(path, base64ToBytes(base64), { contentType: 'image/jpeg', upsert: false })
  if (error) throw new Error('Envoi de la photo impossible. Vérifie ta connexion.')
  const msg = await updateGroup(groupId, { photo_path: path })
  if (msg) throw new Error(msg)
  return { path, uri }
}

/** URLs signées (1 h) pour afficher les médias, par lot. */
export async function signGroupMedia(paths: string[]) {
  if (!paths.length) return {} as Record<string, string>
  const { data } = await supabase.storage.from('group-media').createSignedUrls(paths, 3600)
  const out: Record<string, string> = {}
  for (const d of data ?? []) if (d.path && d.signedUrl) out[d.path] = d.signedUrl
  return out
}

// ── Mise en forme partagée (liste des discussions + chat) ────────────────────

const NAME_COLORS = ['#1E74E8', '#0F8F4F', '#C2410C', '#7C3AED', '#BE185D', '#0E7490', '#A16207', '#4D7C0F']

/** Couleur stable par membre (nom et avatar), comme dans les messageries. */
export function colorFor(id: string) {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return NAME_COLORS[h % NAME_COLORS.length]!
}

export function initials(name: string | null | undefined) {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  return ((parts[0]![0] ?? '') + (parts.length > 1 ? parts[parts.length - 1]![0] ?? '' : '')).toUpperCase()
}

export function hhmm(iso: string) {
  const d = new Date(iso)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

/** « Aujourd'hui », « Hier », puis « lundi 24 novembre ». */
export function dayLabel(iso: string) {
  const d = new Date(iso); const today = new Date()
  const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1)
  if (sameDay(d, today)) return "Aujourd'hui"
  if (sameDay(d, yesterday)) return 'Hier'
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
}

/** Heure dans la liste des discussions : 14:05, Hier, lun., 24/11. */
export function listTime(iso: string) {
  const d = new Date(iso); const today = new Date()
  const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1)
  if (sameDay(d, today)) return hhmm(iso)
  if (sameDay(d, yesterday)) return 'Hier'
  if (today.getTime() - d.getTime() < 6 * 86400000) return d.toLocaleDateString('fr-FR', { weekday: 'short' })
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
}

/** Aperçu d'un message : texte, 📷 Photo, 🎤 Message vocal, ou message supprimé. */
export function messagePreview(m: { kind?: string | null; content?: string | null; removed_reason?: string | null }) {
  if (m.removed_reason) return '🚫 Message supprimé'
  if (m.kind === 'image') return m.content ? `📷 ${m.content}` : '📷 Photo'
  if (m.kind === 'audio') return '🎤 Message vocal'
  return m.content ?? ''
}
