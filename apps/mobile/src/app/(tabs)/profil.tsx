import { useEffect, useState } from 'react'
import { ScrollView, View, Text, TouchableOpacity, StyleSheet, Alert, Switch, Share, Linking } from 'react-native'
import { useRouter } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { useLevel } from '../../hooks/useLevel'
import { colors, radius, cardShadow, LEVEL_LABEL, themePreference, setThemePreference, type ThemePreference } from '../../lib/theme'
import { syncAllForOffline, type SyncProgress } from '../../lib/offlineSync'
import { useBilling } from '../../hooks/useBilling'
import { CognixLoader, LoaderDots } from '../../components/CognixLoader'
import { api } from '../../lib/billing'
import { API_URL } from '../../lib/config'
import { Ionicons } from '@expo/vector-icons'
import { useMyPhotos } from '../../lib/profilePhotos'
import { Avatar, CoverHeader } from '../../components/ProfilePhotos'
import { ActionSheet } from '../../components/ActionSheet'
import { registerPush, unregisterPush } from '../../lib/pushNotifications'
import { canChangeOwnClass } from '../../lib/classChange'
import { ensurePermission, getReminderSettings, saveReminderSettings, syncRemindersFromServer } from '../../lib/reminders'
import { syncTimetableReminders } from '../../lib/timetable'

const THEME_LABEL: Record<ThemePreference, string> = { light: 'Clair', dark: 'Sombre', system: 'Automatique (comme le téléphone)' }

