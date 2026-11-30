import { useCallback, useState } from 'react'
import { ScrollView, View, Text, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { isMediaJobActive } from '@alpha-kelassi/types'
import { colors, radius, cardShadow, fonts } from '../../lib/theme'
import { FadeIn } from '../../components/FadeIn'
import { STATUS_LABEL, contentLabel, listGenerations, type StudioCredits, type StudioJob } from '../../lib/studio'

/**
 * Onglet « Studio » : tout ce que Cognix IA crée pour l'élève, en tuiles
 * (podcast à deux voix, vidéo, flashcards) et le tuteur Cognix IA, puis les
 * dernières créations. (Le fichier garde son nom pour ne pas casser les liens.)
 */

type Tile = {
  key: string
  label: string
  hint: string
  icon: keyof typeof Ionicons.glyphMap
  tint: string
  route: string
  /** Clé de disponibilité renvoyée par le serveur (podcast / vidéo). */
  gate?: 'podcast' | 'video'
}

const TILES: Tile[] = [
  { key: 'podcast', label: 'Podcast', hint: 'Deux animateurs t’expliquent le cours', icon: 'mic-outline', tint: '#7C5CFF', route: '/studio/nouveau?type=podcast', gate: 'podcast' },
  { key: 'video', label: 'Vidéo', hint: 'Le cours expliqué en animation', icon: 'film-outline', tint: '#10A37F', route: '/studio/nouveau?type=video', gate: 'video' },
  { key: 'flashcards', label: 'Flashcards', hint: 'Mémorise l’essentiel', icon: 'albums-outline', tint: '#E3A400', route: '/flashcards' },
  { key: 'cognix', label: 'Cognix IA', hint: 'Pose toutes tes questions', icon: 'chatbubbles-outline', tint: colors.primary, route: '/cognix-ia' },
]

export default function StudioHub() {
  const router = useRouter()
  const [jobs, setJobs] = useState<StudioJob[]>([])
  const [credits, setCredits] = useState<StudioCredits | null>(null)
  const [available, setAvailable] = useState<{ podcast: boolean; video: boolean } | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    const res = await listGenerations()
    if (res.ok) {
      setJobs(res.data.jobs.slice(0, 4))
      setCredits(res.data.credits)
      setAvailable(res.data.available ?? { podcast: res.data.studioEnabled, video: res.data.studioEnabled })
    }
    setRefreshing(false)
  }, [])

  useFocusEffect(useCallback(() => { load() }, [load]))

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load() }} tintColor={colors.primary} />}
    >
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Studio</Text>
          <Text style={styles.sub}>Cognix IA transforme tes cours</Text>
        </View>
        {credits && credits.limit !== null && (
          <View style={styles.credits} accessible accessibilityLabel={`${credits.remaining ?? 0} crédits Studio restants ce mois-ci`}>
            <Text style={styles.creditsValue}>{credits.remaining ?? 0}</Text>
            <Text style={styles.creditsLabel}>crédits</Text>
          </View>
        )}
      </View>

      <View style={styles.grid}>
        {TILES.map((t, i) => {
          const closed = Boolean(t.gate && available && !available[t.gate])
          return (
            <FadeIn key={t.key} delay={60 + i * 50} style={styles.cell}>
              <TouchableOpacity
                style={[styles.tile, closed && { opacity: 0.55 }]}
                activeOpacity={0.85}
                disabled={closed}
                onPress={() => router.push(t.route as any)}
                accessibilityRole="button"
                accessibilityLabel={`${t.label} : ${t.hint}${closed ? ' (bientôt disponible)' : ''}`}
              >
                <View style={[styles.tileIcon, { backgroundColor: `${t.tint}1A` }]}>
                  <Ionicons name={t.icon} size={24} color={t.tint} />
                </View>
                <Text style={styles.tileLabel}>{t.label}</Text>
                <Text style={styles.tileHint} numberOfLines={2}>{t.hint}</Text>
                {closed && <View style={styles.soon}><Text style={styles.soonText}>Bientôt</Text></View>}
              </TouchableOpacity>
            </FadeIn>
          )
        })}
      </View>

      <View style={styles.sectionHead}>
        <Text style={styles.section}>Mes créations</Text>
        {jobs.length > 0 && (
          <TouchableOpacity onPress={() => router.push('/studio' as any)}><Text style={styles.seeAll}>TOUT VOIR</Text></TouchableOpacity>
        )}
      </View>
      {jobs.length === 0 ? (
        <Text style={styles.empty}>Tes podcasts et vidéos apparaîtront ici.</Text>
      ) : jobs.map((job) => {
        const active = isMediaJobActive(job.status)
        const tone = job.status === 'completed' ? '#0B8A46' : job.status === 'failed' ? colors.red : colors.primary
        return (
          <TouchableOpacity key={job.id} style={styles.job} onPress={() => router.push(`/studio/${job.id}` as any)} activeOpacity={0.88}>
            <Ionicons name={job.options.contentType === 'podcast' ? 'mic-outline' : 'play-circle-outline'} size={22} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.jobTitle} numberOfLines={1}>{job.source.title}</Text>
              <Text style={[styles.jobMeta, { color: tone }]}>
                {contentLabel(job.options.contentType)} · {STATUS_LABEL[job.status]}{active ? ` · ${job.progress} %` : ''}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        )
      })}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingTop: 56, paddingBottom: 40, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  title: { fontSize: 26, fontFamily: fonts.headingBlack, color: colors.text },
  sub: { fontSize: 13, fontFamily: fonts.regular, color: colors.textMuted, marginTop: 2 },
  credits: { alignItems: 'center', backgroundColor: colors.card, borderRadius: radius.lg, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: colors.cardBorder },
  creditsValue: { fontSize: 18, fontFamily: fonts.heading, color: colors.primary },
  creditsLabel: { fontSize: 10, fontFamily: fonts.body, color: colors.textMuted, textTransform: 'uppercase' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  cell: { width: '48.5%' },
  tile: { backgroundColor: colors.card, borderRadius: 22, padding: 16, minHeight: 138, borderWidth: 1, borderColor: colors.cardBorder, ...cardShadow },
  tileIcon: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  tileLabel: { fontSize: 16, fontFamily: fonts.heading, color: colors.text },
  tileHint: { fontSize: 12, fontFamily: fonts.regular, color: colors.textMuted, marginTop: 3, lineHeight: 16 },
  soon: { position: 'absolute', top: 12, right: 12, backgroundColor: colors.primaryTint, borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 3 },
  soonText: { fontSize: 10, fontFamily: fonts.body, color: colors.primary },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 },
  section: { fontSize: 17, fontFamily: fonts.heading, color: colors.text },
  seeAll: { fontSize: 12, fontFamily: fonts.body, color: colors.primary },
  empty: { fontSize: 13, fontFamily: fonts.regular, color: colors.textMuted },
  job: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: radius.lg, padding: 14, borderWidth: 1, borderColor: colors.cardBorder },
  jobTitle: { fontSize: 14, fontFamily: fonts.body, color: colors.text },
  jobMeta: { fontSize: 12, fontFamily: fonts.body, marginTop: 2 },
})
