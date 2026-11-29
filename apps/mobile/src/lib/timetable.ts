import { Platform } from 'react-native'
import * as Notifications from 'expo-notifications'
import { supabase } from './supabase'
import { getReminderSettings } from './reminders'
import { reminderSlot, reminderText, type TimetableEntry } from './timetableTime'

export * from './timetableTime'

/**
 * Emploi du temps de l'élève (migr 088) : cours à l'école et révisions à la
 * maison. Rappels = notifications LOCALES hebdomadaires (sans réseau une fois
 * programmées), coupées par l'interrupteur « Rappels » du profil.
 */

const COLS = 'id, kind, weekday, start_time, end_time, subject_id, label, place, remind_minutes'
const KIND = 'timetable-reminder'
const CHANNEL_ID = 'emploi-du-temps'
// iOS garde 64 notifications programmées au plus (le planning en utilise jusqu'à 7).
const MAX_REMINDERS = 50

export async function listTimetable(): Promise<TimetableEntry[]> {
  const { data, error } = await supabase.from('timetable_entries').select(COLS).order('weekday').order('start_time')
  if (error) throw new Error(error.code === '42P01' || error.code === 'PGRST205' || error.code === 'PGRST204' ? 'L’emploi du temps sera disponible très bientôt.' : 'Ton emploi du temps n’a pas pu être chargé. Vérifie ta connexion.')
  return (data ?? []) as TimetableEntry[]
}

export type TimetableDraft = Omit<TimetableEntry, 'id'> & { id?: string }

export async function saveTimetableEntry(e: TimetableDraft): Promise<TimetableEntry> {
  const row = {
    kind: e.kind, weekday: e.weekday, start_time: e.start_time, end_time: e.end_time,
    subject_id: e.subject_id, label: e.label.trim(), place: e.place?.trim() || null, remind_minutes: e.remind_minutes,
  }
  const q = e.id
    ? supabase.from('timetable_entries').update(row).eq('id', e.id).select(COLS).single()
    : supabase.from('timetable_entries').insert(row).select(COLS).single()
  const { data, error } = await q
  if (error || !data) {
    throw new Error(error?.message?.includes('TIMETABLE_FULL')
      ? 'Ton emploi du temps est plein (120 créneaux).'
      : 'Le créneau n’a pas pu être enregistré. Réessaie.')
  }
  return data as TimetableEntry
}

export async function deleteTimetableEntry(id: string): Promise<void> {
  const { error } = await supabase.from('timetable_entries').delete().eq('id', id)
  if (error) throw new Error('Suppression impossible. Réessaie.')
}

async function cancelOurs() {
  const all = await Notifications.getAllScheduledNotificationsAsync()
  await Promise.all(all
    .filter((n) => (n.content.data as { kind?: string } | null)?.kind === KIND)
    .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)))
}

/** Reprogramme un rappel hebdomadaire par créneau (si l'élève a laissé les rappels activés). */
export async function scheduleTimetableReminders(entries: TimetableEntry[]): Promise<number> {
  try {
    await cancelOurs()
    const settings = await getReminderSettings()
    if (!settings.enabled) return 0
    const perm = await Notifications.getPermissionsAsync()
    if (!perm.granted) return 0
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'Emploi du temps', importance: Notifications.AndroidImportance.HIGH, vibrationPattern: [0, 200, 120, 200],
      })
    }
    let count = 0
    for (const e of entries) {
      if (count >= MAX_REMINDERS) break
      const slot = reminderSlot(e.weekday, e.start_time, e.remind_minutes)
      if (!slot) continue
      const text = reminderText(e)
      await Notifications.scheduleNotificationAsync({
        content: { title: text.title, body: text.body, data: { kind: KIND, url: '/emploi-du-temps' } },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday: slot.expoWeekday, hour: slot.hour, minute: slot.minute, channelId: CHANNEL_ID,
        },
      })
      count++
    }
    return count
  } catch {
    return 0
  }
}

export async function syncTimetableReminders(): Promise<void> {
  try { await scheduleTimetableReminders(await listTimetable()) } catch { /* hors ligne : on garde les rappels */ }
}

export async function clearTimetableReminders(): Promise<void> {
  try { await cancelOurs() } catch { /* no-op */ }
}