export default function ProfilScreen() {
  const router = useRouter()
  const { level, track } = useLevel()
  // Formule effective et droits : décidés par le serveur, rafraîchis à chaque retour sur l'écran.
  const { me, can } = useBilling()
  const [name, setName] = useState('Élève')
  const [xp, setXp] = useState(0)
  const [streak, setStreak] = useState(0)
  const [badges, setBadges] = useState(0)
  // Notifications push (migr 088) : null tant que la base n'a pas les colonnes.
  const [push, setPush] = useState<{ groups: boolean; corrections: boolean } | null>(null)
  const [reminders, setReminders] = useState(true)
  const [themeOpen, setThemeOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [syncProgress, setSyncProgress] = useState<SyncProgress | null>(null)
  const [deleting, setDeleting] = useState(false)
  // Changement de classe réservé à quelques comptes (verrou général migr 081/090).
  const [canChangeClass, setCanChangeClass] = useState(false)
  // Photo de profil + photo de couverture (migr 087), partagées avec l'accueil.
  const { photos, busy: photoBusy, changePhoto, sheet: photoSheet } = useMyPhotos()

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setLoading(false); return }
      setCanChangeClass(canChangeOwnClass(user.email))
      const [{ data: me }, { data: prog }, { count: badgeCount }] = await Promise.all([
        supabase.from('users').select('full_name, xp').eq('id', user.id).single(),
        supabase.from('user_progress').select('streak_days').eq('user_id', user.id),
        supabase.from('user_badges').select('badge_code', { count: 'exact', head: true }).eq('user_id', user.id),
      ])
      setName((me as { full_name?: string })?.full_name?.split(' ')[0] ?? 'Élève')
      setXp((me as { xp?: number })?.xp ?? 0)
      setStreak(Math.max(0, ...((prog ?? []) as { streak_days: number }[]).map((p) => p.streak_days)))
      setBadges(badgeCount ?? 0)
      setLoading(false)
      supabase.from('users').select('push_groups, push_corrections').eq('id', user.id).maybeSingle()
        .then(({ data, error }) => {
          const row = data as { push_groups?: boolean; push_corrections?: boolean } | null
          if (!error && row) setPush({ groups: row.push_groups !== false, corrections: row.push_corrections !== false })
        }, () => null)
      getReminderSettings().then((r) => setReminders(r.enabled)).catch(() => null)
    }
    load()
  }, [])

  function showOffers(title: string, message: string, plan: string) {
    Alert.alert(title, message, [
      { text: 'Voir les formules', onPress: () => router.push(`/abonnement?plan=${plan}` as any) },
      { text: 'Plus tard', style: 'cancel' },
    ])
  }

  function openSettings(title: string) {
    Alert.alert(title, 'Autorise les notifications de Cognix dans les réglages du téléphone.', [
      { text: 'Ouvrir les réglages', onPress: () => { Linking.openSettings().catch(() => null) } },
      { text: 'Plus tard', style: 'cancel' },
    ])
  }

  async function togglePush(kind: 'groups' | 'corrections', value: boolean) {
    if (!push) return
    if (value) {
      const r = await registerPush(true)
      if (r === 'denied') return openSettings('Notifications')
    }
    const before = push
    setPush({ ...push, [kind]: value })
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { error } = await supabase.from('users').update(kind === 'groups' ? { push_groups: value } : { push_corrections: value }).eq('id', user.id)
    if (error) { setPush(before); Alert.alert('Erreur', 'Le réglage n’a pas pu être enregistré. Réessaie.') }
  }

  async function toggleReminders(value: boolean) {
    if (value && !(await ensurePermission())) return openSettings('Rappels')
    setReminders(value)
    const current = await getReminderSettings()
    await saveReminderSettings({ enabled: value, hour: current.hour })
    syncRemindersFromServer()
    syncTimetableReminders()
  }

  async function downloadForOffline() {
    if (syncing) return
    if (me && !can('offline_downloads')) {
      showOffers('Téléchargement hors connexion', 'Le téléchargement de tout ton programme est inclus dès la formule Starter (4 000 FCFA / mois).', 'starter')
      return
    }
    if (!level) { Alert.alert('Niveau manquant', 'Définis d\'abord ton niveau d\'examen (ci-dessus) avant de télécharger tes cours.'); return }
    setSyncing(true)
    setSyncProgress({ done: 0, total: 0, label: '' })
    try {
      const { synced, failed, total } = await syncAllForOffline(level, track, (p) => setSyncProgress(p))
      Alert.alert(
        'Téléchargement terminé',
        failed > 0
          ? `${synced}/${total} chapitres téléchargés pour hors-ligne. ${failed} chapitre(s) n'ont pas pu être téléchargés (vérifie ta connexion et réessaie).`
          : `Les ${synced} chapitres de ton programme sont maintenant disponibles hors-ligne : cours, images et exercices.`
      )
    } catch {
      Alert.alert('Erreur', 'Le téléchargement a été interrompu. Vérifie ta connexion et réessaie.')
    } finally {
      setSyncing(false)
      setSyncProgress(null)
    }
  }

  async function share() {
    await Share.share({ message: 'Je révise pour mon examen d\'État avec Cognix — cours, QCM et IA. Rejoins-moi !' }).catch(() => null)
  }
  function signOut() {
    Alert.alert('Déconnexion', 'Voulez-vous vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Déconnecter', style: 'destructive', onPress: async () => { await unregisterPush(); await supabase.auth.signOut(); router.replace('/(auth)/login') } },
    ])
  }

  function openPage(path: string) {
    Linking.openURL(`${API_URL}${path}`).catch(() => Alert.alert('Erreur', 'La page n’a pas pu s’ouvrir.'))
  }

  // Suppression exigée par le Play Store : double confirmation, puis effacement côté serveur.
  function deleteAccount() {
    Alert.alert(
      'Supprimer mon compte',
      'Ton profil, ta progression, tes flashcards et tes conversations seront effacés définitivement. Ton abonnement en cours ne sera pas remboursé.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Continuer', style: 'destructive', onPress: () => Alert.alert(
            'Dernière confirmation',
            'Cette action est irréversible. Supprimer ton compte maintenant ?',
            [
              { text: 'Annuler', style: 'cancel' },
              {
                text: 'Supprimer', style: 'destructive', onPress: async () => {
                  setDeleting(true)
                  const res = await api('/api/account', { method: 'DELETE' })
                  setDeleting(false)
                  if (!res.ok) {
                    Alert.alert('Erreur', res.json.error?.message ?? 'La suppression a échoué. Réessaie plus tard.')
                    return
                  }
                  await supabase.auth.signOut().catch(() => null)
                  Alert.alert('Compte supprimé', 'Toutes tes données ont été effacées. Merci d’avoir utilisé Cognix.')
                  router.replace('/(auth)/login')
                },
              },
            ],
          ),
        },
      ],
    )
  }

  if (loading) return <CognixLoader />
  const niveau = Math.max(1, Math.floor(xp / 100) + 1)

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
      {/* En-tête : photo de couverture de l'élève (bleu Cognix par défaut) */}
      <CoverHeader uri={photos?.coverUrl} style={styles.header} loading={photoBusy === 'cover'}>
        <TouchableOpacity
          style={styles.coverBtn} onPress={() => changePhoto('cover')} disabled={!!photoBusy}
          accessibilityRole="button" accessibilityLabel="Changer la photo de couverture"
        >
          <Ionicons name="camera" size={15} color="#fff" />
          <Text style={styles.coverBtnText}>Couverture</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.avatarWrap} onPress={() => changePhoto('avatar')} disabled={!!photoBusy} activeOpacity={0.85}
          accessibilityRole="button" accessibilityLabel="Changer la photo de profil"
        >
          <Avatar uri={photos?.avatarUrl} label={name[0]?.toUpperCase() ?? '?'} size={100} radius={34} style={styles.avatar} textStyle={styles.avatarText} loading={photoBusy === 'avatar'} />
          <View style={styles.avatarCam}><Ionicons name="camera" size={16} color={colors.primary} /></View>
        </TouchableOpacity>
        <Text style={styles.name}>{name}</Text>
        <View style={styles.pill}><Text style={styles.pillText}>Élève {level ? `· ${LEVEL_LABEL[level]}` : ''} · Niveau {niveau}</Text></View>
        {!!me && <View style={styles.pill}><Text style={styles.pillText}>Formule {me.is_admin ? 'admin · accès complet' : me.plan_label}</Text></View>}
      </CoverHeader>
      <ActionSheet {...photoSheet} />
      <ActionSheet
        visible={themeOpen} onClose={() => setThemeOpen(false)} title="Apparence"
        message="L’appli redémarre pour appliquer le thème."
        options={(['light', 'dark', 'system'] as ThemePreference[]).map((p) => ({
          key: p, label: THEME_LABEL[p] + (p === themePreference ? '  ✓' : ''),
          icon: p === 'light' ? 'sunny' as const : p === 'dark' ? 'moon' as const : 'phone-portrait-outline' as const,
          onPress: () => { if (p !== themePreference) setThemePreference(p).catch(() => Alert.alert('Apparence', 'Le thème n’a pas pu être changé.')) },
        }))}
      />

      <View style={styles.body}>
        {/* Stats */}
        <View style={styles.stats}>
          {[
            { v: String(streak), l: 'Jours série' },
            { v: xp >= 1000 ? (xp / 1000).toFixed(1) + 'k' : String(xp), l: 'XP Total' },
            { v: String(badges), l: 'Badges' },
          ].map((s) => (
            <View key={s.l} style={styles.stat}>
              <Text style={styles.statV}>{s.v}</Text>
              <Text style={styles.statL}>{s.l}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Notifications et rappels</Text>
        <View style={styles.settingsCard}>
          {push ? (
            <>
              <SwitchRow title="Messages des groupes" sub="Une notification quand on t’écrit dans un groupe" value={push.groups} onChange={(v) => togglePush('groups', v)} />
              <View style={styles.divider} />
              <SwitchRow title="Corrections prêtes" sub="Quand un tuteur a corrigé ton exercice" value={push.corrections} onChange={(v) => togglePush('corrections', v)} />
              <View style={styles.divider} />
            </>
          ) : null}
          <SwitchRow title="Rappels de révision et de cours" sub="Planning et emploi du temps, sur ton téléphone" value={reminders} onChange={toggleReminders} />
          <View style={styles.divider} />
          <TouchableOpacity style={styles.settingRow} onPress={() => router.push('/emploi-du-temps' as never)} accessibilityRole="button">
            <View style={{ flex: 1 }}>
              <Text style={styles.settingTitle}>Mon emploi du temps</Text>
              <Text style={styles.settingSub}>Cours à l’école et révisions à la maison</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Paramètres & Abonnement</Text>
        <View style={styles.settingsCard}>
          <TouchableOpacity style={styles.settingRow} onPress={() => setThemeOpen(true)} accessibilityRole="button">
            <View style={{ flex: 1 }}>
              <Text style={styles.settingTitle}>Apparence</Text>
              <Text style={styles.settingSub}>{THEME_LABEL[themePreference]}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
          <View style={styles.divider} />
          {/* Classe verrouillée pour presque tout le monde (triche : classements, sujets
              d'une autre série — migration 081). Seuls quelques comptes autorisés
              (lib/classChange) peuvent la changer eux-mêmes ; pour les autres, simple affichage. */}
          {canChangeClass ? (
            <TouchableOpacity style={styles.settingRow} onPress={() => router.push('/changer-classe' as never)} accessibilityRole="button">
              <View style={{ flex: 1 }}>
                <Text style={styles.settingTitle}>Niveau d'examen</Text>
                <Text style={styles.settingSub}>{level ? `${LEVEL_LABEL[level]} · appuie pour changer` : 'Appuie pour choisir ta classe'}</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.settingRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.settingTitle}>Niveau d'examen</Text>
                <Text style={styles.settingSub}>{level ? LEVEL_LABEL[level] : 'non défini'}</Text>
              </View>
            </View>
          )}
          <View style={styles.divider} />
          <TouchableOpacity style={styles.settingRow} onPress={() => router.push('/hors-ligne' as never)}   /* route neuve : types expo-router régénérés au build */>
            <View style={{ flex: 1 }}>
              <Text style={styles.settingTitle}>Mes cours hors-ligne</Text>
              <Text style={styles.settingSub}>Ce que contient ton téléphone, place occupée, mise à jour</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.settingRow} onPress={downloadForOffline} disabled={syncing}>
            <View style={[styles.settingIcon, { backgroundColor: '#E0F2FE' }]}>
              <Text style={{ fontSize: 18 }}>⤓</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.settingTitle}>Télécharger pour hors-ligne</Text>
              <Text style={styles.settingSub}>
                {syncing
                  ? syncProgress && syncProgress.total > 0
                    ? `Téléchargement… ${syncProgress.done}/${syncProgress.total}`
                    : 'Préparation…'
                  : me && !can('offline_downloads') ? 'Inclus dès la formule Starter' : 'Tout ton programme, cours et images'}
              </Text>
            </View>
            {syncing ? <LoaderDots color={colors.primary} size={6} /> : <Text style={styles.chevron}>›</Text>}
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.settingRow} onPress={() => router.push('/analyse' as any)} accessibilityRole="button">
            <View style={{ flex: 1 }}>
              <Text style={styles.settingTitle}>Mon analyse</Text>
              <Text style={styles.settingSub}>Erreurs, progression et recommandations{me && !can('ai_error_analysis') ? ' · dès Pro' : ''}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.settingRow} onPress={() => router.push('/classements' as any)} accessibilityRole="button">
            <View style={{ flex: 1 }}>
              <Text style={styles.settingTitle}>Classement</Text>
              <Text style={styles.settingSub}>Ta place dans ta classe et au niveau national</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.settingRow} onPress={() => router.push('/abonnement' as any)} accessibilityRole="button">
            <View style={{ flex: 1 }}>
              <Text style={styles.settingTitle}>{me && me.plan !== 'free' ? `Ma formule : ${me.plan_label}` : 'Découvrir les formules'}</Text>
              <Text style={styles.settingSub}>
                {me?.current_subscription?.expires_at
                  ? `Jusqu’au ${new Date(me.current_subscription.expires_at).toLocaleDateString('fr-FR')}${me.expiring_soon ? ' · à renouveler' : ''}`
                  : 'Starter, Pro, Pro Max — dès 4 000 FCFA / mois'}
              </Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Compte & confidentialité</Text>
        <View style={styles.settingsCard}>
          <TouchableOpacity style={styles.settingRow} onPress={() => openPage('/cgu')} accessibilityRole="link">
            <View style={{ flex: 1 }}><Text style={styles.settingTitle}>Conditions d’utilisation</Text></View>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.settingRow} onPress={() => openPage('/confidentialite')} accessibilityRole="link">
            <View style={{ flex: 1 }}><Text style={styles.settingTitle}>Politique de confidentialité</Text></View>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.settingRow} onPress={deleteAccount} disabled={deleting} accessibilityRole="button">
            <View style={{ flex: 1 }}>
              <Text style={[styles.settingTitle, { color: colors.red }]}>Supprimer mon compte</Text>
              <Text style={styles.settingSub}>Efface définitivement toutes tes données</Text>
            </View>
            {deleting ? <LoaderDots color={colors.red} size={6} /> : <Text style={styles.chevron}>›</Text>}
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.shareBtn} onPress={share}><Text style={styles.shareText}>Partager avec des amis</Text></TouchableOpacity>
        <TouchableOpacity style={styles.logoutBtn} onPress={signOut}><Text style={styles.logoutText}>Se déconnecter</Text></TouchableOpacity>
      </View>
    </ScrollView>
  )
}

