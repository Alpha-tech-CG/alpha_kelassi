import { useState, useCallback } from 'react'
import { ScrollView, View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, Modal, Pressable, KeyboardAvoidingView, Platform, RefreshControl } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useRouter, useFocusEffect } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { colors, fonts } from '../../lib/theme'
import { BackButton } from '../../components/BackButton'
import { CognixLoader } from '../../components/CognixLoader'
import { shareGroupInvite, colorFor, initials, listTime, messagePreview, signGroupMedia } from '../../lib/groups'
import { Avatar } from '../../components/ProfilePhotos'

// Liste des discussions façon messagerie (dernier message, heure, non lus).
// Les groupes sont créés par les élèves (migr 082) : « Entre amis » (sur
// invitation) ou « Ouvert à ma classe » (visible par les élèves de la classe).

interface Conv {
  id: string; name: string; type: string; created_by: string; member_count: number
  last_kind: string | null; last_content: string | null; last_removed: string | null
  last_sender_id: string | null; last_sender_name: string | null; last_at: string; unread: number
  /** Photo du groupe (migr 088). */
  photo_path?: string | null
}
interface OpenGroup { id: string; name: string }

const RPC_ERRORS: Record<string, string> = {
  CODE_NOT_FOUND: 'Aucun groupe ne correspond à ce code. Vérifie-le auprès de ton camarade.',
  GROUP_FULL: 'Ce groupe est complet (200 membres).',
  TOO_MANY_GROUPS: 'Tu as déjà créé 10 groupes. Supprime-en un pour en créer un autre.',
  BAD_NAME: 'Le nom doit faire entre 3 et 80 caractères.',
}
function rpcMessage(err: { message?: string } | null, fallback: string) {
  const key = Object.keys(RPC_ERRORS).find((k) => err?.message?.includes(k))
  return key ? RPC_ERRORS[key]! : fallback
}

