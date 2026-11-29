import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, Modal, Pressable, TextInput, Alert, ActivityIndicator, Platform,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { supabase } from '../../lib/supabase'
import { useLevel } from '../../hooks/useLevel'
import { colors, fonts, radius, cardShadow } from '../../lib/theme'
import { BackButton } from '../../components/BackButton'
import { CognixLoader } from '../../components/CognixLoader'
import { ensurePermission } from '../../lib/reminders'
import {
  WEEKDAYS, WEEKDAYS_SHORT, deleteTimetableEntry, entriesOfDay, fromMinutes, listTimetable, saveTimetableEntry,
  scheduleTimetableReminders, toMinutes, weekdayOf, type TimetableEntry, type TimetableKind,
} from '../../lib/timetable'

/**
 * Emploi du temps (demande des élèves, 30/11) : les cours de l'école et les
 * révisions à la maison, semaine type, avec un rappel avant chaque créneau.
 */

const HOURS = Array.from({ length: 17 }, (_, i) => i + 6)          // 6 h → 22 h
const MINUTES = [0, 15, 30, 45]
const DURATIONS = [30, 45, 60, 90, 120, 180, 240]
const REMINDERS: { label: string; value: number | null }[] = [
  { label: 'Aucun', value: null }, { label: 'À l’heure', value: 0 }, { label: '5 min', value: 5 },
  { label: '10 min', value: 10 }, { label: '15 min', value: 15 }, { label: '30 min', value: 30 }, { label: '1 h', value: 60 },
]
const KIND_TABS: { key: TimetableKind; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'ecole', label: 'À l’école', icon: 'school' },
  { key: 'revision', label: 'Révisions à la maison', icon: 'home' },
]

function durLabel(min: number) {
  const h = Math.floor(min / 60), m = min % 60
  return h ? `${h} h${m ? ` ${m}` : ''}` : `${m} min`
}

interface Draft {
  id?: string
  kind: TimetableKind
  days: number[]
  startMin: number
  duration: number
  subjectId: string | null
  label: string
  place: string
  remind: number | null
}

