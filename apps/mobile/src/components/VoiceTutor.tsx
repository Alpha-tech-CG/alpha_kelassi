import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Modal, View, Text, TouchableOpacity, StyleSheet, Image, Animated, Easing, Platform, ScrollView, ActivityIndicator,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { fetch as expoFetch } from 'expo/fetch'
import * as FileSystem from 'expo-file-system/legacy'
import {
  useAudioRecorder, useAudioRecorderState, requestRecordingPermissionsAsync, setAudioModeAsync,
  IOSOutputFormat, AudioQuality, type RecordingOptions,
} from 'expo-audio'
import { supabase } from '../lib/supabase'
import { API_URL } from '../lib/config'
import { newRequestKey } from '../lib/billing'
import { colors, fonts } from '../lib/theme'
import { SilenceDetector, speakable, takeSentences } from '../lib/speechText'

/**
 * Conversation vocale avec Cognix (demande des élèves, 29/11) : l'élève parle,
 * Cognix répond à voix haute, puis réécoute — sans toucher l'écran.
 *
 * • Micro : AAC 16 kHz mono (≈ 4 Ko/s) sur Android, WAV 16 kHz sur iPhone,
 *   formats lus directement par Gemini. Fin de phrase détectée au niveau sonore.
 * • Réponse : flux /api/ai/chat (mode vocal : transcription + réponse courte,
 *   sans formules) ; chaque phrase est lue dès qu'elle arrive par la synthèse
 *   vocale du téléphone (expo-speech : gratuite, sans réseau, sans délai).
 */

type SpeechModule = typeof import('expo-speech')
let speechMod: SpeechModule | null | undefined
/** expo-speech est natif (build 1.0.21+) : sans lui, Cognix répond par écrit seulement. */
function getSpeech(): SpeechModule | null {
  if (speechMod === undefined) {
    try { speechMod = require('expo-speech') as SpeechModule } catch { speechMod = null }
  }
  return speechMod
}

const VOICE_RECORDING: RecordingOptions = {
  extension: '.aac',
  sampleRate: 16000,
  numberOfChannels: 1,
  bitRate: 32000,
  isMeteringEnabled: true,
  android: { extension: '.aac', outputFormat: 'aac_adts', audioEncoder: 'aac', sampleRate: 16000 },
  ios: {
    extension: '.wav', outputFormat: IOSOutputFormat.LINEARPCM, audioQuality: AudioQuality.HIGH, sampleRate: 16000,
    linearPCMBitDepth: 16, linearPCMIsBigEndian: false, linearPCMIsFloat: false,
  },
  web: { mimeType: 'audio/webm', bitsPerSecond: 32000 },
}
const VOICE_MIME = Platform.OS === 'ios' ? 'audio/wav' : Platform.OS === 'web' ? 'audio/webm' : 'audio/aac'
const MAX_TURN_MS = 60_000

type Phase = 'idle' | 'listening' | 'thinking' | 'speaking'

interface Turn {
  buffer: string
  answer: string
  transcript: string
  pending: number
  streamDone: boolean
  cancelled: boolean
  finished: boolean
}

