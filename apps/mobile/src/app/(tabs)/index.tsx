import { useCallback, useEffect, useState } from 'react'
import { ScrollView, View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { useLevel } from '../../hooks/useLevel'
import { colors, radius, cardShadow, LEVEL_LABEL, fonts } from '../../lib/theme'
import { subjectArtwork } from '../../lib/subjectArtwork'
import { SolarIcon } from '../../icons/solar'
import { FadeIn } from '../../components/FadeIn'
import { CognixLoader } from '../../components/CognixLoader'
import { AnnouncementBanner } from '../../components/AnnouncementBanner'
import { useBilling } from '../../hooks/useBilling'
import { useMyPhotos } from '../../lib/profilePhotos'
import { Avatar, CoverHeader } from '../../components/ProfilePhotos'
import { useBadges, badgeLabel, type Badges } from '../../lib/badges'
import { getRecentSubjects } from '../../lib/recentSubjects'
import { pickHomeSubjects, type RecentOpen } from '../../lib/homeSubjects'

interface SubjectVM { id: string; name: string; icon: string | null; progress: number }

// 30/11 : Correction passe dans Tuteur, Classement dans le Profil, Cards dans le Studio ;
// Emploi du temps arrive. Pastilles : corrections prêtes (Tuteur), messages non lus (Groupe).
const ACTIONS: { label: string; icon: string; route: string; badge?: keyof Badges }[] = [
  { label: 'Tuteur',          icon: 'chat',     route: '/tuteurs', badge: 'corrections' },
  { label: 'Groupe',          icon: 'group',    route: '/groupes', badge: 'groups' },
  { label: 'Emploi du temps', icon: 'calendar', route: '/emploi-du-temps' },
  { label: 'Prépa',           icon: 'document', route: '/(tabs)/examens' },
]

export default function HomeScreen() {
  const router = useRouter()
  const { level, track, ready } = useLevel()
  // Formule de l'élève : choisit les annonces qui le visent (gratuit / abonné).
  const { me, loading: billingLoading } = useBilling()
  // Photo de profil et de couverture choisies dans l'onglet Profil.
  const { photos } = useMyPhotos()
  const badges = useBadges()
  // Matières ouvertes récemment (relues à chaque retour sur l'accueil).
  const [recent, setRecent] = useState<RecentOpen[]>([])
  useFocusEffect(useCallback(() => { getRecentSubjects().then((r) => setRecent([...r])).catch(() => null) }, []))
  const [name, setName] = useState('')
  const [xp, setXp] = useState(0)
  const [streak, setStreak] = useState(0)
  const [subjects, setSubjects] = useState<SubjectVM[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!ready) return
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setLoading(false); return }

      const [{ data: profile }, { data: prog }] = await Promise.all([
        supabase.from('users').select('full_name, xp').eq('id', user.id).single(),
        supabase.from('user_progress').select('streak_days').eq('user_id', user.id),
      ])

      setName((profile as { full_name?: string })?.full_name?.split(' ')[0] ?? 'Élève')
      setXp((profile as { xp?: number })?.xp ?? 0)
      setStreak(Math.max(0, ...((prog ?? []) as { streak_days: number }[]).map((p) => p.streak_days)))

      // Matières du parcours + progression réelle
      let sq = supabase.from('subjects').select('id, name, icon').order('name')
      if (level) sq = sq.eq('level', level)
      if (track) sq = sq.eq('track_type', track)
      const { data: subs } = await sq
      const rows = (subs ?? []) as { id: string; name: string; icon: string | null }[]
      const ids = rows.map((s) => s.id)

      const chapters = ids.length ? ((await supabase.from('chapters').select('id, subject_id').in('subject_id', ids)).data ?? []) as any[] : []
      const chIds = chapters.map((c) => c.id)
      const lessons = chIds.length ? ((await supabase.from('lessons').select('id, chapter_id').in('chapter_id', chIds)).data ?? []) as any[] : []
      const lIds = lessons.map((l) => l.id)
      const done = lIds.length ? ((await supabase.from('lesson_progress').select('lesson_id').eq('user_id', user.id).eq('completed', true).in('lesson_id', lIds)).data ?? []) as any[] : []
      const doneSet = new Set(done.map((d) => d.lesson_id))
      const chToSub = new Map(chapters.map((c) => [c.id, c.subject_id]))
      const tot = new Map<string, number>(), dn = new Map<string, number>()
      for (const l of lessons) {
        const sid = chToSub.get(l.chapter_id); if (!sid) continue
        tot.set(sid, (tot.get(sid) ?? 0) + 1)
        if (doneSet.has(l.id)) dn.set(sid, (dn.get(sid) ?? 0) + 1)
      }
      setSubjects(rows.map((s) => {
        const t = tot.get(s.id) ?? 0
        return { id: s.id, name: s.name, icon: s.icon, progress: t ? Math.round(((dn.get(s.id) ?? 0) / t) * 100) : 0 }
      }))
      setLoading(false)
    }
    load()
  }, [ready, level, track])

  if (loading) return <CognixLoader />

  const total = subjects.length
  const started = subjects.filter((s) => s.progress > 0).length
  const overall = total ? Math.round(subjects.reduce((a, s) => a + s.progress, 0) / total) : 0
  const lvl = level ? LEVEL_LABEL[level] : '—'

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
      {/* En-tête arrondi : photo de couverture de l'élève, bleu par défaut */}
      <CoverHeader uri={photos?.coverUrl} style={styles.header}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <TouchableOpacity style={styles.avatar} onPress={() => router.push('/(tabs)/profil')} accessibilityLabel="Mon profil">
              <Avatar uri={photos?.avatarUrl} label={name[0]?.toUpperCase() ?? '?'} size={50} radius={16} background="transparent" textStyle={styles.avatarText} />
              <View style={styles.avatarBadge}><Text style={styles.avatarBadgeText}>{lvl}</Text></View>
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={styles.hello} numberOfLines={1}>Salut, {name} !</Text>
              <View style={styles.chips}>
                <View style={styles.chip}><SolarIcon name="fire" size={12} color="#FDBA31" /><Text style={styles.chipText}>{streak} Jours</Text></View>
                <View style={styles.chip}><SolarIcon name="star" size={12} color={colors.yellow} /><Text style={styles.chipText}>{xp.toLocaleString('fr-FR')} XP</Text></View>
              </View>
            </View>
          </View>
          <TouchableOpacity style={styles.bell}><SolarIcon name="bell" size={22} color="#fff" /></TouchableOpacity>
        </View>

        {/* Carte progression (chevauche le header) */}
        <FadeIn delay={60}>
        <View style={styles.progCard}>
          <View style={styles.progTop}>
            <Text style={styles.progTitle}>PROGRESSION {lvl}</Text>
            <Text style={styles.progCount}>{started} / {total} matières</Text>
          </View>
          <View style={styles.progTrack}><View style={[styles.progFill, { width: `${overall}%` }]} /></View>
          <Text style={styles.progHint}>Continue : {overall}% de ton parcours complété !</Text>
        </View>
        </FadeIn>
      </CoverHeader>

      <View style={styles.body}>
        {/* Annonce de la console admin */}
        {!billingLoading && <AnnouncementBanner plan={me?.plan} />}

        {/* Raccourcis */}
        <View style={styles.actions}>
          {ACTIONS.map((a, i) => {
            const n = a.badge ? badges[a.badge] : 0
            return (
              <FadeIn key={a.label} delay={140 + i * 50} style={styles.action}>
                <TouchableOpacity
                  style={styles.actionInner} onPress={() => router.push(a.route as any)}
                  accessibilityLabel={n ? `${a.label}, ${n} nouveau${n > 1 ? 'x' : ''}` : a.label}
                >
                  <View style={styles.actionBox}>
                    <SolarIcon name={a.icon} size={26} color={colors.primary} />
                    {n > 0 && <View style={styles.badge}><Text style={styles.badgeText}>{badgeLabel(n)}</Text></View>}
                  </View>
                  <Text style={styles.actionLabel} numberOfLines={2}>{a.label}</Text>
                </TouchableOpacity>
              </FadeIn>
            )
          })}
        </View>

        {/* Studio : vidéos et podcasts générés depuis un cours */}
        <FadeIn delay={480}>
          <TouchableOpacity style={styles.studio} activeOpacity={0.9} onPress={() => router.push('/(tabs)/tuteur' as any)}>
            <View style={styles.studioIcon}><SolarIcon name="play" size={24} color="#fff" /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.studioTitle}>Studio : ton cours en vidéo</Text>
              <Text style={styles.studioSub}>Une vidéo animée ou un podcast, créé par Cognix IA à partir de ton chapitre.</Text>
            </View>
          </TouchableOpacity>
        </FadeIn>

        {/* Tes Matières */}
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Tes dernières matières</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/cours')}><Text style={styles.seeAll}>VOIR TOUT</Text></TouchableOpacity>
        </View>
        {subjects.length === 0 ? (
          <Text style={styles.empty}>Choisis ton parcours pour voir tes matières.</Text>
        ) : (
          <View style={styles.grid}>
            {pickHomeSubjects(subjects, recent, 2).map((s, i) => (
              <FadeIn key={s.id} delay={420 + i * 70} style={styles.subjectCell}>
              <TouchableOpacity style={styles.subjectCard} onPress={() => router.push(`/parcours/${s.id}` as any)}>
                <Image source={subjectArtwork(s.name)} style={styles.subjectImg} resizeMode="cover" />
                <Text style={styles.subjectName} numberOfLines={1}>{s.name}</Text>
                <View style={styles.subjectProgRow}>
                  <View style={styles.subjectTrack}><View style={[styles.subjectFill, { width: `${s.progress}%` }]} /></View>
                  <Text style={styles.subjectPct}>{s.progress}%</Text>
                </View>
              </TouchableOpacity>
              </FadeIn>
            ))}
          </View>
        )}

        {/* CTA Cognix */}
        <FadeIn delay={700}>
        <TouchableOpacity style={styles.cta} onPress={() => router.push('/cognix-ia' as any)}>
          <View style={{ flex: 1 }}>
            <Text style={styles.ctaTitle}>Besoin d'aide ?</Text>
            <Text style={styles.ctaSub}>Demande à Cognix, ton tuteur IA !</Text>
            <View style={styles.ctaBtn}><Text style={styles.ctaBtnText}>PARLER À COGNIX →</Text></View>
          </View>
          <Image source={require('../../../assets/cognix-tutor.png')} style={{ width: 104, height: 104, marginVertical: -12 }} resizeMode="contain" />
        </TouchableOpacity>
        </FadeIn>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: colors.primary, paddingTop: 52, paddingBottom: 56, paddingHorizontal: 20, borderBottomLeftRadius: 40, borderBottomRightRadius: 40 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 54, height: 54, borderRadius: 18, backgroundColor: '#ffffff33', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#ffffff80' },
  avatarText: { color: '#fff', fontSize: 22, fontWeight: '800' },
  avatarBadge: { position: 'absolute', bottom: -6, right: -6, backgroundColor: colors.yellow, borderRadius: 10, paddingHorizontal: 5, paddingVertical: 1, borderWidth: 2, borderColor: colors.primary },
  avatarBadgeText: { color: colors.onYellow, fontSize: 9, fontWeight: '800' },
  hello: { color: '#fff', fontSize: 19, fontFamily: fonts.headingBlack },
  chips: { flexDirection: 'row', gap: 8, marginTop: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#ffffff2e', paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.full },
  chipText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  bell: { width: 46, height: 46, borderRadius: 16, backgroundColor: '#ffffff2e', alignItems: 'center', justifyContent: 'center' },
  progCard: { backgroundColor: colors.card, borderRadius: 26, padding: 20, marginTop: 22, ...cardShadow },
  progTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  progTitle: { color: colors.text, fontSize: 13, fontWeight: '900', letterSpacing: 0.3 },
  progCount: { color: colors.primary, fontSize: 13, fontWeight: '900' },
  progTrack: { height: 16, backgroundColor: colors.primaryTint, borderRadius: radius.full, padding: 3, overflow: 'hidden' },
  progFill: { height: '100%', backgroundColor: colors.primary, borderRadius: radius.full },
  progHint: { color: colors.textMuted, fontSize: 11, fontWeight: '700', marginTop: 14 },
  body: { paddingHorizontal: 20, marginTop: 20 },
  calBanner: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: 20, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: colors.cardBorder, ...cardShadow },
  calIcon: { fontSize: 24 },
  calMonth: { fontSize: 14, fontWeight: '900', color: colors.text },
  calHint: { fontSize: 12, color: colors.textMuted, marginTop: 2, fontWeight: '600' },
  calArrow: { fontSize: 16, color: colors.primary, fontWeight: '900' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 18, marginBottom: 28 },
  action: { width: '24%' },
  badge: { position: 'absolute', top: -7, right: -7, minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 5, backgroundColor: '#E53935', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.background },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '900' },
  studio: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.primary, borderRadius: radius.lg, padding: 16, marginTop: 18, ...cardShadow },
  studioIcon: { width: 46, height: 46, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  studioTitle: { color: '#fff', fontSize: 15, fontFamily: fonts.heading },
  studioSub: { color: 'rgba(255,255,255,0.88)', fontSize: 12, fontFamily: fonts.regular, marginTop: 2, lineHeight: 17 },
  actionInner: { alignItems: 'center', gap: 6 },
  actionBox: { width: 56, height: 56, borderRadius: 18, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.cardBorder, ...cardShadow },
  actionLabel: { fontSize: 10, fontWeight: '900', color: colors.textMuted, textTransform: 'uppercase', textAlign: 'center' },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  sectionTitle: { fontSize: 20, fontFamily: fonts.headingBlack, color: colors.text },
  seeAll: { color: colors.primary, fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  empty: { color: colors.textMuted, fontSize: 14, paddingVertical: 20, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  subjectCell: { width: '46%', flexGrow: 1 },
  subjectCard: { backgroundColor: colors.card, borderRadius: 26, padding: 18, borderWidth: 1, borderColor: colors.cardBorder, ...cardShadow },
  subjectImg: { width: '100%', height: 84, borderRadius: 16, marginBottom: 14, backgroundColor: colors.primaryTint },
  subjectName: { fontSize: 15, fontWeight: '900', color: colors.text, marginBottom: 8 },
  subjectProgRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  subjectTrack: { flex: 1, height: 5, backgroundColor: colors.primaryTint, borderRadius: radius.full, overflow: 'hidden' },
  subjectFill: { height: '100%', backgroundColor: colors.primary, borderRadius: radius.full },
  subjectPct: { fontSize: 10, fontWeight: '900', color: colors.primary },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.primary, borderRadius: 32, padding: 24, marginTop: 28, ...cardShadow },
  ctaTitle: { color: '#fff', fontSize: 19, fontFamily: fonts.headingBlack, marginBottom: 4 },
  ctaSub: { color: '#ffffffcc', fontSize: 12, fontWeight: '700', marginBottom: 14 },
  ctaBtn: { alignSelf: 'flex-start', backgroundColor: colors.yellow, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 16 },
  ctaBtnText: { color: colors.onYellow, fontSize: 12, fontWeight: '900' },
})