export default function EmploiDuTempsScreen() {
  const { level, track, ready } = useLevel()
  const [entries, setEntries] = useState<TimetableEntry[]>([])
  const [subjects, setSubjects] = useState<{ id: string; name: string }[]>([])
  const [kind, setKind] = useState<TimetableKind>('ecole')
  const [day, setDay] = useState(() => weekdayOf(new Date()))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try { setEntries(await listTimetable()); setError(null) }
    catch (e) { setError((e as Error).message) }
    finally { setLoading(false) }
  }, [])
  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!ready) return
    let q = supabase.from('subjects').select('id, name').order('name')
    if (level) q = q.eq('level', level)
    if (track) q = q.eq('track_type', track)
    q.then(({ data }) => setSubjects((data ?? []) as { id: string; name: string }[]))
  }, [ready, level, track])

  const ofKind = useMemo(() => entries.filter((e) => e.kind === kind), [entries, kind])
  const dayEntries = entriesOfDay(ofKind, day)
  const countByDay = useMemo(() => WEEKDAYS.map((_, i) => ofKind.filter((e) => e.weekday === i + 1).length), [ofKind])

  // Après chaque changement : rappels reprogrammés (autorisation demandée au premier créneau avec rappel).
  const reschedule = useCallback(async (list: TimetableEntry[]) => {
    if (list.some((e) => e.remind_minutes !== null)) await ensurePermission()
    await scheduleTimetableReminders(list)
  }, [])

  function openNew() {
    setDraft({
      kind, days: [day], startMin: kind === 'ecole' ? 7 * 60 + 30 : 18 * 60, duration: kind === 'ecole' ? 120 : 60,
      subjectId: null, label: '', place: '', remind: kind === 'ecole' ? 10 : 0,
    })
  }
  function openEdit(e: TimetableEntry) {
    const s = toMinutes(e.start_time)
    setDraft({
      id: e.id, kind: e.kind, days: [e.weekday], startMin: s, duration: toMinutes(e.end_time) - s,
      subjectId: e.subject_id, label: e.label, place: e.place ?? '', remind: e.remind_minutes,
    })
  }

  async function save() {
    if (!draft) return
    const label = draft.label.trim() || subjects.find((s) => s.id === draft.subjectId)?.name || ''
    if (!label) return Alert.alert('Emploi du temps', 'Choisis une matière ou écris ce que tu fais.')
    if (!draft.days.length) return Alert.alert('Emploi du temps', 'Choisis au moins un jour.')
    const end = Math.min(draft.startMin + draft.duration, 23 * 60 + 59)
    setSaving(true)
    try {
      const saved: TimetableEntry[] = []
      for (const d of draft.days) {
        saved.push(await saveTimetableEntry({
          id: draft.id, kind: draft.kind, weekday: d, start_time: fromMinutes(draft.startMin), end_time: fromMinutes(end),
          subject_id: draft.subjectId, label, place: draft.kind === 'ecole' ? draft.place : null, remind_minutes: draft.remind,
        }))
      }
      const next = [...entries.filter((e) => !saved.some((s) => s.id === e.id)), ...saved]
      setEntries(next)
      setDraft(null)
      reschedule(next)
    } catch (e) {
      Alert.alert('Emploi du temps', (e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  function remove(e: TimetableEntry) {
    Alert.alert('Supprimer ce créneau ?', `${e.label} · ${WEEKDAYS[e.weekday - 1]} ${fromMinutes(toMinutes(e.start_time))}`, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => {
        try {
          await deleteTimetableEntry(e.id)
          const next = entries.filter((x) => x.id !== e.id)
          setEntries(next); setDraft(null); reschedule(next)
        } catch (err) { Alert.alert('Emploi du temps', (err as Error).message) }
      } },
    ])
  }

  if (loading) return <CognixLoader />

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <BackButton />
        <Text style={styles.title}>Emploi du temps</Text>
        <Text style={styles.subtitle}>Tes cours et tes révisions, avec un rappel avant chaque créneau.</Text>
        <View style={styles.tabs}>
          {KIND_TABS.map((t) => (
            <TouchableOpacity key={t.key} style={[styles.tab, kind === t.key && styles.tabOn]} onPress={() => setKind(t.key)} accessibilityRole="tab" accessibilityState={{ selected: kind === t.key }}>
              <Ionicons name={t.icon} size={16} color={kind === t.key ? colors.primary : '#fff'} />
              <Text style={[styles.tabText, kind === t.key && styles.tabTextOn]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={styles.days}>
        {WEEKDAYS_SHORT.map((d, i) => {
          const on = day === i + 1
          return (
            <TouchableOpacity key={d} style={[styles.day, on && styles.dayOn]} onPress={() => setDay(i + 1)} accessibilityLabel={WEEKDAYS[i]}>
              <Text style={[styles.dayText, on && styles.dayTextOn]}>{d}</Text>
              <View style={[styles.dayDot, { opacity: countByDay[i] ? 1 : 0 }, on && { backgroundColor: colors.card }]} />
            </TouchableOpacity>
          )
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.list}>
        {!!error && <Text style={styles.error}>{error}</Text>}
        <Text style={styles.dayTitle}>{WEEKDAYS[day - 1]}</Text>
        {dayEntries.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name={kind === 'ecole' ? 'school-outline' : 'book-outline'} size={36} color={colors.primary} />
            <Text style={styles.emptyText}>
              {kind === 'ecole' ? `Aucun cours le ${(WEEKDAYS[day - 1] ?? "").toLowerCase()}.` : `Aucune révision prévue le ${(WEEKDAYS[day - 1] ?? "").toLowerCase()}.`}
            </Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={openNew}><Text style={styles.emptyBtnText}>Ajouter un créneau</Text></TouchableOpacity>
          </View>
        ) : dayEntries.map((e) => (
          <TouchableOpacity key={e.id} style={styles.slot} onPress={() => openEdit(e)} onLongPress={() => remove(e)} activeOpacity={0.85}>
            <View style={styles.slotTime}>
              <Text style={styles.slotStart}>{fromMinutes(toMinutes(e.start_time))}</Text>
              <Text style={styles.slotEnd}>{fromMinutes(toMinutes(e.end_time))}</Text>
            </View>
            <View style={[styles.slotBar, { backgroundColor: e.kind === 'ecole' ? colors.primary : '#0F8F4F' }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.slotLabel} numberOfLines={1}>{e.label}</Text>
              <Text style={styles.slotSub} numberOfLines={1}>
                {[e.place, e.remind_minutes === null ? 'Sans rappel' : e.remind_minutes === 0 ? 'Rappel à l’heure' : `Rappel ${durLabel(e.remind_minutes)} avant`].filter(Boolean).join(' · ')}
              </Text>
            </View>
            <Ionicons name={e.remind_minutes === null ? 'notifications-off-outline' : 'notifications'} size={18} color={colors.textMuted} />
          </TouchableOpacity>
        ))}
      </ScrollView>

      <TouchableOpacity style={styles.fab} onPress={openNew} accessibilityLabel="Ajouter un créneau">
        <Ionicons name="add" size={30} color="#fff" />
      </TouchableOpacity>

      {/* Ajout / modification d'un créneau */}
      <Modal visible={!!draft} transparent animationType="slide" onRequestClose={() => setDraft(null)}>
        <Pressable style={styles.backdrop} onPress={() => setDraft(null)} />
        {draft && (
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <ScrollView style={{ maxHeight: 560 }} keyboardShouldPersistTaps="handled">
              <Text style={styles.sheetTitle}>{draft.id ? 'Modifier le créneau' : draft.kind === 'ecole' ? 'Nouveau cours' : 'Nouvelle révision'}</Text>

              <Text style={styles.field}>Matière</Text>
              <View style={styles.chips}>
                {subjects.map((s) => (
                  <Chip key={s.id} label={s.name} on={draft.subjectId === s.id} onPress={() => setDraft({ ...draft, subjectId: draft.subjectId === s.id ? null : s.id, label: '' })} />
                ))}
              </View>
              <TextInput
                style={styles.input} placeholder={draft.kind === 'ecole' ? 'Ou écris : EPS, Récréation…' : 'Ou écris : Exercices de maths, Fiche de lecture…'}
                placeholderTextColor={colors.textMuted} value={draft.label} maxLength={80}
                onChangeText={(t) => setDraft({ ...draft, label: t, subjectId: t ? null : draft.subjectId })}
              />

              <Text style={styles.field}>{draft.id ? 'Jour' : 'Jour(s)'}</Text>
              <View style={styles.chips}>
                {WEEKDAYS_SHORT.map((d, i) => (
                  <Chip key={d} label={d} on={draft.days.includes(i + 1)} onPress={() => {
                    if (draft.id) return setDraft({ ...draft, days: [i + 1] })
                    const has = draft.days.includes(i + 1)
                    setDraft({ ...draft, days: has ? draft.days.filter((x) => x !== i + 1) : [...draft.days, i + 1] })
                  }} />
                ))}
              </View>

              <Text style={styles.field}>Début : {fromMinutes(draft.startMin)}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
                {HOURS.map((h) => (
                  <Chip key={h} label={`${h} h`} on={Math.floor(draft.startMin / 60) === h} onPress={() => setDraft({ ...draft, startMin: h * 60 + (draft.startMin % 60) })} />
                ))}
              </ScrollView>
              <View style={[styles.chips, { marginTop: 8 }]}>
                {MINUTES.map((m) => (
                  <Chip key={m} label={`:${String(m).padStart(2, '0')}`} on={draft.startMin % 60 === m} onPress={() => setDraft({ ...draft, startMin: Math.floor(draft.startMin / 60) * 60 + m })} />
                ))}
              </View>

              <Text style={styles.field}>Durée : jusqu’à {fromMinutes(Math.min(draft.startMin + draft.duration, 23 * 60 + 59))}</Text>
              <View style={styles.chips}>
                {DURATIONS.map((d) => <Chip key={d} label={durLabel(d)} on={draft.duration === d} onPress={() => setDraft({ ...draft, duration: d })} />)}
              </View>

              {draft.kind === 'ecole' && (
                <>
                  <Text style={styles.field}>Salle (facultatif)</Text>
                  <TextInput style={styles.input} placeholder="Salle 12, Labo…" placeholderTextColor={colors.textMuted} value={draft.place} maxLength={60} onChangeText={(t) => setDraft({ ...draft, place: t })} />
                </>
              )}

              <Text style={styles.field}>Rappel</Text>
              <View style={styles.chips}>
                {REMINDERS.map((r) => <Chip key={r.label} label={r.label} on={draft.remind === r.value} onPress={() => setDraft({ ...draft, remind: r.value })} />)}
              </View>
            </ScrollView>

            <View style={styles.sheetActions}>
              {draft.id && (
                <TouchableOpacity style={styles.deleteBtn} onPress={() => { const e = entries.find((x) => x.id === draft.id); if (e) remove(e) }} accessibilityLabel="Supprimer">
                  <Ionicons name="trash-outline" size={22} color="#DC2626" />
                </TouchableOpacity>
              )}
              <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.6 }]} onPress={save} disabled={saving}>
                {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveText}>Enregistrer</Text>}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </Modal>
    </View>
  )
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity style={[styles.chip, on && styles.chipOn]} onPress={onPress} accessibilityState={{ selected: on }}>
      <Text style={[styles.chipText, on && styles.chipTextOn]} numberOfLines={1}>{label}</Text>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: colors.primary, paddingTop: 52, paddingHorizontal: 20, paddingBottom: 18, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  title: { color: '#fff', fontSize: 24, fontFamily: fonts.headingBlack, marginTop: 8 },
  subtitle: { color: 'rgba(255,255,255,0.85)', fontSize: 13, marginTop: 2 },
  tabs: { flexDirection: 'row', gap: 8, marginTop: 14 },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 9, borderRadius: radius.full, backgroundColor: 'rgba(255,255,255,0.16)' },
  tabOn: { backgroundColor: colors.card },
  tabText: { color: '#fff', fontSize: 12.5, fontWeight: '800' },
  tabTextOn: { color: colors.primary },
  days: { paddingHorizontal: 14, paddingVertical: 12, gap: 8 },
  day: { width: 50, alignItems: 'center', paddingVertical: 9, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.cardBorder },
  dayOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  dayText: { fontSize: 13, fontWeight: '800', color: colors.text },
  dayTextOn: { color: '#fff' },
  dayDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.primary, marginTop: 4 },
  list: { paddingHorizontal: 16, paddingBottom: 110 },
  dayTitle: { fontSize: 18, fontFamily: fonts.headingBlack, color: colors.text, marginBottom: 10 },
  error: { color: colors.textMuted, fontSize: 13, marginBottom: 10, fontStyle: 'italic' },
  empty: { alignItems: 'center', backgroundColor: colors.card, borderRadius: 22, padding: 22, gap: 10, borderWidth: 1, borderColor: colors.cardBorder },
  emptyText: { fontSize: 14, color: colors.textMuted, textAlign: 'center' },
  emptyBtn: { backgroundColor: colors.primaryTint, borderRadius: radius.full, paddingHorizontal: 16, paddingVertical: 9 },
  emptyBtnText: { color: colors.primary, fontWeight: '800' },
  slot: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: 18, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.cardBorder, ...cardShadow },
  slotTime: { width: 48, alignItems: 'center' },
  slotStart: { fontSize: 15, fontWeight: '900', color: colors.text },
  slotEnd: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  slotBar: { width: 4, alignSelf: 'stretch', borderRadius: 2 },
  slotLabel: { fontSize: 15.5, fontWeight: '800', color: colors.text },
  slotSub: { fontSize: 12.5, color: colors.textMuted, marginTop: 2 },
  fab: { position: 'absolute', right: 20, bottom: Platform.OS === 'ios' ? 36 : 24, width: 60, height: 60, borderRadius: 30, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', ...cardShadow, elevation: 6 },
  backdrop: { flex: 1, backgroundColor: 'rgba(15,27,45,0.45)' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 18, paddingBottom: Platform.OS === 'ios' ? 34 : 18 },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.cardBorder, marginTop: 10, marginBottom: 6 },
  sheetTitle: { fontSize: 19, fontFamily: fonts.headingBlack, color: colors.text, marginVertical: 6 },
  field: { fontSize: 12.5, fontWeight: '900', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.4, marginTop: 14, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  row: { gap: 8 },
  chip: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: radius.full, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.cardBorder, maxWidth: 220 },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, fontWeight: '700', color: colors.text },
  chipTextOn: { color: '#fff' },
  input: { borderWidth: 1, borderColor: colors.cardBorder, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11, fontSize: 15, color: colors.text, backgroundColor: colors.background, marginTop: 10 },
  sheetActions: { flexDirection: 'row', gap: 10, paddingTop: 12 },
  deleteBtn: { width: 54, height: 52, borderRadius: 16, borderWidth: 1, borderColor: '#F5C2C2', alignItems: 'center', justifyContent: 'center' },
  saveBtn: { flex: 1, height: 52, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  saveText: { color: '#fff', fontSize: 16, fontWeight: '900' },
})
