import { Platform } from 'react-native'
import Constants from 'expo-constants'
import * as Notifications from 'expo-notifications'
import * as SecureStore from 'expo-secure-store'
import { supabase } from './supabase'

/**
 * Notifications push (migr 088) : messages des groupes et corrections prêtes.
 * Le téléphone obtient un jeton Expo et l'enregistre sur le compte connecté ;
 * le serveur envoie ensuite via le service Expo. Sur Android, il faut que le
 * build contienne les identifiants Firebase (FCM) : sans eux, l'obtention du
 * jeton échoue en silence et l'appli garde ses pastilles + rappels locaux.
 */

const CHANNELS = [
  { id: 'messages', name: 'Messages des groupes' },
  { id: 'corrections', name: 'Corrections prêtes' },
] as const
const ASKED_KEY = 'cognix_push_asked'
let currentToken: string | null = null

async function ensureChannels() {
  if (Platform.OS !== 'android') return
  for (const c of CHANNELS) {
    await Notifications.setNotificationChannelAsync(c.id, {
      name: c.name, importance: Notifications.AndroidImportance.HIGH, vibrationPattern: [0, 180, 100, 180],
    }).catch(() => null)
  }
}

export type PushResult = 'ok' | 'denied' | 'unavailable'

/**
 * Enregistre ce téléphone pour les notifications du compte connecté.
 * `ask` : demande l'autorisation si elle n'a pas encore été donnée.
 */
export async function registerPush(ask = false): Promise<PushResult> {
  try {
    await ensureChannels()
    let perm = await Notifications.getPermissionsAsync()
    if (!perm.granted && ask && perm.canAskAgain) perm = await Notifications.requestPermissionsAsync()
    if (!perm.granted) return 'denied'
    const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined
    const projectId = extra?.eas?.projectId ?? Constants.easConfig?.projectId
    const { data: token } = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined)
    if (!token) return 'unavailable'
    currentToken = token
    const { error } = await supabase.rpc('register_push_token', { p_token: token, p_platform: Platform.OS })
    return error ? 'unavailable' : 'ok'
  } catch {
    return 'unavailable'
  }
}

/** À la connexion : demande l'autorisation une seule fois, puis enregistre le jeton à chaque ouverture. */
export async function registerPushOnLogin(): Promise<void> {
  try {
    const asked = await SecureStore.getItemAsync(ASKED_KEY)
    if (!asked) await SecureStore.setItemAsync(ASKED_KEY, '1')
    await registerPush(!asked)
  } catch { /* no-op */ }
}

/** Avant la déconnexion : ce téléphone ne reçoit plus les notifications de ce compte. */
export async function unregisterPush(): Promise<void> {
  try {
    if (!currentToken) {
      const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined
      const projectId = extra?.eas?.projectId ?? Constants.easConfig?.projectId
      const perm = await Notifications.getPermissionsAsync()
      if (perm.granted) currentToken = (await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined)).data
    }
    if (currentToken) await supabase.rpc('unregister_push_token', { p_token: currentToken })
  } catch { /* no-op */ }
  currentToken = null
}
