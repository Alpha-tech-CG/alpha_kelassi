/**
 * Remplaçant WEB d'expo-notifications (aperçu de l'appli dans un navigateur).
 * Utilisé uniquement quand Metro bundle pour la plateforme « web » (voir
 * metro.config.js) : sans lui, useLastNotificationResponse plantait la racine
 * de l'appli au démarrage de l'aperçu. Sur téléphone, le vrai module est utilisé.
 */
const denied = { granted: false, status: 'denied', canAskAgain: false, expires: 'never' }

module.exports = {
  AndroidImportance: { DEFAULT: 3, HIGH: 4, LOW: 2, MAX: 5, MIN: 1 },
  SchedulableTriggerInputTypes: { DAILY: 'daily', WEEKLY: 'weekly', DATE: 'date', TIME_INTERVAL: 'timeInterval', CALENDAR: 'calendar' },
  setNotificationHandler: () => {},
  setNotificationChannelAsync: async () => null,
  getPermissionsAsync: async () => denied,
  requestPermissionsAsync: async () => denied,
  scheduleNotificationAsync: async () => 'web-stub',
  cancelScheduledNotificationAsync: async () => {},
  getAllScheduledNotificationsAsync: async () => [],
  useLastNotificationResponse: () => undefined,
  getExpoPushTokenAsync: async () => { throw new Error('Pas de notifications push dans l’aperçu web') },
  addNotificationReceivedListener: () => ({ remove() {} }),
}
