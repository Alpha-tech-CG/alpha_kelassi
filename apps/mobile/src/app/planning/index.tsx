import { useEffect, useState, useCallback } from 'react'
import { ScrollView, View, Text, TouchableOpacity, StyleSheet, Alert, Switch, Linking } from 'react-native'
import { useRouter } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { API_URL } from '../../lib/config'
import { colors, radius, cardShadow } from '../../lib/theme'
import { planErrorOf } from '../../lib/billing'
import { BackButton, BACK_BUTTON_WIDTH } from '../../components/BackButton'
import { CognixLoader } from '../../components/CognixLoader'
import { scheduleReminders, getReminderSettings, saveReminderSettings, ensurePermission, DEFAULT_HOUR, type ReminderSettings } from '../../lib/reminders'

const REMINDER_HOURS = [7, 12, 17, 18, 19, 20]

interface Plan { id: string; level: string; title: string; exam_date: string; days_remaining: number }
interface ExamEvent { id: string; level: string; label: string; exam_date: string }
interface Subject { id: string; name: string }
interface Session { id: string; title: string; scheduled_date: string; duration_min: number; is_done: boolean; subjects?: { name: string } | null }

async function token() {
  const { data: { session } } = await supabase.auth.getSession()
  return session?.access_token
}
async function api(path: string, init?: RequestInit) {
  const t = await token()
  const res = await fetch(`${API_URL}/api/planning${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}`, ...(init?.headers ?? {}) },
  })
  return res.json()
}

