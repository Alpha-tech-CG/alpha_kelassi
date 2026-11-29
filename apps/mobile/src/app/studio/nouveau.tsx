import { useEffect, useMemo, useState } from 'react'
import { ScrollView, View, Text, TouchableOpacity, StyleSheet, TextInput, Switch, Alert } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from 'expo-audio'
import {
  MEDIA_DURATIONS, MEDIA_FORMATS, MEDIA_FORMAT_META, MEDIA_LIMITS, MEDIA_STYLES, MEDIA_STYLE_META, MEDIA_VOICE_TONE_LABELS,
  mediaCreditCost, type MediaDuration, type MediaFormat, type MediaStyle, type MediaVoice,
} from '@alpha-kelassi/types'
import { supabase } from '../../lib/supabase'
import { useLevel } from '../../hooks/useLevel'
import { colors, radius, cardShadow, fonts } from '../../lib/theme'
import { BackButton, BACK_BUTTON_WIDTH } from '../../components/BackButton'
import { CognixLoader, LoaderDots } from '../../components/CognixLoader'
import { createGeneration, listVoices } from '../../lib/studio'

interface Subject { id: string; name: string }
interface Chapter { id: string; title: string }

const STYLE_SWATCH: Record<MediaStyle, { bg: string; ink: string; accent: string }> = {
  tableau_blanc: { bg: '#FBFBF8', ink: '#1F2937', accent: '#1D4ED8' },
  minimal_moderne: { bg: '#F8FAFC', ink: '#0F172A', accent: '#2563EB' },
  cartoon_educatif: { bg: '#FFF6E5', ink: '#1E1B4B', accent: '#F97316' },
  anime_educatif: { bg: '#FDF2F8', ink: '#1E1B4B', accent: '#EC4899' },
  corporate: { bg: '#FFFFFF', ink: '#0F172A', accent: '#1E3A8A' },
}

function Chip({ on, label, onPress, disabled }: { on: boolean; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <TouchableOpacity disabled={disabled} onPress={onPress} style={[styles.chip, on && styles.chipOn, disabled && { opacity: 0.4 }]} accessibilityState={{ selected: on, disabled }}>
      <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
    </TouchableOpacity>
  )
}

function Row({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        {hint && <Text style={styles.hint}>{hint}</Text>}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.primary, false: colors.outlineVariant }} thumbColor="#fff" />
    </View>
  )
}

