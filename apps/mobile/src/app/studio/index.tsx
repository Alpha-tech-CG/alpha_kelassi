import { useCallback, useState } from 'react'
import { View, Text, TouchableOpacity, FlatList, StyleSheet, RefreshControl } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { MEDIA_STYLE_META, isMediaJobActive, type MediaStyle } from '@alpha-kelassi/types'
import { colors, radius, cardShadow, fonts } from '../../lib/theme'
import { BackButton, BACK_BUTTON_WIDTH } from '../../components/BackButton'
import { CognixLoader } from '../../components/CognixLoader'
import { STATUS_LABEL, contentLabel, listGenerations, type StudioCredits, type StudioJob } from '../../lib/studio'

/** Studio : crédits du mois et générations de l'élève (vidéos, podcasts). */
export default function StudioScreen() {
  const router = useRouter()
  const [jobs, setJobs] = useState<StudioJob[]>([])
  const [credits, setCredits] = useState<StudioCredits | null>(null)
  const [enabled, setEnabled] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    const res = await listGenerations()
    if (res.ok) {
      setJobs(res.data.jobs)
      setCredits(res.data.credits)
      setEnabled(res.data.studioEnabled)
      setError(null)
    } else {
      setError(res.error.message)
    }
    setLoading(false)
    setRefreshing(false)
  }, [])

  useFocusEffect(useCallback(() => { load() }, [load]))

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <BackButton />
        <Text style={styles.title}>Studio</Text>
        <View style={{ width: BACK_BUTTON_WIDTH }} />
      </View>

      {loading ? <CognixLoader compact /> : (
        <FlatList
          data={jobs}
          keyExtractor={(j) => j.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load() }} tintColor={colors.primary} />}
          ListHeaderComponent={
            <View style={{ gap: 12 }}>
              <View style={styles.hero}>
                <Ionicons name="film-outline" size={28} color="#fff" />
                <Text style={styles.heroTitle}>Transforme un cours en vidéo ou en podcast</Text>
                <Text style={styles.heroSub}>Choisis un chapitre : Cognix IA en fait un podcast où deux animateurs t’expliquent le cours, ou une vidéo animée. Tout se crée tout seul.</Text>
              </View>
              {credits && (
                <View style={styles.credits}>
                  <Text style={styles.creditsTitle}>Crédits du mois</Text>
                  <Text style={styles.creditsValue}>{credits.limit === null ? 'Illimités' : `${credits.remaining ?? 0} / ${credits.limit}`}</Text>
                  <Text style={styles.creditsHint}>Écrire le script est gratuit. Les crédits sont rendus si la génération échoue.</Text>
                </View>
              )}
              {!enabled && <Text style={styles.warn}>Le Studio est momentanément fermé. Réessaie plus tard.</Text>}
              {error && <Text style={styles.warn}>{error}</Text>}
              {jobs.length > 0 && <Text style={styles.section}>Mes créations</Text>}
            </View>
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>Aucune création pour l’instant</Text>
              <Text style={styles.emptySub}>Ta première vidéo de révision t’attend.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const active = isMediaJobActive(item.status)
            const tone = item.status === 'completed' ? '#0B8A46' : item.status === 'failed' ? colors.red : item.status === 'awaiting_script_approval' ? '#C77700' : colors.primary
            return (
              <TouchableOpacity style={styles.card} onPress={() => router.push(`/studio/${item.id}` as any)} activeOpacity={0.88}>
                <View style={styles.cardIcon}>
                  <Ionicons name={item.options.contentType === 'podcast' ? 'mic-outline' : 'play-circle-outline'} size={24} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle} numberOfLines={2}>{item.source.title}</Text>
                  <Text style={styles.cardMeta}>
                    {contentLabel(item.options.contentType)}{item.options.contentType === 'podcast' ? '' : ` · ${MEDIA_STYLE_META[item.options.style as MediaStyle]?.label ?? item.options.style}`} · {item.options.duration} min
                  </Text>
                  <Text style={[styles.status, { color: tone }]}>{STATUS_LABEL[item.status]}{active ? ` · ${item.progress} %` : ''}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </TouchableOpacity>
            )
          }}
        />
      )}

      {enabled && (
        <TouchableOpacity style={styles.fab} onPress={() => router.push('/studio/nouveau' as any)} activeOpacity={0.9}>
          <Text style={styles.fabText}>＋  Créer une vidéo ou un podcast</Text>
        </TouchableOpacity>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 56, paddingHorizontal: 20, paddingBottom: 12 },
  title: { fontSize: 20, fontFamily: fonts.headingBlack, color: colors.text },
  list: { padding: 20, paddingBottom: 120, gap: 12, flexGrow: 1 },
  hero: { backgroundColor: colors.primary, borderRadius: radius.xl, padding: 20, gap: 8 },
  heroTitle: { color: '#fff', fontSize: 18, fontFamily: fonts.heading },
  heroSub: { color: 'rgba(255,255,255,0.9)', fontSize: 13, fontFamily: fonts.regular, lineHeight: 19 },
  credits: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: colors.cardBorder, ...cardShadow },
  creditsTitle: { fontSize: 12, fontFamily: fonts.body, color: colors.textMuted, textTransform: 'uppercase' },
  creditsValue: { fontSize: 24, fontFamily: fonts.heading, color: colors.text, marginTop: 2 },
  creditsHint: { fontSize: 12, fontFamily: fonts.regular, color: colors.textMuted, marginTop: 4, lineHeight: 17 },
  warn: { backgroundColor: '#FFF3E0', color: '#8A5300', borderRadius: radius.md, padding: 12, fontSize: 13, fontFamily: fonts.regular },
  section: { fontSize: 16, fontFamily: fonts.heading, color: colors.text, marginTop: 8 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: radius.lg, padding: 14, borderWidth: 1, borderColor: colors.cardBorder, ...cardShadow },
  cardIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 15, fontFamily: fonts.body, color: colors.text },
  cardMeta: { fontSize: 12, fontFamily: fonts.regular, color: colors.textMuted, marginTop: 2 },
  status: { fontSize: 12, fontFamily: fonts.body, marginTop: 4 },
  empty: { alignItems: 'center', paddingTop: 30 },
  emptyTitle: { fontSize: 16, fontFamily: fonts.body, color: colors.text, marginBottom: 4 },
  emptySub: { fontSize: 13, fontFamily: fonts.regular, color: colors.textMuted },
  fab: { position: 'absolute', left: 20, right: 20, bottom: 28, backgroundColor: colors.primary, borderRadius: radius.lg, paddingVertical: 16, alignItems: 'center', ...cardShadow },
  fabText: { color: '#fff', fontSize: 15, fontFamily: fonts.body },
})