export default function PlanningScreen() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [plan, setPlan] = useState<Plan | null>(null)
  const [exams, setExams] = useState<ExamEvent[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [sessions, setSessions] = useState<Session[]>([])
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [perDay, setPerDay] = useState(2)
  const [generating, setGenerating] = useState(false)
  const [reminders, setReminders] = useState<ReminderSettings>({ enabled: true, hour: DEFAULT_HOUR })

  const loadSessions = useCallback(async () => {
    const json = await api('/sessions?scope=upcoming')
    const list: Session[] = json.data ?? []
    setSessions(list)
    // Première fois avec des séances : demande l'autorisation (une seule fois,
    // Android ne redemande plus si l'élève refuse), puis programme les rappels.
    const settings = await getReminderSettings()
    if (settings.enabled && list.some((x) => !x.is_done)) await ensurePermission()
    await scheduleReminders(list)
  }, [])

  useEffect(() => { getReminderSettings().then(setReminders) }, [])

  async function updateReminders(next: ReminderSettings) {
    if (next.enabled) {
      const ok = await ensurePermission()
      if (!ok) {
        Alert.alert(
          'Notifications bloquées',
          'Autorise les notifications de Cognix dans les réglages du téléphone pour recevoir tes rappels.',
          [{ text: 'Ouvrir les réglages', onPress: () => Linking.openSettings() }, { text: 'Plus tard', style: 'cancel' }],
        )
        return
      }
    }
    setReminders(next)
    await saveReminderSettings(next)
    const n = await scheduleReminders(sessions)
    if (next.enabled && n > 0) Alert.alert('Rappels activés', `Tu seras prévenu à ${next.hour} h les jours où tu as des révisions.`)
  }

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setLoading(false); return }
      const { data: profile } = await supabase.from('users').select('study_level_pref').eq('id', user.id).single()
      const lvl = (profile as unknown as { study_level_pref?: string } | null)?.study_level_pref ?? null

      const planJson = await api('/plan')
      setPlan(planJson.data)
      const examJson = await api(`/exams${lvl ? `?level=${lvl}` : ''}`)
      setExams(examJson.data ?? [])

      let sq = supabase.from('subjects').select('id, name').order('name')
      if (lvl) sq = sq.eq('level', lvl)
      const { data: subs } = await sq
      setSubjects((subs ?? []) as Subject[])

      if (planJson.data) await loadSessions()
      setLoading(false)
    }
    load()
  }, [loadSessions])

  function explainLocked(json: unknown): boolean {
    const planErr = planErrorOf(json)
    if (!planErr?.info) return false
    Alert.alert('Formule requise', `${planErr.info.title} ${planErr.info.body}`, [
      { text: 'Voir les formules', onPress: () => router.push(`/abonnement?plan=${planErr.info!.requiredPlan}` as any) },
      { text: 'Plus tard', style: 'cancel' },
    ])
    return true
  }

  async function createPlan(exam: ExamEvent) {
    const created = await api('/plan', { method: 'POST', body: JSON.stringify({ level: exam.level, title: exam.label, exam_date: exam.exam_date }) })
    if (explainLocked(created)) return
    const planJson = await api('/plan')
    setPlan(planJson.data)
  }

  // Pro Max : reporte les séances manquées sur les prochains jours les moins chargés.
  async function adapt() {
    const json = await api('/adapt', { method: 'POST' })
    if (explainLocked(json)) return
    const moved = json.data?.moved ?? 0
    Alert.alert('Plan réajusté', moved ? `${moved} séance(s) manquée(s) reportée(s).` : 'Aucune séance manquée à reporter.')
    await loadSessions()
  }

  async function generate() {
    if (!plan || picked.size === 0 || generating) return
    setGenerating(true)
    const json = await api('/generate', {
      method: 'POST',
      body: JSON.stringify({ plan_id: plan.id, subject_ids: [...picked], sessions_per_day: perDay, duration_min: 30 }),
    })
    if (explainLocked(json)) { /* explication affichée */ }
    else if (json.error) Alert.alert('Erreur', json.error.message ?? 'Génération impossible')
    else {
      if (json.data?.adaptive) Alert.alert('Plan adaptatif', 'Les matières où tu te trompes le plus reviennent plus souvent dans ton planning.')
      await loadSessions()
    }
    setGenerating(false)
  }

  async function toggle(s: Session) {
    const next = sessions.map((x) => x.id === s.id ? { ...x, is_done: !x.is_done } : x)
    setSessions(next)
    scheduleReminders(next)
    await api(`/sessions/${s.id}`, { method: 'PATCH', body: JSON.stringify({ is_done: !s.is_done }) })
  }

  if (loading) return <CognixLoader />

  const today = new Date().toISOString().slice(0, 10)
  const todaySessions = sessions.filter((s) => s.scheduled_date === today)

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <BackButton />
        <Text style={styles.title}>Mon planning</Text>
        <View style={{ width: BACK_BUTTON_WIDTH }} />
      </View>

      {!plan ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Choisis ton examen</Text>
          {exams.length === 0
            ? <Text style={styles.empty}>Aucune date disponible pour ton niveau.</Text>
            : exams.map((e) => (
              <TouchableOpacity key={e.id} style={styles.examRow} onPress={() => createPlan(e)}>
                <Text style={styles.examLabel}>{e.label}</Text>
                <Text style={styles.examDate}>{new Date(e.exam_date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
              </TouchableOpacity>
            ))}
        </View>
      ) : (
        <>
          <View style={styles.countdown}>
            <Text style={styles.cdTitle}>{plan.title}</Text>
            <Text style={styles.cdDays}>{plan.days_remaining}</Text>
            <Text style={styles.cdLabel}>jour{plan.days_remaining > 1 ? 's' : ''} avant l'examen</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Générer mon emploi du temps</Text>
            <View style={styles.chips}>
              {subjects.map((s) => {
                const on = picked.has(s.id)
                return (
                  <TouchableOpacity
                    key={s.id}
                    style={[styles.chip, on && styles.chipOn]}
                    onPress={() => setPicked((p) => { const n = new Set(p); n.has(s.id) ? n.delete(s.id) : n.add(s.id); return n })}
                  >
                    <Text style={[styles.chipText, on && styles.chipTextOn]}>{s.name}</Text>
                  </TouchableOpacity>
                )
              })}
            </View>
            <View style={styles.perDayRow}>
              <Text style={styles.perDayLabel}>Séances/jour :</Text>
              {[1, 2, 3, 4].map((n) => (
                <TouchableOpacity key={n} style={[styles.perDayBtn, perDay === n && styles.perDayBtnOn]} onPress={() => setPerDay(n)}>
                  <Text style={[styles.perDayText, perDay === n && styles.perDayTextOn]}>{n}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity style={[styles.genBtn, (picked.size === 0 || generating) && { opacity: 0.5 }]} onPress={generate} disabled={picked.size === 0 || generating} accessibilityRole="button">
              <Text style={styles.genText}>{generating ? 'Génération…' : 'Générer'}</Text>
            </TouchableOpacity>
            {sessions.length > 0 && (
              <TouchableOpacity style={styles.adaptBtn} onPress={adapt} accessibilityRole="button">
                <Text style={styles.adaptText}>Reporter mes séances manquées (Pro Max)</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.card}>
            <View style={styles.remHead}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>Rappels de révision</Text>
                <Text style={styles.remHint}>Une notification les jours où tu as des séances prévues.</Text>
              </View>
              <Switch
                value={reminders.enabled}
                onValueChange={(v) => updateReminders({ ...reminders, enabled: v })}
                trackColor={{ true: colors.primary, false: colors.cardBorder }}
                thumbColor="#fff"
                accessibilityLabel="Activer les rappels de révision"
              />
            </View>
            {reminders.enabled && (
              <View style={styles.hourRow}>
                <Text style={styles.perDayLabel}>Heure :</Text>
                {REMINDER_HOURS.map((h) => (
                  <TouchableOpacity key={h} style={[styles.hourBtn, reminders.hour === h && styles.perDayBtnOn]} onPress={() => updateReminders({ ...reminders, hour: h })}>
                    <Text style={[styles.hourText, reminders.hour === h && styles.perDayTextOn]}>{h} h</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          <Text style={styles.sectionTitle}>Aujourd'hui</Text>
          {todaySessions.length === 0
            ? <Text style={styles.empty}>Aucune révision prévue aujourd'hui.</Text>
            : todaySessions.map((s) => (
              <TouchableOpacity key={s.id} style={styles.sessionRow} onPress={() => toggle(s)}>
                <Text style={styles.checkbox}>{s.is_done ? '✓' : '○'}</Text>
                <Text style={[styles.sessionTitle, s.is_done && styles.sessionDone]}>{s.title}</Text>
                <Text style={styles.sessionDur}>{s.duration_min} min</Text>
              </TouchableOpacity>
            ))}
        </>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingTop: 56 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  back: { fontSize: 24, color: colors.text },
  title: { fontSize: 20, fontWeight: '800', color: colors.text },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: colors.cardBorder, ...cardShadow },
  adaptBtn: { borderWidth: 1.5, borderColor: colors.primary, borderRadius: radius.md, paddingVertical: 11, alignItems: 'center', marginTop: 10 },
  adaptText: { color: colors.primary, fontSize: 13, fontWeight: '800' },
  cardTitle: { fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 12 },
  empty: { fontSize: 13, color: colors.textMuted },
  examRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 13, borderTopWidth: 1, borderTopColor: colors.background },
  examLabel: { fontSize: 15, fontWeight: '700', color: colors.text },
  examDate: { fontSize: 13, color: colors.textMuted },
  countdown: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: 24, alignItems: 'center', marginBottom: 16, ...cardShadow },
  cdTitle: { fontSize: 13, color: '#EAF5EC', fontWeight: '600' },
  cdDays: { fontSize: 56, fontWeight: '800', color: '#fff', marginVertical: 4 },
  cdLabel: { fontSize: 13, color: '#EAF5EC' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, borderColor: colors.cardBorder, backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, color: colors.textMuted, fontWeight: '600' },
  chipTextOn: { color: '#fff', fontWeight: '700' },
  perDayRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  perDayLabel: { fontSize: 13, color: colors.textMuted, marginRight: 4 },
  perDayBtn: { width: 38, height: 38, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.cardBorder, alignItems: 'center', justifyContent: 'center' },
  perDayBtnOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  perDayText: { fontSize: 15, color: colors.textMuted, fontWeight: '700' },
  perDayTextOn: { color: '#fff' },
  genBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 15, alignItems: 'center' },
  genText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  hourRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  remHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  remHint: { fontSize: 12, color: colors.textMuted, marginTop: -8, marginBottom: 12 },
  hourBtn: { paddingHorizontal: 9, height: 34, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.cardBorder, alignItems: 'center', justifyContent: 'center' },
  hourText: { fontSize: 12, color: colors.textMuted, fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 10 },
  sessionRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: radius.md, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: colors.cardBorder, ...cardShadow },
  checkbox: { color: colors.primary, fontSize: 18, marginRight: 12 },
  sessionTitle: { flex: 1, fontSize: 15, color: colors.text, fontWeight: '600' },
  sessionDone: { textDecorationLine: 'line-through', color: colors.textMuted },
  sessionDur: { fontSize: 12, color: colors.textMuted },
})