export function VoiceTutor({
  visible, onClose, sessionId, onSession, onExchange,
}: {
  visible: boolean
  onClose: () => void
  sessionId: string | null
  onSession: (id: string) => void
  /** Chaque échange terminé est ajouté au fil écrit de la conversation. */
  onExchange: (question: string, answer: string) => void
}) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [listenKey, setListenKey] = useState(0)
  const [stopSignal, setStopSignal] = useState(0)
  const [heard, setHeard] = useState('')
  const [answer, setAnswer] = useState('')
  const [hint, setHint] = useState<string | null>(null)
  const visibleRef = useRef(visible)
  const sessionRef = useRef(sessionId)
  const turnRef = useRef<Turn | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const level = useRef(new Animated.Value(0)).current
  const pulse = useRef(new Animated.Value(0)).current
  const speech = getSpeech()

  useEffect(() => { sessionRef.current = sessionId }, [sessionId])

  const startListening = useCallback(() => {
    setHint(null)
    setPhase('listening')
    setListenKey((k) => k + 1)
  }, [])

  const stopAll = useCallback(() => {
    abortRef.current?.abort()
    if (turnRef.current) turnRef.current.cancelled = true
    speech?.stop().catch(() => null)
  }, [speech])

  useEffect(() => {
    visibleRef.current = visible
    if (visible) { setHeard(''); setAnswer(''); startListening() }
    else { stopAll(); setPhase('idle') }
  }, [visible, startListening, stopAll])

  useEffect(() => () => { stopAll() }, [stopAll])

  // Anneau qui respire pendant que Cognix réfléchit ou parle.
  useEffect(() => {
    if (phase !== 'thinking' && phase !== 'speaking') { pulse.setValue(0); return }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: phase === 'speaking' ? 520 : 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: phase === 'speaking' ? 520 : 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]))
    loop.start()
    return () => loop.stop()
  }, [phase, pulse])

  const onLevel = useCallback((db: number | undefined) => {
    const v = db === undefined ? 0 : Math.max(0, Math.min(1, (db + 55) / 45))
    Animated.timing(level, { toValue: v, duration: 90, useNativeDriver: true }).start()
  }, [level])

  // ── Fin d'un échange ──────────────────────────────────────────────────────
  const finishTurn = useCallback((t: Turn) => {
    if (t.finished) return
    t.finished = true
    if (t.answer.trim()) onExchange(t.transcript || 'Question vocale', t.answer)
    if (!visibleRef.current || t.cancelled) return
    if (getSpeech()) startListening()   // conversation : Cognix réécoute tout seul
    else { setPhase('idle'); setHint('La lecture à voix haute arrive avec la prochaine mise à jour de l’appli. Touche le micro pour continuer.') }
  }, [onExchange, startListening])

  const say = useCallback((t: Turn, sentence: string) => {
    const text = speakable(sentence)
    const S = getSpeech()
    if (!text || t.cancelled || !S) return
    t.pending++
    setPhase('speaking')
    const done = () => {
      t.pending--
      if (t.pending <= 0 && t.streamDone) finishTurn(t)
    }
    S.speak(text, { language: 'fr-FR', rate: 1.02, pitch: 1.0, onDone: done, onError: done, onStopped: () => { t.pending = Math.max(0, t.pending - 1) } })
  }, [finishTurn])

  // ── Envoi de la question enregistrée ─────────────────────────────────────
  const send = useCallback(async (uri: string) => {
    const t: Turn = { buffer: '', answer: '', transcript: '', pending: 0, streamDone: false, cancelled: false, finished: false }
    turnRef.current = t
    setPhase('thinking'); setHeard(''); setAnswer(''); setHint(null)

    const fail = (msg: string) => {
      if (t.cancelled) return
      t.finished = true
      setPhase('idle')
      setHint(msg)
    }

    let token: string | undefined
    try {
      const { data } = await supabase.auth.getSession()
      token = data.session?.access_token
      if (!token) token = (await supabase.auth.refreshSession()).data.session?.access_token
    } catch {}
    if (!token) return fail('Ta session a expiré. Reconnecte-toi.')

    let audio: string
    try {
      audio = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 })
    } catch { return fail('L’enregistrement n’a pas pu être lu. Réessaie.') }
    FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => null)

    const controller = new AbortController()
    abortRef.current = controller
    const timer = setTimeout(() => controller.abort(), 45_000)
    try {
      const res = await expoFetch(`${API_URL}/api/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, 'Idempotency-Key': newRequestKey() },
        body: JSON.stringify({ audio: { data: audio, mimeType: VOICE_MIME }, session_id: sessionRef.current }),
        signal: controller.signal,
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({})) as { error?: { message?: string } | string }
        const msg = typeof err.error === 'object' ? err.error?.message : undefined
        return fail(msg ?? 'Cognix n’a pas pu répondre. Réessaie dans un instant.')
      }
      const sid = res.headers.get('X-Session-Id')
      if (sid && !sessionRef.current) { sessionRef.current = sid; onSession(sid) }

      const apply = (line: string) => {
        if (!line.startsWith('data: ') || t.cancelled) return
        let payload: { text?: string; transcript?: string; error?: string }
        try { payload = JSON.parse(line.slice(6)) } catch { return }
        if (payload.transcript) { t.transcript = payload.transcript; setHeard(payload.transcript) }
        if (payload.text) {
          t.answer += payload.text
          setAnswer(t.answer)
          t.buffer += payload.text
          const { ready, rest } = takeSentences(t.buffer)
          t.buffer = rest
          ready.forEach((s) => say(t, s))
        }
        // Réponse coupée par le serveur (limite du jour…) : on l'affiche au lieu de rester muet.
        if (typeof payload.error === 'string' && !t.answer.trim()) { t.cancelled = true; setPhase('idle'); setHint(payload.error) }
      }

      const reader = res.body?.getReader?.()
      if (reader) {
        const decoder = new TextDecoder()
        let buf = ''
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buf += decoder.decode(value, { stream: true })
          const lines = buf.split('\n')
          buf = lines.pop() ?? ''
          lines.forEach(apply)
        }
        if (buf) apply(buf)
      } else {
        (await res.text()).split('\n').forEach(apply)
      }
      if (t.cancelled) return
      if (!t.answer.trim()) return fail('Je n’ai pas bien entendu. Touche le micro et répète ta question.')
      const { ready } = takeSentences(t.buffer, true)
      t.buffer = ''
      ready.forEach((s) => say(t, s))
      t.streamDone = true
      if (t.pending === 0) finishTurn(t)
    } catch {
      if (t.answer.trim()) { t.streamDone = true; if (t.pending === 0) finishTurn(t); return }
      fail('Connexion instable. Touche le micro pour réessayer.')
    } finally {
      clearTimeout(timer)
    }
  }, [onSession, say, finishTurn])

  // ── Bouton principal ─────────────────────────────────────────────────────
  function mainAction() {
    if (phase === 'listening') return setStopSignal((n) => n + 1)
    if (phase === 'speaking' || phase === 'thinking') {
      // Interrompre Cognix et reprendre la parole (ce qui a été dit reste dans le fil).
      const t = turnRef.current
      stopAll()
      if (t && !t.finished && t.answer.trim()) { t.finished = true; onExchange(t.transcript || 'Question vocale', t.answer) }
      return startListening()
    }
    startListening()
  }

  function close() {
    const t = turnRef.current
    stopAll()
    if (t && !t.finished && t.answer.trim()) { t.finished = true; onExchange(t.transcript || 'Question vocale', t.answer) }
    onClose()
  }

  const status = phase === 'listening' ? 'Je t’écoute…'
    : phase === 'thinking' ? 'Cognix réfléchit…'
    : phase === 'speaking' ? 'Cognix te répond'
    : 'Touche le micro pour parler'
  const mainIcon = phase === 'listening' ? 'arrow-up' : phase === 'speaking' ? 'hand-left' : 'mic'
  const mainLabel = phase === 'listening' ? 'J’ai fini' : phase === 'speaking' || phase === 'thinking' ? 'Interrompre' : 'Parler'
  const ringScale = phase === 'listening'
    ? level.interpolate({ inputRange: [0, 1], outputRange: [1, 1.45] })
    : pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] })

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close} statusBarTranslucent>
      <View style={styles.screen}>
        <View style={styles.top}>
          <TouchableOpacity onPress={close} hitSlop={12} accessibilityLabel="Fermer la conversation vocale">
            <Ionicons name="chevron-down" size={30} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.topTitle}>Conversation avec Cognix</Text>
          <View style={{ width: 30 }} />
        </View>

        <View style={styles.center}>
          <Animated.View style={[styles.ringOuter, { transform: [{ scale: ringScale }] }]} />
          <Animated.View style={[styles.ringInner, { transform: [{ scale: Animated.add(1, Animated.multiply(Animated.subtract(ringScale, 1), 0.5)) }] }]} />
          <View style={styles.avatarRing}>
            <Image source={require('../../assets/cognix-tutor-avatar.png')} style={styles.avatar} />
          </View>
        </View>

        <Text style={styles.status} accessibilityLiveRegion="polite">{status}</Text>

        <ScrollView style={styles.transcript} contentContainerStyle={{ paddingBottom: 12 }}>
          {!!heard && <Text style={styles.you}><Text style={styles.youLabel}>Toi : </Text>{heard}</Text>}
          {!!answer && <Text style={styles.answer}>{speakable(answer)}</Text>}
          {!!hint && <Text style={styles.hint}>{hint}</Text>}
          {!heard && !answer && !hint && phase === 'listening' && (
            <Text style={styles.tip}>Pose ta question à voix haute, comme à un professeur. Quand tu te tais, Cognix répond.</Text>
          )}
        </ScrollView>

        <View style={styles.controls}>
          <TouchableOpacity style={styles.side} onPress={close} accessibilityRole="button">
            <View style={styles.sideBtn}><Ionicons name="close" size={24} color="#fff" /></View>
            <Text style={styles.sideLabel}>Terminer</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.side} onPress={mainAction} accessibilityRole="button" accessibilityLabel={mainLabel}>
            <View style={[styles.mainBtn, phase === 'listening' && styles.mainBtnLive]}>
              {phase === 'thinking'
                ? <ActivityIndicator color={colors.primary} />
                : <Ionicons name={mainIcon} size={34} color={phase === 'listening' ? '#fff' : colors.primary} />}
            </View>
            <Text style={styles.sideLabel}>{mainLabel}</Text>
          </TouchableOpacity>
          <View style={styles.side} />
        </View>

        {visible && phase === 'listening' && (
          <Listener
            key={listenKey}
            stopSignal={stopSignal}
            onLevel={onLevel}
            onDone={(uri) => send(uri)}
            onNothing={(msg) => { setPhase('idle'); setHint(msg) }}
          />
        )}
      </View>
    </Modal>
  )
}

/** Un tour d'écoute : enregistre dès l'affichage et s'arrête quand l'élève se tait. */
function Listener({ stopSignal, onLevel, onDone, onNothing }: {
  stopSignal: number
  onLevel: (db: number | undefined) => void
  onDone: (uri: string, durationMs: number) => void
  onNothing: (message: string) => void
}) {
  const recorder = useAudioRecorder(VOICE_RECORDING)
  const state = useAudioRecorderState(recorder, 100)
  const detector = useRef(new SilenceDetector())
  const ready = useRef(false)
  const finished = useRef(false)
  const firstSignal = useRef(stopSignal)

  const finish = useCallback(async (send: boolean, manual = false) => {
    if (finished.current) return
    finished.current = true
    const duration = state.durationMillis
    await recorder.stop().catch(() => null)
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => null)
    if (!send) return onNothing('Je n’ai rien entendu. Touche le micro et parle près du téléphone.')
    if (!recorder.uri || duration < 600 || (!manual && !detector.current.heardSpeech)) {
      return onNothing('C’était un peu court. Touche le micro et pose ta question.')
    }
    onDone(recorder.uri, duration)
  }, [recorder, state.durationMillis, onDone, onNothing])

  useEffect(() => {
    ;(async () => {
      const perm = await requestRecordingPermissionsAsync()
      if (!perm.granted) {
        finished.current = true
        return onNothing('Autorise le micro dans les réglages du téléphone pour parler à Cognix.')
      }
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true })
      await recorder.prepareToRecordAsync()
      recorder.record()
      ready.current = true
    })().catch(() => { finished.current = true; onNothing('Le micro n’a pas pu démarrer. Réessaie.') })
    return () => {
      if (!finished.current) {
        finished.current = true
        recorder.stop().catch(() => null)
        setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => null)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Niveau sonore → animation + détection de fin de phrase.
  useEffect(() => {
    if (!ready.current || finished.current || !state.isRecording) return
    onLevel(state.metering)
    const verdict = detector.current.push(state.metering, state.durationMillis)
    if (verdict === 'done' || state.durationMillis > MAX_TURN_MS) finish(true)
    else if (verdict === 'nothing') finish(false)
  }, [state.durationMillis, state.metering, state.isRecording, onLevel, finish])

  // Bouton « J'ai fini ».
  useEffect(() => {
    if (stopSignal !== firstSignal.current && ready.current) finish(true, true)
  }, [stopSignal, finish])

  return null
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0B1E3F', paddingTop: Platform.OS === 'ios' ? 54 : 44, paddingBottom: Platform.OS === 'ios' ? 36 : 24 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18 },
  topTitle: { color: '#fff', fontSize: 16, fontFamily: fonts.heading },
  center: { height: 260, alignItems: 'center', justifyContent: 'center', marginTop: 18 },
  ringOuter: { position: 'absolute', width: 210, height: 210, borderRadius: 105, backgroundColor: 'rgba(30,116,232,0.22)' },
  ringInner: { position: 'absolute', width: 170, height: 170, borderRadius: 85, backgroundColor: 'rgba(53,192,240,0.25)' },
  avatarRing: { width: 132, height: 132, borderRadius: 66, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 124, height: 124, borderRadius: 62 },
  status: { color: '#fff', fontSize: 22, fontFamily: fonts.headingBlack, textAlign: 'center', marginTop: 8 },
  transcript: { flex: 1, marginTop: 14, marginHorizontal: 22 },
  you: { color: 'rgba(255,255,255,0.75)', fontSize: 15, lineHeight: 22, marginBottom: 10 },
  youLabel: { color: colors.yellow, fontWeight: '900' },
  answer: { color: '#fff', fontSize: 17, lineHeight: 26, fontFamily: fonts.regular },
  hint: { color: '#FFE38A', fontSize: 15, lineHeight: 22, marginTop: 10, textAlign: 'center' },
  tip: { color: 'rgba(255,255,255,0.65)', fontSize: 14, lineHeight: 21, textAlign: 'center' },
  controls: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-around', paddingHorizontal: 20, paddingTop: 10 },
  side: { width: 96, alignItems: 'center', gap: 8 },
  sideBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  mainBtn: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', marginTop: -12 },
  mainBtnLive: { backgroundColor: '#E53935' },
  sideLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '800' },
})
