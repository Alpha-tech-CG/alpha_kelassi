import { useCallback, useEffect, useRef, useState } from 'react'
import { ScrollView, View, Text, TouchableOpacity, StyleSheet, Alert, AppState } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import {
  MEDIA_PROGRESS_STAGES, MEDIA_STYLE_META, isMediaJobActive, mediaStageIndex, type CourseVideoScript, type MediaStyle,
} from '@alpha-kelassi/types'
import { colors, radius, cardShadow, fonts } from '../../lib/theme'
import { BackButton, BACK_BUTTON_WIDTH } from '../../components/BackButton'
import { CognixLoader, LoaderDots } from '../../components/CognixLoader'
import { StudioScriptEditor } from '../../components/StudioScriptEditor'
import { StudioPlayer } from '../../components/StudioPlayer'
import {
  STATUS_LABEL, cancelGeneration, contentLabel, formatRemaining, getGeneration, retryGeneration, saveScript, type StudioJob,
} from '../../lib/studio'
import { sameScript } from '../../lib/studioScript'

const POLL_MS = 3000

/** Une génération : progression, relecture du script, puis lecture du résultat. */
export default function StudioJobScreen() {
  const { jobId } = useLocalSearchParams<{ jobId: string }>()
  const router = useRouter()
  const [job, setJob] = useState<StudioJob | null>(null)
  const [draft, setDraft] = useState<CourseVideoScript | null>(null)
  const [issues, setIssues] = useState<string[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<'save' | 'approve' | 'retry' | 'cancel' | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const draftRef = useRef<CourseVideoScript | null>(null)
  draftRef.current = draft

  /** Applique la vue du serveur ; le brouillon n'est remplacé que s'il n'a pas été modifié. */
  const jobRef = useRef<StudioJob | null>(null)
  const apply = useCallback((next: StudioJob, force = false) => {
    const prev = jobRef.current
    const untouched = !draftRef.current || !prev?.script || sameScript(draftRef.current, prev.script)
    if (force || untouched || prev?.scriptVersion !== next.scriptVersion) setDraft(next.script)
    jobRef.current = next
    setJob(next)
  }, [])

  const load = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current)
    if (!jobId) return
    const res = await getGeneration(jobId)
    if (res.ok) {
      setError(null)
      apply(res.data)
      if (isMediaJobActive(res.data.status)) timer.current = setTimeout(load, POLL_MS)
    } else if (res.error.status === 0) {
      timer.current = setTimeout(load, POLL_MS * 3)   // réseau coupé : on réessaie sans effacer l'écran
    } else {
      setError(res.error.message)
    }
  }, [jobId, apply])

  useEffect(() => {
    load()
    // Retour au premier plan : la génération a pu avancer pendant que l'élève était ailleurs.
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') load() })
    return () => { sub.remove(); if (timer.current) clearTimeout(timer.current) }
  }, [load])

  async function submitScript(approve: boolean) {
    if (!job || !draft) return
    setBusy(approve ? 'approve' : 'save')
    setIssues(null)
    const res = await saveScript(job.id, draft, job.scriptVersion, approve)
    setBusy(null)
    if (res.ok) {
      apply(res.data, true)
      if (approve) load()
      return
    }
    if (res.error.issues?.length) setIssues(res.error.issues)
    if (res.error.code === 'SCRIPT_CONFLICT') {
      Alert.alert('Script modifié ailleurs', res.error.message, [{ text: 'Recharger', onPress: async () => { const r = await getGeneration(job.id); if (r.ok) apply(r.data, true) } }])
      return
    }
    // Voix ou vidéo pas encore ouvertes : le script, lui, est bien enregistré.
    if (res.error.code === 'SPEECH_NOT_CONFIGURED' || res.error.code === 'VIDEO_NOT_CONFIGURED') {
      const r = await getGeneration(job.id)
      if (r.ok) apply(r.data, true)
    }
    Alert.alert(approve ? 'Génération impossible' : 'Enregistrement impossible', res.error.message)
  }

  async function retry(from: 'script' | 'media') {
    if (!job) return
    setBusy('retry')
    const res = await retryGeneration(job.id, from)
    setBusy(null)
    if (!res.ok) { Alert.alert('Relance impossible', res.error.message); return }
    apply(res.data, true)
    load()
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
          if (res.ok) apply(res.data, true)
          else Alert.alert('Oups', res.error.message)
        },
      },
    ])
  }

  function confirmRewrite() {
    Alert.alert('Réécrire le script ?', 'Cognix IA propose un nouveau script. Tes modifications seront perdues. C’est gratuit.', [
      { text: 'Non', style: 'cancel' },
      { text: 'Réécrire', onPress: () => retry('script') },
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

  const active = isMediaJobActive(job.status)
  const awaiting = job.status === 'awaiting_script_approval'
  const dirty = Boolean(draft && job.script && !sameScript(draft, job.script))
  const stage = mediaStageIndex(job.status)
  const remaining = formatRemaining(job.estimatedTimeRemaining)
  const styleLabel = MEDIA_STYLE_META[job.options.style as MediaStyle]?.label ?? job.options.style

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={[styles.content, awaiting && { paddingBottom: 170 }]} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <BackButton label="Studio" onPress={() => router.replace('/studio' as any)} />
          <View style={{ width: BACK_BUTTON_WIDTH }} />
        </View>

        <Text style={styles.title}>{job.script?.title ?? job.source.title}</Text>
        <Text style={styles.meta}>
          {contentLabel(job.options.contentType)} · {styleLabel} · {job.options.duration} min{job.options.formats.length ? ` · ${job.options.formats.join(', ')}` : ''}
        </Text>

        {job.status !== 'canceled' && job.status !== 'completed' && (
          <View style={styles.progressCard}>
            <View style={styles.progressHead}>
              <Text style={styles.status}>{STATUS_LABEL[job.status]}</Text>
              {active && <Text style={styles.percent}>{job.progress} %</Text>}
            </View>
            <View style={styles.bar}><View style={[styles.barFill, { width: `${Math.max(3, job.progress)}%` }, job.status === 'failed' && { backgroundColor: colors.red }]} /></View>
            <View style={{ gap: 6, marginTop: 6 }}>
              {MEDIA_PROGRESS_STAGES.map((s, i) => {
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
            {active && remaining && <Text style={styles.hint}>Temps restant : {remaining}. Tu peux quitter l’écran, la création continue.</Text>}
            {active && <View style={{ alignItems: 'center', marginTop: 6 }}><LoaderDots /></View>}
          </View>
        )}

        {error && <Text style={styles.errorText}>{error}</Text>}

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
              <TouchableOpacity style={styles.secondary} onPress={confirmRewrite} disabled={busy !== null}>
                <Text style={styles.secondaryText}>Réécrire le script</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {job.status === 'canceled' && <Text style={styles.hint}>Cette génération a été annulée.</Text>}

        {job.status === 'completed' && <StudioPlayer job={job} onRegenerate={() => retry('media')} />}

        {awaiting && draft && (
          <>
            <Text style={styles.section}>Relis ton script</Text>
            <Text style={styles.hint}>Corrige ce que tu veux, puis valide : la voix et la vidéo se créent ensuite.</Text>
            <StudioScriptEditor script={draft} onChange={(fn) => setDraft((d) => (d ? fn(d) : d))} issues={issues} />
            <TouchableOpacity style={styles.link} onPress={confirmRewrite} disabled={busy !== null}>
              <Ionicons name="sparkles-outline" size={16} color={colors.primary} />
              <Text style={styles.linkText}>Proposer un autre script</Text>
            </TouchableOpacity>
          </>
        )}

        {(active || awaiting) && (
          <TouchableOpacity style={styles.link} onPress={confirmCancel} disabled={busy !== null}>
            <Ionicons name="close-circle-outline" size={16} color={colors.red} />
            <Text style={[styles.linkText, { color: colors.red }]}>Annuler la génération</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {awaiting && draft && (
        <View style={styles.footer}>
          {dirty && (
            <TouchableOpacity style={styles.secondaryWide} onPress={() => submitScript(false)} disabled={busy !== null}>
              {busy === 'save' ? <LoaderDots /> : <Text style={styles.secondaryText}>Enregistrer</Text>}
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.primary} onPress={() => submitScript(true)} disabled={busy !== null}>
            {busy === 'approve' ? <LoaderDots color="#fff" /> : (
              <Text style={styles.primaryText}>Valider et générer{job.credits.cost ? ` · ${job.credits.cost} crédit${job.credits.cost > 1 ? 's' : ''}` : ''}</Text>
            )}
          </TouchableOpacity>
        </View>
      )}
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
  section: { fontSize: 17, fontFamily: fonts.heading, color: colors.text, marginTop: 6 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center', paddingVertical: 10 },
  linkText: { fontSize: 13, fontFamily: fonts.body, color: colors.primary },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, paddingBottom: 26, gap: 8, backgroundColor: colors.background, borderTopWidth: 1, borderTopColor: colors.cardBorder },
  primary: { backgroundColor: colors.primary, borderRadius: radius.lg, paddingVertical: 15, alignItems: 'center' },
  primaryText: { color: '#fff', fontSize: 15, fontFamily: fonts.body },
  primarySmall: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 10, paddingHorizontal: 16 },
  primarySmallText: { color: '#fff', fontSize: 13, fontFamily: fonts.body },
  secondary: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.cardBorder, paddingVertical: 10, paddingHorizontal: 16, alignItems: 'center' },
  secondaryWide: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.cardBorder, paddingVertical: 13, alignItems: 'center' },
  secondaryText: { color: colors.text, fontSize: 14, fontFamily: fonts.body },
})
