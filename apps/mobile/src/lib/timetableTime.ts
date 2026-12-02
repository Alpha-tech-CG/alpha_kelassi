// Emploi du temps : calculs d'horaires (purs, testés sous node).

export type TimetableKind = 'ecole' | 'revision'

export interface TimetableEntry {
  id: string
  kind: TimetableKind
  /** 1 = lundi … 7 = dimanche. */
  weekday: number
  /** « HH:MM » ou « HH:MM:SS » (colonne time de Postgres). */
  start_time: string
  end_time: string
  subject_id: string | null
  label: string
  place: string | null
  /** Minutes avant le début ; null = pas de rappel. */
  remind_minutes: number | null
}

export const WEEKDAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'] as const
export const WEEKDAYS_SHORT = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'] as const

/** « 08:30:00 » → 510 minutes. */
export function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

/** 510 → « 08:30 » (format des colonnes time, et affichage). */
export function fromMinutes(min: number): string {
  const m = ((Math.round(min) % 1440) + 1440) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

/** Jour de la semaine d'une date au format 1 = lundi … 7 = dimanche. */
export function weekdayOf(date: Date): number {
  return ((date.getDay() + 6) % 7) + 1
}

/**
 * Moment du rappel d'un créneau, au format des déclencheurs hebdomadaires
 * d'expo-notifications (1 = dimanche … 7 = samedi). Un cours à 00 h 05 avec un
 * rappel 10 min avant tombe la veille à 23 h 55.
 */
export function reminderSlot(weekday: number, startTime: string, remindMinutes: number | null) {
  if (remindMinutes === null || remindMinutes < 0) return null
  let day = weekday
  let at = toMinutes(startTime) - remindMinutes
  while (at < 0) { at += 1440; day = day === 1 ? 7 : day - 1 }
  return { expoWeekday: (day % 7) + 1, hour: Math.floor(at / 60), minute: at % 60 }
}

/** Texte du rappel. */
export function reminderText(e: Pick<TimetableEntry, 'kind' | 'label' | 'place' | 'start_time' | 'end_time' | 'remind_minutes'>) {
  const start = fromMinutes(toMinutes(e.start_time))
  const end = fromMinutes(toMinutes(e.end_time))
  const when = e.remind_minutes ? `dans ${e.remind_minutes} min` : 'maintenant'
  if (e.kind === 'ecole') {
    return {
      title: `Cours : ${e.label}`,
      body: `À ${start}${e.place ? ` · ${e.place}` : ''} (${when}).`,
    }
  }
  return {
    title: `Révision : ${e.label}`,
    body: `De ${start} à ${end}, ${when}. Ouvre Cognix pour t’y mettre !`,
  }
}

/** Créneaux d'un jour, triés par heure. */
export function entriesOfDay<T extends Pick<TimetableEntry, 'weekday' | 'start_time'>>(entries: T[], weekday: number): T[] {
  return entries.filter((e) => e.weekday === weekday).sort((a, b) => toMinutes(a.start_time) - toMinutes(b.start_time))
}

/** Prochain créneau (en cours ou à venir) à partir de `now`, sur les 7 jours. */
export function nextEntry<T extends Pick<TimetableEntry, 'weekday' | 'start_time' | 'end_time'>>(entries: T[], now: Date): { entry: T; inDays: number; ongoing: boolean } | null {
  const today = weekdayOf(now)
  const nowMin = now.getHours() * 60 + now.getMinutes()
  for (let d = 0; d < 7; d++) {
    const day = ((today - 1 + d) % 7) + 1
    for (const e of entriesOfDay(entries, day)) {
      if (d === 0 && toMinutes(e.end_time) <= nowMin) continue
      return { entry: e, inDays: d, ongoing: d === 0 && toMinutes(e.start_time) <= nowMin }
    }
  }
  return null
}
