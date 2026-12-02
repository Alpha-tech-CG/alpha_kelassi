import { useEffect, useState } from 'react'
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert } from 'react-native'
import { useRouter } from 'expo-router'
import { supabase } from '../lib/supabase'
import { api } from '../lib/billing'
import { canChangeOwnClass } from '../lib/classChange'
import { LEVEL_LABEL, colors, fonts, radius, cardShadow } from '../lib/theme'
import { BackButton } from '../components/BackButton'
import { CognixLoader, LoaderDots } from '../components/CognixLoader'

type Track = 'generale' | 'technique'
type Cycle = 'primaire' | 'college' | 'lycee'
interface Series {
  id: string
  code: string
  label: string
  level: string
  track: Track
}

const CYCLE_LEVELS: Record<Exclude<Cycle, 'lycee'>, string[]> = {
  primaire: ['cp1', 'cp2', 'ce1', 'ce2', 'cm1', 'cepe'],
  college: ['sixieme', 'cinquieme', 'quatrieme', 'bepc'],
}
const CYCLES: { value: Cycle; title: string; range: string }[] = [
  { value: 'primaire', title: 'Primaire', range: 'CP1 → CEPE' },
  { value: 'college', title: 'Collège', range: '6e → 3e · BEPC' },
  { value: 'lycee', title: 'Lycée', range: 'Seconde → Terminale · BAC' },
]
const TRACKS: { value: Track; title: string; desc: string }[] = [
  { value: 'generale', title: 'Enseignement général', desc: 'Séries A, C, D' },
  { value: 'technique', title: 'Enseignement technique', desc: 'Séries E, F3, G2, G3, H, BG, R…' },
]

function lyceeYear(level: string): 'Seconde' | 'Première' | 'Terminale' | null {
  if (level.startsWith('seconde')) return 'Seconde'
  if (level.startsWith('premiere')) return 'Première'
  if (level.startsWith('bac_')) return 'Terminale'
  return null
}
const LEVEL_ORDER: Record<string, number> = Object.fromEntries(Object.keys(LEVEL_LABEL).map((level, i) => [level, i]))
const byLevelThenCode = (a: Series, b: Series) =>
  (LEVEL_ORDER[a.level] ?? 99) - (LEVEL_ORDER[b.level] ?? 99) || a.code.localeCompare(b.code)

/**
 * Changement de classe par l'élève (accès réservé — voir lib/classChange.ts).
 * Même parcours que l'inscription (cycle → filière → classe), mais la sélection
 * envoie directement `PATCH /api/account/class`, qui revérifie l'autorisation.
 */