export default function GroupesScreen() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [convs, setConvs] = useState<Conv[]>([])
  const [open, setOpen] = useState<OpenGroup[]>([])
  const [meId, setMeId] = useState<string | null>(null)
  const [sheet, setSheet] = useState<'none' | 'create' | 'join'>('none')
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState('')
  const [isPrivate, setIsPrivate] = useState(true)
  const [code, setCode] = useState('')
  const [photos, setPhotos] = useState<Record<string, string>>({})

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }
    setMeId(user.id)
    const [{ data: overview }, { data: me }] = await Promise.all([
      supabase.rpc('my_groups_overview'),
      supabase.from('users').select('study_level_pref').eq('id', user.id).maybeSingle(),
    ])
    const list = ((overview ?? []) as Conv[]).map((c) => ({ ...c, unread: Number(c.unread) || 0, member_count: Number(c.member_count) || 0 }))
    setConvs(list)
    const paths = list.map((c) => c.photo_path).filter((p): p is string => !!p)
    if (paths.length) signGroupMedia(paths).then(setPhotos).catch(() => null)
    const level = (me as { study_level_pref?: string | null } | null)?.study_level_pref
    if (level) {
      const joined = new Set(list.map((g) => g.id))
      const { data: all } = await supabase.from('study_groups').select('id, name')
        .eq('type', 'classe').eq('study_level', level).order('created_at', { ascending: false }).limit(30)
      setOpen(((all ?? []) as OpenGroup[]).filter((g) => !joined.has(g.id)))
    } else setOpen([])
    setLoading(false)
  }, [])
  useFocusEffect(useCallback(() => { load() }, [load]))

  async function refresh() { setRefreshing(true); await load(); setRefreshing(false) }

  async function create() {
    const n = name.trim()
    if (n.length < 3 || busy) return
    setBusy(true)
    const { data, error } = await supabase.rpc('create_study_group', { p_name: n, p_private: isPrivate })
    setBusy(false)
    const row = Array.isArray(data) ? data[0] : data
    if (error || !row?.id) return Alert.alert('Création impossible', rpcMessage(error, 'Réessaie dans un instant.'))
    setName(''); setSheet('none')
    Alert.alert('Groupe créé 🎉', 'Envoie le lien d’invitation à tes camarades pour qu’ils te rejoignent.', [
      { text: 'Envoyer le lien', onPress: () => { shareGroupInvite(n, row.invite_code).then(() => router.push(`/groupes/${row.id}`)) } },
      { text: 'Plus tard', onPress: () => router.push(`/groupes/${row.id}`) },
    ])
  }

  async function joinByCode() {
    const c = code.trim().toUpperCase()
    if (c.length !== 6 || busy) return
    setBusy(true)
    const { data, error } = await supabase.rpc('join_group_by_code', { p_code: c })
    setBusy(false)
    if (error || !data) return Alert.alert('Impossible de rejoindre', rpcMessage(error, 'Réessaie dans un instant.'))
    setCode(''); setSheet('none')
    router.push(`/groupes/${data as string}`)
  }

  async function joinOpen(g: OpenGroup) {
    if (!meId) return
    const { error } = await supabase.from('group_members').insert({ group_id: g.id, user_id: meId, role: 'member' })
    if (error && error.code !== '23505') return Alert.alert('Impossible de rejoindre', 'Réessaie dans un instant.')
    router.push(`/groupes/${g.id}`)
  }

  if (loading) return <CognixLoader />

  const preview = (c: Conv) => {
    if (!c.last_kind && !c.last_content) return c.created_by === meId ? 'Groupe créé · invite tes camarades' : 'Tu as rejoint le groupe'
    const who = c.last_sender_id === meId ? 'Toi' : (c.last_sender_name ?? 'Membre').split(' ')[0]
    return `${who} : ${messagePreview({ kind: c.last_kind, content: c.last_content, removed_reason: c.last_removed })}`
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}>
        <View style={styles.header}>
          <BackButton />
        </View>
        <Text style={styles.title}>Groupes</Text>
        <Text style={styles.intro}>Révise avec tes camarades : crée ton groupe ou rejoins celui d'un ami.</Text>

        <View style={styles.actions}>
          <TouchableOpacity style={[styles.action, styles.actionPrimary]} onPress={() => setSheet('create')} accessibilityRole="button">
            <Ionicons name="add-circle" size={22} color="#fff" />
            <Text style={[styles.actionText, { color: '#fff' }]}>Créer un groupe</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.action} onPress={() => setSheet('join')} accessibilityRole="button">
            <Ionicons name="keypad" size={19} color={colors.primary} />
            <Text style={styles.actionText}>J'ai un code</Text>
          </TouchableOpacity>
        </View>

        {convs.length === 0 ? (
          <View style={styles.emptyBox}>
            <View style={styles.emptyIcon}><Ionicons name="chatbubbles" size={34} color={colors.primary} /></View>
            <Text style={styles.emptyTitle}>Aucune discussion pour l'instant</Text>
            <Text style={styles.emptyText}>Crée ton groupe de révision et envoie le lien à tes camarades sur WhatsApp.</Text>
          </View>
        ) : (
          <View style={styles.listCard}>
            {convs.map((c, i) => (
              <TouchableOpacity key={c.id} style={[styles.conv, i > 0 && styles.convBorder]} onPress={() => router.push(`/groupes/${c.id}`)} activeOpacity={0.7}>
                <View>
                  <Avatar uri={c.photo_path ? photos[c.photo_path] : undefined} label={initials(c.name)} size={52} background={colorFor(c.id)} textStyle={styles.avatarText} />
                  {c.type === 'prive' && <View style={styles.lock}><Ionicons name="lock-closed" size={9} color="#fff" /></View>}
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <View style={styles.convTop}>
                    <Text style={styles.convName} numberOfLines={1}>{c.name}</Text>
                    <Text style={[styles.convTime, c.unread > 0 && { color: colors.primary, fontWeight: '800' }]}>{listTime(c.last_at)}</Text>
                  </View>
                  <View style={styles.convTop}>
                    <Text style={[styles.convPreview, c.unread > 0 && styles.convPreviewUnread]} numberOfLines={1}>{preview(c)}</Text>
                    {c.unread > 0 && <View style={styles.badge}><Text style={styles.badgeText}>{c.unread > 99 ? '99+' : c.unread}</Text></View>}
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {open.length > 0 && (
          <>
            <Text style={styles.section}>Groupes ouverts de ta classe</Text>
            <View style={styles.listCard}>
              {open.map((g, i) => (
                <View key={g.id} style={[styles.conv, i > 0 && styles.convBorder]}>
                  <View style={[styles.avatar, { backgroundColor: colors.primaryTint }]}><Text style={[styles.avatarText, { color: colors.primary }]}>{initials(g.name)}</Text></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.convName} numberOfLines={1}>{g.name}</Text>
                    <Text style={styles.convPreview}>Créé par un élève de ta classe</Text>
                  </View>
                  <TouchableOpacity style={styles.joinBtn} onPress={() => joinOpen(g)}><Text style={styles.joinText}>Rejoindre</Text></TouchableOpacity>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>

      {/* Créer / rejoindre : feuille en bas d'écran */}
      <Modal visible={sheet !== 'none'} transparent animationType="slide" onRequestClose={() => setSheet('none')}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable style={styles.backdrop} onPress={() => setSheet('none')} />
          <View style={styles.sheet}>
            <View style={styles.handle} />
            {sheet === 'create' ? (
              <>
                <Text style={styles.sheetTitle}>Nouveau groupe</Text>
                <Text style={styles.label}>Nom du groupe</Text>
                <TextInput style={styles.input} placeholder="ex : Les matheux de la Tle C" placeholderTextColor={colors.textMuted}
                  value={name} onChangeText={setName} maxLength={80} autoFocus />
                <Text style={styles.label}>Qui peut entrer ?</Text>
                <TouchableOpacity style={[styles.choice, isPrivate && styles.choiceOn]} onPress={() => setIsPrivate(true)}>
                  <Ionicons name="lock-closed" size={20} color={isPrivate ? colors.primary : colors.textMuted} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.choiceTitle}>Entre amis</Text>
                    <Text style={styles.choiceText}>Seuls ceux qui reçoivent ton lien d'invitation</Text>
                  </View>
                  <Ionicons name={isPrivate ? 'radio-button-on' : 'radio-button-off'} size={22} color={isPrivate ? colors.primary : colors.textMuted} />
                </TouchableOpacity>
                <TouchableOpacity style={[styles.choice, !isPrivate && styles.choiceOn]} onPress={() => setIsPrivate(false)}>
                  <Ionicons name="school" size={20} color={!isPrivate ? colors.primary : colors.textMuted} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.choiceTitle}>Ouvert à ma classe</Text>
                    <Text style={styles.choiceText}>Les élèves de ta classe le voient et peuvent entrer</Text>
                  </View>
                  <Ionicons name={!isPrivate ? 'radio-button-on' : 'radio-button-off'} size={22} color={!isPrivate ? colors.primary : colors.textMuted} />
                </TouchableOpacity>
                <TouchableOpacity style={[styles.cta, (name.trim().length < 3 || busy) && { opacity: 0.5 }]} onPress={create} disabled={name.trim().length < 3 || busy}>
                  <Text style={styles.ctaText}>{busy ? 'Création…' : 'Créer le groupe'}</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={styles.sheetTitle}>Rejoindre un groupe</Text>
                <Text style={styles.label}>Code d'invitation (6 caractères)</Text>
                <TextInput style={[styles.input, styles.codeInput]} placeholder="ABC234" placeholderTextColor="#B8C4D6"
                  value={code} onChangeText={(t) => setCode(t.replace(/[^a-zA-Z0-9]/g, '').toUpperCase())} maxLength={6}
                  autoCapitalize="characters" autoCorrect={false} autoFocus />
                <Text style={styles.hint}>Tu as reçu un lien ? Ouvre-le simplement : il t'inscrit tout seul.</Text>
                <TouchableOpacity style={[styles.cta, (code.length !== 6 || busy) && { opacity: 0.5 }]} onPress={joinByCode} disabled={code.length !== 6 || busy}>
                  <Text style={styles.ctaText}>{busy ? 'Connexion…' : 'Rejoindre'}</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingTop: 52, paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  title: { fontSize: 30, fontFamily: fonts.headingBlack, color: colors.text },
  intro: { fontSize: 14, color: colors.textMuted, marginTop: 4, marginBottom: 16, lineHeight: 19 },
  actions: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  action: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.card, borderRadius: 16, paddingVertical: 14, borderWidth: 1, borderColor: colors.cardBorder },
  actionPrimary: { backgroundColor: colors.primary, borderColor: colors.primary, shadowColor: colors.primary, shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 3 },
  actionText: { fontSize: 14.5, fontWeight: '800', color: colors.primary },

  listCard: { backgroundColor: colors.card, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: colors.cardBorder },
  conv: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  convBorder: { borderTopWidth: 1, borderTopColor: colors.divider },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 17, fontWeight: '900' },
  lock: { position: 'absolute', right: -1, bottom: -1, width: 18, height: 18, borderRadius: 9, backgroundColor: '#0F1B2D', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  convTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  convName: { flex: 1, fontSize: 16, fontWeight: '800', color: colors.text },
  convTime: { fontSize: 12, color: colors.textMuted },
  convPreview: { flex: 1, fontSize: 14, color: colors.textMuted, marginTop: 3 },
  convPreviewUnread: { color: colors.text, fontWeight: '700' },
  badge: { minWidth: 22, height: 22, borderRadius: 11, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, marginTop: 3 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '900' },

  emptyBox: { alignItems: 'center', backgroundColor: colors.card, borderRadius: 20, padding: 26, borderWidth: 1, borderColor: colors.cardBorder },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 16, fontWeight: '900', color: colors.text, marginTop: 12 },
  emptyText: { fontSize: 13.5, color: colors.textMuted, textAlign: 'center', marginTop: 4, lineHeight: 19 },

  section: { fontSize: 13, fontWeight: '900', color: colors.textMuted, marginTop: 22, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  joinBtn: { backgroundColor: colors.primaryTint, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8 },
  joinText: { color: colors.primary, fontWeight: '800', fontSize: 13 },

  backdrop: { flex: 1, backgroundColor: 'rgba(15,27,45,0.45)' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingBottom: 34 },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.cardBorder, marginBottom: 14 },
  sheetTitle: { fontSize: 21, fontFamily: fonts.headingBlack, color: colors.text, marginBottom: 14 },
  label: { fontSize: 12.5, fontWeight: '800', color: colors.textMuted, marginBottom: 6 },
  input: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15.5, color: colors.text, marginBottom: 14 },
  codeInput: { fontSize: 26, letterSpacing: 8, textAlign: 'center', fontWeight: '900' },
  hint: { fontSize: 12.5, color: colors.textMuted, marginTop: -4, marginBottom: 14, textAlign: 'center' },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1.5, borderColor: colors.cardBorder, borderRadius: 16, padding: 13, marginBottom: 10 },
  choiceOn: { borderColor: colors.primary, backgroundColor: '#F3F8FF' },
  choiceTitle: { fontSize: 15, fontWeight: '800', color: colors.text },
  choiceText: { fontSize: 12.5, color: colors.textMuted, marginTop: 1 },
  cta: { backgroundColor: colors.primary, borderRadius: 16, paddingVertical: 15, alignItems: 'center', marginTop: 6 },
  ctaText: { color: '#fff', fontWeight: '900', fontSize: 16 },
})
