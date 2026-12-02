// Rappels de révision : notifications LOCALES programmées sur le téléphone à
// partir des séances du planning (aucun serveur, aucun envoi payant, marche
// hors-ligne une fois programmées).
//
// Principe : à chaque ouverture de l'appli et à chaque changement du planning,
// on annule les rappels programmés par Cognix puis on reprogramme un rappel par
// jour des 7 prochains jours qui contient des séances non terminées, à l'heure
// choisie par l'élève (18 h par défaut).
import { Platform } from 'react-native'
import * as Notifications from 'expo-notifications'
import * as SecureStore from 'expo-secure-store'
import { supabase } from './supabase'
import { API_URL } from './config'

const CHANNEL_ID = 'rappels-revision'
const KIND = 'revision-reminder'
const KEY_ENABLED = 'cognix_reminders_enabled'
const KEY_HOUR = 'cognix_reminders_hour'
export const DEFAULT_HOUR = 18

export interface ReminderSession {
  title: string
  scheduled_date: string // YYYY-MM-DD
  is_done: boolean
  subjects?: { name: string } | null
}

export interface ReminderSettings { enabled: boolean; hour: number }

// Affichage quand l'appli est ouverte : bannière + son, comme en arrière-plan.
try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  })
} catch {
  // module natif absent (ancien build) : pas de rappels, pas de plantage
}

export async function getReminderSettings(): Promise<ReminderSettings> {
  try {
    const [e, h] = await Promise.all([SecureStore.getItemAsync(KEY_ENABLED), SecureStore.getItemAsync(KEY_HOUR)])
    const hour = h != null ? Number(h) : DEFAULT_HOUR
    return { enabled: e !== 'false', hour: Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : DEFAULT_HOUR }
  } catch {
    return { enabled: true, hour: DEFAULT_HOUR }
  }
}

export async function saveReminderSettings(s: ReminderSettings): Promise<void> {
  await SecureStore.setItemAsync(KEY_ENABLED, s.enabled ? 'true' : 'false')
  await SecureStore.setItemAsync(KEY_HOUR, String(s.hour))
}

/** Demande l'autorisation d'afficher des notifications (Android 13+ / iOS). */
export async function ensurePermission(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'Rappels de révision',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 200, 120, 200],
      })
    }
    const current = await Notifications.getPermissionsAsync()
    if (current.granted) return true
    if (!current.canAskAgain) return false
    const asked = await Notifications.requestPermissionsAsync()
    return asked.granted
  } catch {
    return false
  }
}

async function cancelOurReminders(): Promise<void> {
  const all = await Notifications.getAllScheduledNotificationsAsync()
  await Promise.all(
    all
      .filter((n) => (n.content.data as { kind?: string } | null)?.kind === KIND)
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  )
}

function bodyFor(list: ReminderSession[]): string {
  const names = [...new Set(list.map((s) => s.subjects?.name || s.title).filter(Boolean))]
  const n = list.length
  const head = `${n} séance${n > 1 ? 's' : ''} de révision prévue${n > 1 ? 's' : ''} aujourd'hui`
  if (names.length === 0) return `${head}. Un petit effort, ça compte !`
  const shown = names.slice(0, 3).join(', ') + (names.length > 3 ? '…' : '')
  return `${head} : ${shown}.`
}

/**
 * Reprogramme les rappels à partir des séances données. Ne demande pas
 * l'autorisation : si elle n'est pas accordée, ne fait rien.
 */
export async function scheduleReminders(sessions: ReminderSession[]): Promise<number> {
  try {
    await cancelOurReminders()
    const settings = await getReminderSettings()
    if (!settings.enabled) return 0
    const perm = await Notifications.getPermissionsAsync()
    if (!perm.granted) return 0
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'Rappels de révision',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 200, 120, 200],
      })
    }

    const byDay = new Map<string, ReminderSession[]>()
    for (const s of sessions) {
      if (s.is_done) continue
      const list = byDay.get(s.scheduled_date) ?? []
      list.push(s)
      byDay.set(s.scheduled_date, list)
    }

    const now = Date.now()
    let count = 0
    for (const [day, list] of byDay) {
      const [y, m, d] = day.split('-').map(Number)
      if (!y || !m || !d) continue
      const when = new Date(y, m - 1, d, settings.hour, 0, 0)
      if (when.getTime() <= now + 60_000) continue // heure déjà passée
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'C\'est l\'heure de réviser',
          body: bodyFor(list),
          data: { kind: KIND, url: '/planning' },
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: CHANNEL_ID },
      })
      count++
    }
    return count
  } catch {
    return 0
  }
}

/** Récupère les séances des 7 prochains jours puis reprogramme les rappels. */
export async function syncRemindersFromServer(): Promise<void> {
  try {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) { await cancelOurReminders(); return }
    const res = await fetch(`${API_URL}/api/planning/sessions?scope=upcoming`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
    if (!res.ok) return
    const json = await res.json()
    await scheduleReminders((json.data ?? []) as ReminderSession[])
  } catch {
    // hors-ligne : on garde les rappels déjà programmés
  }
}

/** À la déconnexion : plus aucun rappel pour l'ancien compte. */
export async function clearReminders(): Promise<void> {
  try { await cancelOurReminders() } catch { /* no-op */ }
}

export { Notifications }
