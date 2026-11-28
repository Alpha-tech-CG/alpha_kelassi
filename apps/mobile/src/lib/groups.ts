import { Share } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import * as FileSystem from 'expo-file-system/legacy'
import { supabase } from './supabase'
import { API_URL } from './config'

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

export async function pickGroupPhoto(source: 'camera' | 'library') {
  const picker = source === 'camera'
    ? { req: ImagePicker.requestCameraPermissionsAsync, launch: ImagePicker.launchCameraAsync }
    : { req: ImagePicker.requestMediaLibraryPermissionsAsync, launch: ImagePicker.launchImageLibraryAsync }
  const perm = await picker.req()
  if (!perm.granted) throw new Error('Autorisation refusée. Active l’accès dans les réglages du téléphone.')
  const res = await picker.launch({ mediaTypes: ['images'], quality: 0.6, allowsEditing: false })
  if (res.canceled || !res.assets?.[0]) return null
  return res.assets[0]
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

/** URLs signées (1 h) pour afficher les médias, par lot. */
export async function signGroupMedia(paths: string[]) {
  if (!paths.length) return {} as Record<string, string>
  const { data } = await supabase.storage.from('group-media').createSignedUrls(paths, 3600)
  const out: Record<string, string> = {}
  for (const d of data ?? []) if (d.path && d.signedUrl) out[d.path] = d.signedUrl
  return out
}