/** Création d'une génération : le cours, le style, la voix, la durée et les formats. */
export default function NouveauStudio() {
  const router = useRouter()
  const { level, track, ready } = useLevel()

  const [source, setSource] = useState<'chapter' | 'text'>('chapter')
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [subjectId, setSubjectId] = useState<string | null>(null)
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [chapterId, setChapterId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [rights, setRights] = useState(false)

  const [style, setStyle] = useState<MediaStyle>('tableau_blanc')
  const [voices, setVoices] = useState<MediaVoice[] | null>(null)
  const [voiceId, setVoiceId] = useState('')
  const [duration, setDuration] = useState<MediaDuration>(3)
  const [formats, setFormats] = useState<MediaFormat[]>(['9:16'])
  const [wantVideo, setWantVideo] = useState(true)
  const [wantPodcast, setWantPodcast] = useState(true)
  const [includeQuiz, setIncludeQuiz] = useState(true)
  const [includeSubtitles, setIncludeSubtitles] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const player = useAudioPlayer(null)
  const playerStatus = useAudioPlayerStatus(player)
  const [previewing, setPreviewing] = useState<string | null>(null)

  useEffect(() => {
    listVoices().then((res) => {
      const list = res.ok ? res.data : []
      setVoices(list)
      if (list[0]) setVoiceId((v) => v || list[0]!.id)
    })
  }, [])

  useEffect(() => {
    if (!ready) return
    let q = supabase.from('subjects').select('id, name').order('name')
    if (level) q = q.eq('level', level)
    if (track) q = q.eq('track_type', track)
    q.then(({ data }) => {
      const list = (data ?? []) as Subject[]
      setSubjects(list)
      if (!list.length) setSource('text')
    })
  }, [ready, level, track])

  useEffect(() => {
    setChapterId(null)
    setChapters([])
    if (!subjectId) return
    supabase.from('chapters').select('id, title').eq('subject_id', subjectId).order('order_index')
      .then(({ data }) => setChapters((data ?? []) as Chapter[]))
  }, [subjectId])

  useEffect(() => {
    if (playerStatus.didJustFinish) setPreviewing(null)
  }, [playerStatus.didJustFinish])

  // Arrête l'extrait en quittant l'écran.
  useEffect(() => () => { try { player.pause() } catch { /* lecteur déjà libéré */ } }, [player])

  async function preview(v: MediaVoice) {
    if (!v.sample_url) return
    if (previewing === v.id) { player.pause(); setPreviewing(null); return }
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => null)
    player.replace({ uri: v.sample_url })
    player.play()
    setPreviewing(v.id)
  }

  const cost = mediaCreditCost({ durationMinutes: duration, wantVideo, wantPodcast, formats })
  const sourceReady = source === 'chapter'
    ? Boolean(chapterId)
    : Boolean(title.trim() && text.trim().length >= MEDIA_LIMITS.sourceMinChars && rights)
  const outputReady = wantVideo ? formats.length > 0 : wantPodcast
  const canSubmit = sourceReady && outputReady && Boolean(voiceId) && !submitting

  const chapterTitle = useMemo(() => chapters.find((c) => c.id === chapterId)?.title, [chapters, chapterId])

  async function submit() {
    if (!canSubmit) return
    setSubmitting(true)
    const res = await createGeneration({
      ...(source === 'chapter'
        ? { sourceType: 'chapter' as const, courseSourceId: chapterId! }
        : { sourceType: 'text' as const, title: title.trim(), text, rightsConfirmed: true }),
      style, voiceId, duration,
      contentType: wantVideo && wantPodcast ? 'both' : wantVideo ? 'video' : 'podcast',
      formats: wantVideo ? formats : [],
      includeQuiz, includeSubtitles,
    })
    setSubmitting(false)
    if (!res.ok) { Alert.alert('Création impossible', res.error.message); return }
    if (res.data.clipped) Alert.alert('Cours raccourci', 'Ton cours était très long : seul le début a été utilisé pour le script.')
    router.replace(`/studio/${res.data.jobId}` as any)
  }

  if (!ready || voices === null) return <CognixLoader />

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <BackButton />
          <Text style={styles.title}>Nouvelle création</Text>
          <View style={{ width: BACK_BUTTON_WIDTH }} />
        </View>

        {/* 1. Le cours */}
        <Text style={styles.label}>1 · Le cours</Text>
        <View style={styles.chips}>
          <Chip on={source === 'chapter'} label="Un chapitre" onPress={() => setSource('chapter')} disabled={!subjects.length} />
          <Chip on={source === 'text'} label="Coller mon cours" onPress={() => setSource('text')} />
        </View>
        {source === 'chapter' ? (
          <>
            <View style={styles.chips}>
              {subjects.map((s) => <Chip key={s.id} on={subjectId === s.id} label={s.name} onPress={() => setSubjectId(s.id)} />)}
            </View>
            {subjectId && (
              <View style={styles.chapterList}>
                {chapters.length === 0 && <Text style={styles.hint}>Aucun chapitre dans cette matière.</Text>}
                {chapters.map((c) => (
                  <TouchableOpacity key={c.id} style={[styles.chapter, chapterId === c.id && styles.chapterOn]} onPress={() => setChapterId(c.id)}>
                    <Ionicons name={chapterId === c.id ? 'radio-button-on' : 'radio-button-off'} size={18} color={chapterId === c.id ? colors.primary : colors.textMuted} />
                    <Text style={styles.chapterText} numberOfLines={2}>{c.title}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </>
        ) : (
          <View style={{ gap: 10 }}>
            <TextInput style={styles.input} placeholder="Titre du cours" placeholderTextColor={colors.textMuted} value={title} onChangeText={setTitle} maxLength={MEDIA_LIMITS.titleMaxChars} />
            <TextInput
              style={[styles.input, { minHeight: 160, textAlignVertical: 'top' }]} multiline placeholder="Colle ici le texte de ton cours…"
              placeholderTextColor={colors.textMuted} value={text} onChangeText={setText} maxLength={MEDIA_LIMITS.sourceMaxChars}
            />
            <Text style={styles.hint}>{text.trim().length} / {MEDIA_LIMITS.sourceMinChars} caractères minimum</Text>
            <Row label="J’ai le droit d’utiliser ce texte" hint="Ton propre cours, ou un document que tu as le droit de partager." value={rights} onChange={setRights} />
          </View>
        )}

        {/* 2. Le style */}
        <Text style={styles.label}>2 · Le style</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {MEDIA_STYLES.map((s) => {
            const meta = MEDIA_STYLE_META[s]
            const sw = STYLE_SWATCH[s]
            const on = style === s
            return (
              <TouchableOpacity key={s} disabled={!meta.available} onPress={() => setStyle(s)} style={[styles.styleCard, on && styles.styleCardOn, !meta.available && { opacity: 0.45 }]}>
                <View style={[styles.swatch, { backgroundColor: sw.bg }]}>
                  <View style={{ width: 50, height: 6, borderRadius: 3, backgroundColor: sw.ink }} />
                  <View style={{ width: 34, height: 6, borderRadius: 3, backgroundColor: sw.accent, marginTop: 6 }} />
                  <View style={{ width: 42, height: 6, borderRadius: 3, backgroundColor: sw.ink, opacity: 0.4, marginTop: 6 }} />
                </View>
                <Text style={styles.styleName}>{meta.label}</Text>
                <Text style={styles.styleDesc} numberOfLines={2}>{meta.available ? meta.description : 'Bientôt'}</Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>

        {/* 3. La voix */}
        <Text style={styles.label}>3 · La voix</Text>
        {voices.length === 0 && <Text style={styles.hint}>Les voix ne sont pas disponibles pour le moment.</Text>}
        <View style={{ gap: 8 }}>
          {voices.map((v) => {
            const on = voiceId === v.id
            return (
              <TouchableOpacity key={v.id} style={[styles.voice, on && styles.voiceOn]} onPress={() => setVoiceId(v.id)}>
                <Ionicons name={v.gender === 'female' ? 'woman-outline' : 'man-outline'} size={22} color={on ? colors.primary : colors.textMuted} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.voiceName}>{v.label} · {MEDIA_VOICE_TONE_LABELS[v.tone] ?? v.tone}</Text>
                  <Text style={styles.hint} numberOfLines={1}>{v.description}</Text>
                </View>
                <TouchableOpacity disabled={!v.sample_url} onPress={() => preview(v)} style={[styles.listen, !v.sample_url && { opacity: 0.35 }]} accessibilityLabel={previewing === v.id ? `Arrêter l’extrait de ${v.label}` : `Écouter ${v.label}`}>
                  <Ionicons name={previewing === v.id ? 'pause' : 'volume-high-outline'} size={18} color={colors.primary} />
                </TouchableOpacity>
              </TouchableOpacity>
            )
          })}
        </View>

        {/* 4. Durée et formats */}
        <Text style={styles.label}>4 · Durée et formats</Text>
        <View style={styles.chips}>
          {MEDIA_DURATIONS.map((d) => <Chip key={d} on={duration === d} label={`${d} min`} onPress={() => setDuration(d)} />)}
        </View>
        <Row label="Vidéo animée" value={wantVideo} onChange={(v) => { setWantVideo(v); if (!v) setWantPodcast(true) }} />
        {wantVideo && (
          <View style={styles.chips}>
            {MEDIA_FORMATS.map((f) => (
              <Chip key={f} on={formats.includes(f)} label={`${MEDIA_FORMAT_META[f].label}`}
                onPress={() => setFormats((cur) => (cur.includes(f) ? cur.filter((x) => x !== f) : [...cur, f]))} />
            ))}
          </View>
        )}
        <Row label="Podcast (MP3)" hint="À écouter partout, même écran éteint." value={wantPodcast} onChange={(v) => { setWantPodcast(v); if (!v) setWantVideo(true) }} />
        <Row label="Quiz de révision" hint="Une question à la fin de la vidéo." value={includeQuiz} onChange={setIncludeQuiz} />
        <Row label="Sous-titres" value={includeSubtitles} onChange={setIncludeSubtitles} />

        <View style={styles.summary}>
          <Text style={styles.summaryText}>{source === 'chapter' && chapterTitle ? `« ${chapterTitle} »` : 'Ton cours'} · {duration} min</Text>
          <Text style={styles.summaryCost}>{cost} crédit{cost > 1 ? 's' : ''}</Text>
          <Text style={styles.hint}>Débités seulement quand tu valides le script, rendus si la génération échoue.</Text>
        </View>
      </ScrollView>

      <TouchableOpacity style={[styles.cta, !canSubmit && { opacity: 0.45 }]} disabled={!canSubmit} onPress={submit} activeOpacity={0.9}>
        {submitting ? <LoaderDots color="#fff" /> : <Text style={styles.ctaText}>Écrire le script</Text>}
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingTop: 0, paddingBottom: 120, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 56, paddingBottom: 4 },
  title: { fontSize: 20, fontFamily: fonts.headingBlack, color: colors.text },
  label: { fontSize: 15, fontFamily: fonts.heading, color: colors.text, marginTop: 10 },
  hint: { fontSize: 12, fontFamily: fonts.regular, color: colors.textMuted, lineHeight: 17 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.full, backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.cardBorder },
  chipOn: { borderColor: colors.primary, backgroundColor: colors.primaryTint },
  chipText: { fontSize: 13, fontFamily: fonts.body, color: colors.textMuted },
  chipTextOn: { color: colors.primary },
  chapterList: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.cardBorder, padding: 6 },
  chapter: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: radius.md },
  chapterOn: { backgroundColor: colors.primaryTint },
  chapterText: { flex: 1, fontSize: 14, fontFamily: fonts.regular, color: colors.text },
  input: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.cardBorder, padding: 12, fontSize: 14, fontFamily: fonts.regular, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.cardBorder, padding: 12 },
  rowLabel: { fontSize: 14, fontFamily: fonts.body, color: colors.text },
  styleCard: { width: 150, backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 2, borderColor: colors.cardBorder, padding: 10, gap: 6 },
  styleCardOn: { borderColor: colors.primary },
  swatch: { height: 70, borderRadius: radius.md, padding: 12, borderWidth: 1, borderColor: colors.cardBorder },
  styleName: { fontSize: 13, fontFamily: fonts.body, color: colors.text },
  styleDesc: { fontSize: 11, fontFamily: fonts.regular, color: colors.textMuted, lineHeight: 15 },
  voice: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 2, borderColor: colors.cardBorder, padding: 12 },
  voiceOn: { borderColor: colors.primary },
  voiceName: { fontSize: 14, fontFamily: fonts.body, color: colors.text },
  listen: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  summary: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: colors.cardBorder, gap: 4, marginTop: 8, ...cardShadow },
  summaryText: { fontSize: 13, fontFamily: fonts.regular, color: colors.textMuted },
  summaryCost: { fontSize: 22, fontFamily: fonts.heading, color: colors.text },
  cta: { position: 'absolute', left: 20, right: 20, bottom: 28, backgroundColor: colors.primary, borderRadius: radius.lg, paddingVertical: 16, alignItems: 'center', ...cardShadow },
  ctaText: { color: '#fff', fontSize: 15, fontFamily: fonts.body },
})
