import { View, Text, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../lib/theme'

// Version 1.0.20 : pas de module audio natif dans ce build. Les messages vocaux
// arrivent avec la 1.0.21 (le vrai composant vit sur la branche supabase).
export const VOICE_ENABLED = false

export function fmtDuration(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export function VoicePlayer({ durationMs, tint }: { uri: string | undefined; durationMs?: number | null; tint: string }) {
  return (
    <View style={styles.box}>
      <Ionicons name="mic" size={18} color={tint} />
      <Text style={styles.text}>Message vocal{durationMs ? ` · ${fmtDuration(durationMs)}` : ''} — mets à jour l’appli pour l’écouter</Text>
    </View>
  )
}

export function VoiceRecorder(_: { onCancel: () => void; onDone: (uri: string, durationMs: number) => void }) {
  return null
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: 240, paddingVertical: 4 },
  text: { flex: 1, fontSize: 13, color: colors.textMuted, fontStyle: 'italic' },
})
