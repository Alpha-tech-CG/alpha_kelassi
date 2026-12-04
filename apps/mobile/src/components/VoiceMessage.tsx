import { useEffect, useMemo, useRef, useState } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, Pressable } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import {
  useAudioPlayer, useAudioPlayerStatus, useAudioRecorder, useAudioRecorderState,
  RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync,
} from 'expo-audio'
import { colors } from '../lib/theme'
import { waveform } from '../lib/messaging'

/** 1.0.21+ : module audio natif présent (la 1.0.20 reçoit une version sans micro). */
export const VOICE_ENABLED = true

export function fmtDuration(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

const RATES = [1, 1.5, 2] as const

/** Bulle audio : lecture / pause, onde sonore (touchée = avance à cet endroit), durée, vitesse. */
export function VoicePlayer({ uri, durationMs, tint, seed }: { uri: string | undefined; durationMs?: number | null; tint: string; seed?: string }) {
  const player = useAudioPlayer(uri ? { uri } : null)
  const status = useAudioPlayerStatus(player)
  const [rate, setRate] = useState<(typeof RATES)[number]>(1)
  const [width, setWidth] = useState(0)
  const bars = useMemo(() => waveform(seed ?? `${durationMs ?? 0}`), [seed, durationMs])
  const total = (status.duration || (durationMs ?? 0) / 1000) || 0
  const progress = total > 0 ? Math.min(1, status.currentTime / total) : 0
  // Sur ma bulle bleue, la teinte est blanche : icône bleue, piste et durée claires.
  const onDark = tint.toLowerCase() === '#fff' || tint.toLowerCase() === '#ffffff'
  const iconColor = onDark ? colors.primary : '#fff'
  const idle = onDark ? 'rgba(255,255,255,0.4)' : 'rgba(15,27,45,0.18)'

  useEffect(() => {
    if (status.didJustFinish) { player.pause(); player.seekTo(0).catch(() => null) }
  }, [status.didJustFinish, player])

  async function toggle() {
    if (!uri) return
    if (status.playing) return player.pause()
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => null)
    player.setPlaybackRate(rate)
    player.play()
  }

  function cycleRate() {
    const next = RATES[(RATES.indexOf(rate) + 1) % RATES.length]!
    setRate(next)
    player.setPlaybackRate(next)
  }

  function seek(x: number) {
    if (!uri || !total || !width) return
    player.seekTo(Math.max(0, Math.min(1, x / width)) * total).catch(() => null)
  }

  const played = Math.round(progress * bars.length)
  return (
    <View style={styles.player}>
      <TouchableOpacity onPress={toggle} style={[styles.playBtn, { backgroundColor: tint }]} accessibilityLabel={status.playing ? 'Pause' : 'Écouter'}>
        {!uri ? <ActivityIndicator color={iconColor} size="small" />
          : <Ionicons name={status.playing ? 'pause' : 'play'} size={20} color={iconColor} style={!status.playing && { marginLeft: 2 }} />}
      </TouchableOpacity>
      <View style={{ flex: 1 }}>
        <Pressable
          style={styles.wave} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          onPress={(e) => seek(e.nativeEvent.locationX)} accessibilityLabel="Avancer dans le message vocal"
        >
          {bars.map((h, i) => (
            <View key={i} style={[styles.bar, { height: h, backgroundColor: i < played ? tint : idle }]} />
          ))}
        </Pressable>
        <View style={styles.metaRow}>
          <Text style={[styles.dur, onDark && { color: 'rgba(255,255,255,0.85)' }]}>{fmtDuration((status.playing || status.currentTime > 0 ? status.currentTime : total) * 1000)}</Text>
          {(status.playing || rate !== 1) && (
            <TouchableOpacity onPress={cycleRate} hitSlop={8} style={[styles.rate, { backgroundColor: onDark ? 'rgba(255,255,255,0.25)' : 'rgba(15,27,45,0.08)' }]} accessibilityLabel="Vitesse de lecture">
              <Text style={[styles.rateText, { color: onDark ? '#fff' : colors.text }]}>{String(rate).replace('.', ',')}×</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  )
}

/**
 * Barre d'enregistrement : démarre à l'affichage ; « poubelle » annule,
 * « envoyer » renvoie le fichier (m4a) et sa durée.
 */
export function VoiceRecorder({ onCancel, onDone }: { onCancel: () => void; onDone: (uri: string, durationMs: number) => void }) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY)
  const state = useAudioRecorderState(recorder, 250)
  const [ready, setReady] = useState(false)
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    ;(async () => {
      const perm = await requestRecordingPermissionsAsync()
      if (!perm.granted) {
        Alert.alert('Micro', 'Autorise l’accès au micro dans les réglages du téléphone pour envoyer des messages vocaux.')
        return onCancel()
      }
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true })
      await recorder.prepareToRecordAsync()
      recorder.record()
      setReady(true)
    })().catch(() => { Alert.alert('Micro', 'Enregistrement impossible.'); onCancel() })
    return () => { recorder.stop().catch(() => null); setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => null) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function finish(send: boolean) {
    const duration = state.durationMillis
    await recorder.stop().catch(() => null)
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => null)
    if (!send) return onCancel()
    if (!recorder.uri || duration < 700) { onCancel(); return Alert.alert('Message vocal', 'Message trop court.') }
    onDone(recorder.uri, duration)
  }

  return (
    <View style={styles.recBar}>
      <TouchableOpacity onPress={() => finish(false)} hitSlop={10} accessibilityLabel="Annuler l'enregistrement">
        <Ionicons name="trash-outline" size={24} color="#DC2626" />
      </TouchableOpacity>
      <View style={styles.recMid}>
        <View style={[styles.recDot, !ready && { opacity: 0.3 }]} />
        <Text style={styles.recTime}>{fmtDuration(state.durationMillis)}</Text>
        <Text style={styles.recHint}>Enregistrement…</Text>
      </View>
      <TouchableOpacity onPress={() => finish(true)} style={styles.recSend} disabled={!ready} accessibilityLabel="Envoyer le message vocal">
        <Ionicons name="send" size={20} color="#fff" style={{ marginLeft: 3 }} />
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  player: { flexDirection: 'row', alignItems: 'center', gap: 10, width: 240, paddingVertical: 4 },
  playBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  wave: { height: 26, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bar: { width: 3, borderRadius: 1.5 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 },
  dur: { fontSize: 11, color: colors.textMuted },
  rate: { paddingHorizontal: 7, paddingVertical: 1, borderRadius: 8 },
  rateText: { fontSize: 11, fontWeight: '900' },
  recBar: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: 26, paddingLeft: 16, paddingRight: 4, paddingVertical: 4 },
  recMid: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  recDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#DC2626' },
  recTime: { fontSize: 16, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] },
  recHint: { fontSize: 13, color: colors.textMuted },
  recSend: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
})
