import { useCallback, useEffect, useRef, useState } from 'react'
import { ScrollView, View, Text, TouchableOpacity, StyleSheet, Alert, AppState } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { MEDIA_STYLE_META, isMediaJobActive, mediaStageIndexFor, mediaStagesFor, type MediaStyle } from '@alpha-kelassi/types'
import { colors, radius, cardShadow, fonts } from '../../lib/theme'
import { BackButton, BACK_BUTTON_WIDTH } from '../../components/BackButton'
import { CognixLoader, LoaderDots } from '../../components/CognixLoader'
import { StudioPlayer } from '../../components/StudioPlayer'
import {
  STATUS_LABEL, cancelGeneration, contentLabel, formatRemaining, getGeneration, retryGeneration, type StudioJob,
} from '../../lib/studio'

const POLL_MS = 3000

/**
 * Une génération : progression, puis lecture du résultat. Le script n'est
 * plus montré : tout s'enchaîne jusqu'au fichier final.
 */
export default function StudioJobScreen() {
  const { jobId } = useLocalSearchParams<{ jobId: string }>()
  const router = useRouter()
  const [job, setJob] = useState<StudioJob | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<'retry' | 'cancel' | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const load = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current)
    if (!jobId) return
    const res = await getGeneration(jobId)
    if (res.ok) {
      setError(null)
      setJob(res.data)
      if (isMediaJobActive(res.data.status)) timer.current = setTimeout(load, POLL_MS)
    } else if (res.error.status === 0) {
      timer.current = setTimeout(load, POLL_MS * 3)   // réseau coupé : on réessaie sans effacer l'écran
    } else {
      setError(res.error.message)
    }
  }, [jobId])

  useEffect(() => {
    load()
    // Retour au premier plan : la génération a pu avancer pendant que l'élève était ailleurs.
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') load() })
    return () => { sub.remove(); if (timer.current) clearTimeout(timer.current) }
  }, [load])

  async function retry(from: 'script' | 'media') {
    if (!job) return
    setBusy('retry')
    const res = await retryGeneration(job.id, from)
    setBusy(null)
    if (!res.ok) { Alert.alert('Relance impossible', res.error.message); return }
    setJob(res.data)
    load()
  }

  function confirmRegenerate() {
    if (!job) return
    Alert.alert('Tout recommencer ?', `Cognix IA réécrit et refait ${job.options.contentType === 'podcast' ? 'le podcast' : 'la vidéo'} depuis le début. Cela utilise de nouveaux crédits.`, [
      { text: 'Non', style: 'cancel' },
      { text: 'Recommencer', onPress: () => retry('script') },
    ])
  }

  function confirmCancel() {
    if (!job) return
    Alert.alert('Annuler cette génération ?', 'Les crédits réservés te seront rendus.', [
      { text: 'Non', style: 'cancel' },
      {
        text: 'Annuler', style: 'destructive', onPress: async () => {
          setBusy('cancel')
          const res = await cancelGeneration(job.id)
          setBusy(null)
          if (res.ok) setJob(res.data)
          else Alert.alert('Oups', res.error.message)
        },
      },
    ])
  }

  if (!job) {
    return error ? (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.secondary} onPress={() => router.back()}><Text style={styles.secondaryText}>Retour</Text></TouchableOpacity>
      </View>
    ) : <CognixLoader label="Chargement…" />
  }

  const isPodcast = job.options.contentType === 'podcast'
  const type = isPodcast ? 'podcast' : 'video'
  const active = isMediaJobActive(job.status)
  const stages = mediaStagesFor(type)
  const stage = mediaStageIndexFor(type, job.status, job.progress)
  const remaining = formatRemaining(job.estimatedTimeRemaining)
  const styleLabel = MEDIA_STYLE_META[job.options.style as MediaStyle]?.label ?? job.options.style
  const title = job.script && 'title' in job.script ? job.script.title : job.source.title

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <BackButton label="Studio" onPress={() => router.replace('/studio' as any)} />
          <View style={{ width: BACK_BUTTON_WIDTH }} />
        </View>

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.meta}>
          {contentLabel(job.options.contentType)}{isPodcast ? '' : ` · ${styleLabel}`} · {job.options.duration} min{job.options.formats.length ? ` · ${job.options.formats.join(', ')}` : ''}
        </Text>

        {job.status !== 'canceled' && job.status !== 'completed' && (
          <View style={styles.progressCard}>
            <View style={styles.progressHead}>
              <Text style={styles.status}>{STATUS_LABEL[job.status]}</Text>
              {active && <Text style={styles.percent}>{job.progress} %</Text>}
            </View>
            <View style={styles.bar}><View style={[styles.barFill, { width: `${Math.max(3, job.progress)}%` }, job.status === 'failed' && { backgroundColor: colors.red }]} /></View>
            <View style={{ gap: 6, marginTop: 6 }}>
              {stages.map((s, i) => {
                const done = i < stage
                const current = i === stage && job.status !== 'failed'
                return (
                  <View key={s.key} style={styles.stage}>
                    <Ionicons
                      name={done ? 'checkmark-circle' : current ? 'ellipse' : 'ellipse-outline'}
                      size={16} color={done ? '#0B8A46' : current ? colors.primary : colors.outlineVariant}
                    />
                    <Text style={[styles.stageText, current && { color: colors.text, fontFamily: fonts.body }]}>{s.label}</Text>
                  </View>
                )
              })}
            </View>
            {active && (
              <Text style={styles.hint}>
                {remaining ? `Temps restant : ${remaining}. ` : ''}Tu peux quitter l’écran : {isPodcast ? 'ton podcast' : 'ta vidéo'} t’attendra dans le Studio.
              </Text>
            )}
            {active && <View style={{ alignItems: 'center', marginTop: 6 }}><LoaderDots /></View>}
          </View>
        )}

        {error && <Text style={styles.errorText}>{error}</Text>}

        {job.status === 'awaiting_script_approval' && (
          // Ancien parcours (relecture du script) : on lance directement.
          <TouchableOpacity style={styles.primary} onPress={() => retry('media')} disabled={busy !== null}>
            <Text style={styles.primaryText}>Lancer la génération</Text>
          </TouchableOpacity>
        )}

        {job.status === 'failed' && (
          <View style={styles.failCard}>
            <Text style={styles.failText}>{job.error?.message ?? 'La génération a échoué.'}</Text>
            {job.credits.status === 'refunded' && <Text style={styles.hint}>Tes crédits t’ont été rendus.</Text>}
            <View style={styles.row}>
              {job.script && (
                <TouchableOpacity style={styles.primarySmall} onPress={() => retry('media')} disabled={busy !== null}>
                  <Text style={styles.primarySmallText}>Relancer</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity style={styles.secondary} onPress={() => retry('script')} disabled={busy !== null}>
                <Text style={styles.secondaryText}>Tout recommencer</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {job.status === 'canceled' && <Text style={styles.hint}>Cette génération a été annulée.</Text>}

        {job.status === 'completed' && <StudioPlayer job={job} onRegenerate={confirmRegenerate} />}

        {job.status === 'completed' && job.script && 'summary' in job.script && (
          <View style={styles.summary}>
            <Text style={styles.summaryTitle}>Résumé</Text>
            <Text style={styles.summaryText}>{job.script.summary}</Text>
          </View>
        )}

        {active && (
          <TouchableOpacity style={styles.link} onPress={confirmCancel} disabled={busy !== null}>
            <Ionicons name="close-circle-outline" size={16} color={colors.red} />
            <Text style={[styles.linkText, { color: colors.red }]}>Annuler la génération</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  content: { padding: 20, paddingTop: 0, paddingBottom: 60, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 56 },
  title: { fontSize: 22, fontFamily: fonts.headingBlack, color: colors.text },
  meta: { fontSize: 13, fontFamily: fonts.regular, color: colors.textMuted, marginTop: -6 },
  progressCard: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: colors.cardBorder, gap: 8, ...cardShadow },
  progressHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  status: { fontSize: 15, fontFamily: fonts.heading, color: colors.text },
  percent: { fontSize: 14, fontFamily: fonts.body, color: colors.primary },
  bar: { height: 8, borderRadius: 4, backgroundColor: colors.primaryTint, overflow: 'hidden' },
  barFill: { height: 8, backgroundColor: colors.primary, borderRadius: 4 },
  stage: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stageText: { fontSize: 13, fontFamily: fonts.regular, color: colors.textMuted },
  hint: { fontSize: 12, fontFamily: fonts.regular, color: colors.textMuted, lineHeight: 17 },
  errorText: { backgroundColor: '#FDECEC', color: colors.red, borderRadius: radius.md, padding: 12, fontSize: 13, fontFamily: fonts.regular },
  failCard: { backgroundColor: '#FDECEC', borderRadius: radius.lg, padding: 16, gap: 8 },
  failText: { fontSize: 14, fontFamily: fonts.body, color: colors.text },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  summary: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: colors.cardBorder, gap: 6 },
  summaryTitle: { fontSize: 15, fontFamily: fonts.heading, color: colors.text },
  summaryText: { fontSize: 13, fontFamily: fonts.regular, color: colors.textMuted, lineHeight: 19 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center', paddingVertical: 10 },
  linkText: { fontSize: 13, fontFamily: fonts.body, color: colors.primary },
  primary: { backgroundColor: colors.primary, borderRadius: radius.lg, paddingVertical: 15, alignItems: 'center' },
  primaryText: { color: '#fff', fontSize: 15, fontFamily: fonts.body },
  primarySmall: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 10, paddingHorizontal: 16 },
  primarySmallText: { color: '#fff', fontSize: 13, fontFamily: fonts.body },
  secondary: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.cardBorder, paddingVertical: 10, paddingHorizontal: 16, alignItems: 'center' },
  secondaryText: { color: colors.text, fontSize: 14, fontFamily: fonts.body },
})