export default function ChangerClasseScreen() {
  const router = useRouter()
  const [allowed, setAllowed] = useState<boolean | null>(null)
  const [allSeries, setAllSeries] = useState<Series[] | null>(null)
  const [currentLevel, setCurrentLevel] = useState<string | null>(null)
  const [cycle, setCycle] = useState<Cycle | null>(null)
  const [track, setTrack] = useState<Track | null>(null)
  const [saving, setSaving] = useState<string | null>(null)

  useEffect(() => {
    ;(async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!canChangeOwnClass(user?.email)) { setAllowed(false); return }
      setAllowed(true)
      const { data: profile } = await supabase.from('users').select('study_level_pref').eq('id', user!.id).maybeSingle()
      setCurrentLevel((profile as { study_level_pref?: string } | null)?.study_level_pref ?? null)
      const { data } = await supabase.from('series').select('id, code, label, level, track')
      setAllSeries(((data ?? []) as Series[]).slice().sort(byLevelThenCode))
    })()
  }, [])

  const classes: Series[] = (allSeries ?? []).filter((s) => {
    if (!cycle) return false
    if (cycle === 'lycee') return s.track === track && lyceeYear(s.level) !== null
    return CYCLE_LEVELS[cycle].includes(s.level)
  })

  async function pickClass(s: Series) {
    if (saving) return
    if (s.level === currentLevel) { router.back(); return }
    Alert.alert(
      'Changer de classe',
      `Passer en ${LEVEL_LABEL[s.level] ?? s.code} ? Ton espace (cours, exercices, classements) suivra ta nouvelle classe.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Confirmer', onPress: async () => {
            setSaving(s.id)
            const res = await api('/api/account/class', { method: 'PATCH', body: JSON.stringify({ study_level: s.level }) })
            setSaving(null)
            if (!res.ok) {
              Alert.alert('Erreur', res.json.error?.message ?? 'Le changement a échoué. Réessaie plus tard.')
              return
            }
            Alert.alert('Classe changée', `Tu es maintenant en ${LEVEL_LABEL[s.level] ?? s.code}.`, [
              { text: 'OK', onPress: () => router.replace('/(tabs)') },
            ])
          },
        },
      ]
    )
  }

  if (allowed === null || (allowed && !allSeries)) return <CognixLoader />
  if (!allowed) {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <BackButton label="Profil" onPress={() => router.back()} />
          <Text style={[styles.title, styles.afterBack]}>Indisponible</Text>
          <Text style={styles.subtitle}>Ta classe ne peut être changée que par l’équipe Cognix.</Text>
        </View>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <BackButton label="Profil" onPress={() => router.back()} />
        <Text style={[styles.kicker, styles.afterBack]}>
          CLASSE ACTUELLE · {currentLevel ? LEVEL_LABEL[currentLevel] ?? currentLevel : 'non définie'}
        </Text>
        <Text style={styles.title}>Changer de classe</Text>
        <Text style={styles.subtitle}>Choisis ton cycle, puis ta classe.</Text>

        {/* Cycle */}
        <View style={{ gap: 10, marginBottom: 20 }}>
          {CYCLES.map((c) => {
            const active = cycle === c.value
            return (
              <TouchableOpacity
                key={c.value} activeOpacity={0.9}
                style={[styles.cycleCard, active && styles.cycleCardActive]}
                onPress={() => { setCycle(c.value); setTrack(c.value === 'lycee' ? null : 'generale') }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cycleTitle, active && styles.cycleTitleActive]}>{c.title}</Text>
                  <Text style={[styles.cycleRange, active && styles.cycleRangeActive]}>{c.range}</Text>
                </View>
                {active && <Text style={styles.cycleCheck}>✓</Text>}
              </TouchableOpacity>
            )
          })}
        </View>

        {/* Filière (lycée) */}
        {cycle === 'lycee' && (
          <View style={{ gap: 10, marginBottom: 20 }}>
            <Text style={styles.groupTitle}>Enseignement</Text>
            {TRACKS.map((t) => {
              const active = track === t.value
              return (
                <TouchableOpacity
                  key={t.value} activeOpacity={0.9}
                  style={[styles.cycleCard, active && styles.cycleCardActive]}
                  onPress={() => setTrack(t.value)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.cycleTitle, active && styles.cycleTitleActive]}>{t.title}</Text>
                    <Text style={[styles.cycleRange, active && styles.cycleRangeActive]}>{t.desc}</Text>
                  </View>
                  {active && <Text style={styles.cycleCheck}>✓</Text>}
                </TouchableOpacity>
              )
            })}
          </View>
        )}

        {/* Classes */}
        {cycle && (cycle !== 'lycee' || track) && (
          classes.length === 0 ? (
            <Text style={styles.subtitle}>Aucune classe ouverte pour ce choix.</Text>
          ) : cycle === 'lycee' ? (
            (['Seconde', 'Première', 'Terminale'] as const).map((year) => {
              const rows = classes.filter((s) => lyceeYear(s.level) === year)
              if (!rows.length) return null
              return (
                <View key={year} style={{ marginBottom: 18 }}>
                  <Text style={styles.groupTitle}>{year}</Text>
                  <View style={styles.classGrid}>
                    {rows.map((s) => <ClassCard key={s.id} s={s} current={s.level === currentLevel} saving={saving === s.id} onPress={() => pickClass(s)} />)}
                  </View>
                </View>
              )
            })
          ) : (
            <View style={styles.classGrid}>
              {classes.map((s) => <ClassCard key={s.id} s={s} current={s.level === currentLevel} saving={saving === s.id} onPress={() => pickClass(s)} />)}
            </View>
          )
        )}
      </ScrollView>
    </View>
  )
}

function ClassCard({ s, current, saving, onPress }: { s: Series; current: boolean; saving: boolean; onPress: () => void }) {
  const detail = s.label.includes('—') ? s.label.split('—').slice(1).join('—').trim() : s.label
  return (
    <TouchableOpacity style={[styles.classCard, current && styles.classCardCurrent]} activeOpacity={0.85} onPress={onPress} disabled={saving}>
      <Text style={styles.classLevel}>{LEVEL_LABEL[s.level] ?? s.code}</Text>
      <Text style={styles.classDetail} numberOfLines={2}>{current ? 'Classe actuelle' : detail}</Text>
      {saving && <View style={styles.classSaving}><LoaderDots color={colors.primary} size={6} /></View>}
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingTop: 56 },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  afterBack: { marginTop: 18 },
  kicker: { fontSize: 11, fontFamily: fonts.body, color: colors.primary, letterSpacing: 1.2, marginBottom: 6 },
  title: { fontSize: 26, lineHeight: 32, fontFamily: fonts.headingBlack, color: colors.text, marginBottom: 6 },
  subtitle: { fontSize: 14, color: colors.textMuted, marginBottom: 22, lineHeight: 20 },
  cycleCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, borderWidth: 1.5, borderColor: colors.cardBorder, ...cardShadow },
  cycleCardActive: { borderColor: colors.primary, backgroundColor: colors.primaryTint },
  cycleTitle: { fontSize: 16, fontFamily: fonts.heading, color: colors.text },
  cycleTitleActive: { color: colors.primary },
  cycleRange: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  cycleRangeActive: { color: colors.primary },
  cycleCheck: { fontSize: 18, color: colors.primary, fontFamily: fonts.headingBlack, marginLeft: 10 },
  groupTitle: { fontSize: 13, fontFamily: fonts.body, color: colors.textMuted, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10 },
  classGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  classCard: { width: '47%', flexGrow: 1, backgroundColor: colors.card, borderRadius: radius.lg, paddingVertical: 16, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.cardBorder, ...cardShadow },
  classCardCurrent: { borderColor: colors.primary, borderWidth: 2 },
  classLevel: { fontSize: 20, fontFamily: fonts.headingBlack, color: colors.primary },
  classDetail: { fontSize: 11, color: colors.textMuted, marginTop: 3, lineHeight: 15 },
  classSaving: { marginTop: 8 },
})
