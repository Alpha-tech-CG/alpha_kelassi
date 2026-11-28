import { useState, useCallback } from 'react'
import { ScrollView, View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native'
import { useRouter, useFocusEffect } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { colors, radius, cardShadow, fonts } from '../../lib/theme'
import { BackButton } from '../../components/BackButton'
import { CognixLoader } from '../../components/CognixLoader'
import { shareGroupInvite } from '../../lib/groups'

// Les groupes sont créés par les élèves eux-mêmes (migr 082) :
//  • « Entre amis » (privé) : on y entre seulement avec le code d'invitation ;
//  • « Ouvert à ma classe » : visible par les élèves de la même classe.

interface Group { id: string; name: string; type: string; invite_code?: string; created_by?: string }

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
  const [mine, setMine] = useState<Group[]>([])
  const [open, setOpen] = useState<Group[]>([])
  const [busy, setBusy] = useState(false)
  const [mode, setMode] = useState<'none' | 'create' | 'join'>('none')
  const [name, setName] = useState('')
  const [isPrivate, setIsPrivate] = useState(true)
  const [code, setCode] = useState('')
  const [meId, setMeId] = useState<string | null>(null)

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }
    setMeId(user.id)
    const [{ data: memberships }, { data: me }] = await Promise.all([
      supabase.from('group_members').select('group_id, joined_at, study_groups(id, name, type, invite_code, created_by)')
        .eq('user_id', user.id).order('joined_at', { ascending: false }),
      supabase.from('users').select('study_level_pref').eq('id', user.id).maybeSingle(),
    ])
    const myGroups = (memberships ?? []).map((m: any) => m.study_groups).filter(Boolean) as Group[]
    setMine(myGroups)

    const level = (me as { study_level_pref?: string | null } | null)?.study_level_pref
    if (level) {
      const joined = new Set(myGroups.map((g) => g.id))
      const { data: all } = await supabase.from('study_groups').select('id, name, type')
        .eq('type', 'classe').eq('study_level', level)
        .order('created_at', { ascending: false }).limit(30)
      setOpen(((all ?? []) as Group[]).filter((g) => !joined.has(g.id)))
    } else setOpen([])
    setLoading(false)
  }, [])
  useFocusEffect(useCallback(() => { load() }, [load]))

  async function create() {
    const n = name.trim()
    if (n.length < 3 || busy) return
    setBusy(true)
    const { data, error } = await supabase.rpc('create_study_group', { p_name: n, p_private: isPrivate })
    setBusy(false)
    const row = Array.isArray(data) ? data[0] : data
    if (error || !row?.id) return Alert.alert('Création impossible', rpcMessage(error, 'Réessaie dans un instant.'))
    setName(''); setMode('none')
    Alert.alert(
      'Groupe créé',
      'Envoie le lien d’invitation à tes camarades pour qu’ils te rejoignent.',
      [
        { text: 'Envoyer le lien', onPress: () => { shareGroupInvite(n, row.invite_code).then(() => router.push(`/groupes/${row.id}`)) } },
        { text: 'Ouvrir le groupe', onPress: () => router.push(`/groupes/${row.id}`) },
      ],
    )
  }

  async function joinByCode() {
    const c = code.trim().toUpperCase()
    if (c.length !== 6 || busy) return
    setBusy(true)
    const { data, error } = await supabase.rpc('join_group_by_code', { p_code: c })
    setBusy(false)
    if (error || !data) return Alert.alert('Impossible de rejoindre', rpcMessage(error, 'Réessaie dans un instant.'))
    setCode(''); setMode('none')
    router.push(`/groupes/${data as string}`)
  }

  async function joinOpen(g: Group) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { error } = await supabase.from('group_members').insert({ group_id: g.id, user_id: user.id, role: 'member' })
    if (error && error.code !== '23505') return Alert.alert('Impossible de rejoindre', 'Réessaie dans un instant.')
    router.push(`/groupes/${g.id}`)
  }

  if (loading) return <CognixLoader />

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <BackButton />
        <Text style={styles.title}>Groupes de révision</Text>
        <View style={{ width: 40 }} />
      </View>

      <Text style={styles.intro}>Crée ton groupe avec tes camarades, ou rejoins celui d'un ami avec son code.</Text>

      <View style={styles.actions}>
        <TouchableOpacity style={[styles.action, mode === 'create' && styles.actionOn]} onPress={() => setMode(mode === 'create' ? 'none' : 'create')} accessibilityRole="button">
          <Text style={[styles.actionIcon, mode === 'create' && { color: '#fff' }]}>＋</Text>
          <Text style={[styles.actionText, mode === 'create' && { color: '#fff' }]}>Créer un groupe</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.action, mode === 'join' && styles.actionOn]} onPress={() => setMode(mode === 'join' ? 'none' : 'join')} accessibilityRole="button">
          <Text style={[styles.actionIcon, mode === 'join' && { color: '#fff' }]}>#</Text>
          <Text style={[styles.actionText, mode === 'join' && { color: '#fff' }]}>Rejoindre avec un code</Text>
        </TouchableOpacity>
      </View>

      {mode === 'create' && (
        <View style={styles.form}>
          <Text style={styles.label}>Nom du groupe</Text>
          <TextInput style={styles.input} placeholder="ex : Les matheux de la Tle C" placeholderTextColor={colors.textMuted}
            value={name} onChangeText={setName} maxLength={80} autoFocus />
          <Text style={styles.label}>Qui peut entrer ?</Text>
          <View style={styles.typeRow}>
            <TouchableOpacity style={[styles.typeChip, isPrivate && styles.typeChipOn]} onPress={() => setIsPrivate(true)}>
              <Text style={[styles.typeChipText, isPrivate && styles.typeChipTextOn]}>Entre amis (code)</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.typeChip, !isPrivate && styles.typeChipOn]} onPress={() => setIsPrivate(false)}>
              <Text style={[styles.typeChipText, !isPrivate && styles.typeChipTextOn]}>Ouvert à ma classe</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.hint}>{isPrivate
            ? 'Seuls les camarades à qui tu donnes le code pourront entrer.'
            : 'Les élèves de ta classe verront ton groupe et pourront y entrer.'}</Text>
          <TouchableOpacity style={[styles.createBtn, (name.trim().length < 3 || busy) && { opacity: 0.5 }]} onPress={create} disabled={name.trim().length < 3 || busy}>
            <Text style={styles.createText}>{busy ? 'Création…' : 'Créer le groupe'}</Text>
          </TouchableOpacity>
        </View>
      )}

      {mode === 'join' && (
        <View style={styles.form}>
          <Text style={styles.label}>Code d'invitation</Text>
          <TextInput style={[styles.input, styles.codeInput]} placeholder="ABC234" placeholderTextColor={colors.textMuted}
            value={code} onChangeText={(t) => setCode(t.replace(/[^a-zA-Z0-9]/g, '').toUpperCase())} maxLength={6}
            autoCapitalize="characters" autoCorrect={false} autoFocus />
          <TouchableOpacity style={[styles.createBtn, (code.length !== 6 || busy) && { opacity: 0.5 }]} onPress={joinByCode} disabled={code.length !== 6 || busy}>
            <Text style={styles.createText}>{busy ? 'Connexion…' : 'Rejoindre'}</Text>
          </TouchableOpacity>
        </View>
      )}

      <Text style={styles.section}>Mes groupes</Text>
      {mine.length === 0 ? (
        <Text style={styles.empty}>Tu n'es dans aucun groupe. Crée le tien et invite tes camarades !</Text>
      ) : mine.map((g) => (
        <TouchableOpacity key={g.id} style={styles.card} onPress={() => router.push(`/groupes/${g.id}`)}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{g.name[0]?.toUpperCase()}</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardName} numberOfLines={1}>{g.name}</Text>
            <Text style={styles.cardType}>{g.type === 'prive' ? 'Entre amis' : 'Ouvert à la classe'}{g.created_by === meId ? ' · tu es le créateur' : ''}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </TouchableOpacity>
      ))}

      {open.length > 0 && (
        <>
          <Text style={styles.section}>Groupes ouverts de ta classe</Text>
          {open.map((g) => (
            <View key={g.id} style={styles.card}>
              <View style={[styles.avatar, { backgroundColor: colors.primaryTint }]}><Text style={[styles.avatarText, { color: colors.primary }]}>{g.name[0]?.toUpperCase()}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardName} numberOfLines={1}>{g.name}</Text>
                <Text style={styles.cardType}>Créé par un élève de ta classe</Text>
              </View>
              <TouchableOpacity style={styles.joinBtn} onPress={() => joinOpen(g)}><Text style={styles.joinText}>Rejoindre</Text></TouchableOpacity>
            </View>
          ))}
        </>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingTop: 56, paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  title: { fontSize: 20, fontFamily: fonts.headingBlack, color: colors.text },
  intro: { fontSize: 13, color: colors.textMuted, marginBottom: 14, lineHeight: 18 },
  actions: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  action: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, paddingVertical: 14, paddingHorizontal: 10, alignItems: 'center', borderWidth: 1, borderColor: colors.cardBorder, ...cardShadow },
  actionOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  actionIcon: { fontSize: 22, fontWeight: '900', color: colors.primary, marginBottom: 4 },
  actionText: { fontSize: 13, fontWeight: '800', color: colors.text, textAlign: 'center' },
  form: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, marginBottom: 18, borderWidth: 1, borderColor: colors.cardBorder, ...cardShadow },
  label: { fontSize: 12, fontWeight: '800', color: colors.textMuted, marginBottom: 6 },
  input: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: colors.text, marginBottom: 12 },
  codeInput: { fontSize: 22, letterSpacing: 6, textAlign: 'center', fontWeight: '900' },
  typeRow: { flexDirection: 'row', gap: 8, marginBottom: 8, flexWrap: 'wrap' },
  typeChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, borderColor: colors.cardBorder },
  typeChipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  typeChipText: { fontSize: 13, color: colors.textMuted, fontWeight: '700' },
  typeChipTextOn: { color: '#fff' },
  hint: { fontSize: 12, color: colors.textMuted, marginBottom: 12 },
  createBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 13, alignItems: 'center' },
  createText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  section: { fontSize: 16, fontWeight: '900', color: colors.text, marginTop: 16, marginBottom: 10 },
  empty: { fontSize: 13, color: colors.textMuted, marginBottom: 6 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: radius.lg, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.cardBorder, ...cardShadow },
  avatar: { width: 46, height: 46, borderRadius: 15, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 18, fontWeight: '900' },
  cardName: { fontSize: 15, fontWeight: '800', color: colors.text },
  cardType: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  chevron: { fontSize: 22, color: colors.primary },
  joinBtn: { backgroundColor: colors.primaryTint, borderRadius: radius.full, paddingHorizontal: 16, paddingVertical: 8 },
  joinText: { color: colors.primary, fontWeight: '800', fontSize: 13 },
})
