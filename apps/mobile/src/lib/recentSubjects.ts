import * as FileSystem from 'expo-file-system/legacy'
import { pushRecent, type RecentOpen } from './homeSubjects'

/**
 * Matières ouvertes récemment (réglage du téléphone) : l'accueil montre les
 * deux dernières. Enregistré à l'ouverture d'une matière (parcours, domaines,
 * fiche matière).
 */

const FILE = FileSystem.documentDirectory ? `${FileSystem.documentDirectory}cognix-recent-subjects.json` : null
let cache: RecentOpen[] | null = null

export async function getRecentSubjects(): Promise<RecentOpen[]> {
  if (cache) return cache
  try { cache = FILE ? (JSON.parse(await FileSystem.readAsStringAsync(FILE)) as RecentOpen[]) : [] }
  catch { cache = [] }
  return cache
}

export async function markSubjectOpened(subjectId: string | undefined | null): Promise<void> {
  if (!subjectId) return
  const next = pushRecent(await getRecentSubjects(), subjectId, Date.now())
  cache = next
  if (FILE) await FileSystem.writeAsStringAsync(FILE, JSON.stringify(next)).catch(() => null)
}

/** À la déconnexion / changement de compte. */
export async function clearRecentSubjects(): Promise<void> {
  cache = []
  if (FILE) await FileSystem.deleteAsync(FILE, { idempotent: true }).catch(() => null)
}
