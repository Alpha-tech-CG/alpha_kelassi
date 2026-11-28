import { useEffect, useRef, useState } from 'react'
import { AppState, View, Text, StyleSheet, ActivityIndicator } from 'react-native'
import * as Updates from 'expo-updates'
import { colors, fonts } from '../lib/theme'

// Applique les mises à jour OTA DÈS l'ouverture (avant : téléchargées au
// lancement, appliquées seulement au lancement suivant → « ouvre l'appli deux
// fois »). Au démarrage, et au retour après 30 min en arrière-plan :
//   1. on demande au serveur s'il y a une mise à jour (5 s maxi) ;
//   2. s'il y en a une : écran « Mise à jour… », téléchargement (25 s maxi), redémarrage.
// Pas de réseau, serveur lent, erreur : l'appli s'ouvre normalement, jamais bloquée.

const CHECK_TIMEOUT = 5000
const FETCH_TIMEOUT = 25000
const RESUME_AFTER = 30 * 60 * 1000

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), ms))])
}

export function UpdateGate() {
  const [updating, setUpdating] = useState(false)
  const busy = useRef(false)
  const backgroundAt = useRef<number | null>(null)

  async function run() {
    if (busy.current || __DEV__ || !Updates.isEnabled) return
    busy.current = true
    try {
      const check = await withTimeout(Updates.checkForUpdateAsync(), CHECK_TIMEOUT)
      if (!check?.isAvailable) return
      setUpdating(true)
      const fetched = await withTimeout(Updates.fetchUpdateAsync(), FETCH_TIMEOUT)
      if (fetched?.isNew) {
        await Updates.reloadAsync()
        return
      }
      // Trop lent : la mise à jour finira de se télécharger et s'appliquera au prochain lancement.
      setUpdating(false)
    } catch {
      setUpdating(false)
    } finally {
      busy.current = false
    }
  }

  useEffect(() => {
    run()
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') backgroundAt.current = Date.now()
      if (state === 'active' && backgroundAt.current && Date.now() - backgroundAt.current > RESUME_AFTER) {
        backgroundAt.current = null
        run()
      }
    })
    return () => { try { sub.remove() } catch { /* no-op */ } }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!updating) return null
  return (
    <View style={styles.overlay} accessibilityLiveRegion="polite">
      <View style={styles.card}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.title}>Mise à jour de Cognix…</Text>
        <Text style={styles.text}>Quelques secondes : la nouvelle version s'installe.</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(244,248,254,0.97)', alignItems: 'center', justifyContent: 'center', zIndex: 1000, elevation: 1000 },
  card: { alignItems: 'center', paddingHorizontal: 32, gap: 12 },
  title: { fontSize: 19, fontFamily: fonts.headingBlack, color: colors.text, marginTop: 6 },
  text: { fontSize: 14, color: colors.textMuted, textAlign: 'center' },
})