function SwitchRow({ title, sub, value, onChange }: { title: string; sub: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.settingRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingSub}>{sub}</Text>
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.primary, false: colors.outlineVariant }} thumbColor="#fff" accessibilityLabel={title} />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: colors.primary, paddingTop: 56, paddingBottom: 60, alignItems: 'center', borderBottomLeftRadius: 44, borderBottomRightRadius: 44 },
  avatarWrap: { marginBottom: 14 },
  avatar: { borderWidth: 4, borderColor: '#fff' },
  avatarText: { fontSize: 42, color: '#fff', fontWeight: '900' },
  avatarCam: { position: 'absolute', right: -4, bottom: -4, width: 34, height: 34, borderRadius: 17, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', ...cardShadow },
  coverBtn: { position: 'absolute', top: 48, right: 16, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(10,15,28,0.35)', paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.full, zIndex: 2 },
  coverBtnText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  crown: { position: 'absolute', bottom: -6, right: -6, width: 38, height: 38, borderRadius: 14, backgroundColor: colors.yellow, borderWidth: 4, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 24, fontWeight: '900', color: '#fff' },
  pill: { flexDirection: 'row', backgroundColor: '#ffffff2e', paddingHorizontal: 16, paddingVertical: 7, borderRadius: radius.full, marginTop: 10 },
  pillText: { color: '#fff', fontSize: 11, fontWeight: '900', letterSpacing: 0.5, textTransform: 'uppercase' },
  body: { paddingHorizontal: 20, marginTop: -34 },
  stats: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: 26, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: colors.cardBorder, ...cardShadow },
  statV: { fontSize: 18, fontWeight: '900', color: colors.text, marginTop: 4 },
  statL: { fontSize: 8, fontWeight: '900', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 2 },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: colors.text, marginTop: 30, marginBottom: 14 },
  settingsCard: { backgroundColor: colors.card, borderRadius: 28, borderWidth: 1, borderColor: colors.cardBorder, overflow: 'hidden' },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  settingIcon: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  settingTitle: { fontSize: 15, fontWeight: '800', color: colors.text },
  settingSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.cardBorder, marginLeft: 72 },
  chevron: { fontSize: 24, color: colors.outlineVariant },
  shareBtn: { backgroundColor: colors.primary, borderRadius: 20, paddingVertical: 16, alignItems: 'center', marginTop: 18, ...cardShadow },
  shareText: { color: '#fff', fontSize: 15, fontWeight: '900' },
  logoutBtn: { borderRadius: 20, paddingVertical: 15, alignItems: 'center', borderWidth: 1, borderColor: colors.cardBorder, backgroundColor: colors.card, marginTop: 12 },
  logoutText: { color: colors.red, fontWeight: '900', fontSize: 15 },
})
