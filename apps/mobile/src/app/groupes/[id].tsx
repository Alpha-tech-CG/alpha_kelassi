import { useEffect, useState, useCallback, useMemo, useRef } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet, Image, Modal, Pressable,
  KeyboardAvoidingView, Platform, Alert, ScrollView, ActivityIndicator,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { API_URL } from '../../lib/config'
import { colors, fonts } from '../../lib/theme'
import { newRequestKey, planErrorOf } from '../../lib/billing'
import { useBilling } from '../../hooks/useBilling'
import { CognixLoader } from '../../components/CognixLoader'
import { pickGroupPhoto, shareGroupInvite, signGroupMedia, uploadGroupMedia, inviteLink } from '../../lib/groups'
import { VoicePlayer, VoiceRecorder } from '../../components/VoiceMessage'

// Chat de groupe façon messagerie (28/11) : envoi immédiat (la modération IA
// passe APRÈS, côté serveur, et retire le message pour tous s'il est refusé),
// photos, suppression pour tous, invitation par lien réservée au créateur.

interface GroupInfo { name: string; type: string; invite_code: string; created_by: string }
interface Msg {
  id: string; sender_id: string; content: string; created_at: string
  is_priority?: boolean; kind?: 'text' | 'image' | 'audio'; media_path?: string | null
  duration_ms?: number | null; removed_reason?: string | null
  /** Messages locaux pas encore confirmés par le serveur. */
  local?: { status: 'sending' | 'failed'; uri?: string; retry?: () => void }
}
type Row = { type: 'msg'; msg: Msg; showName: boolean } | { type: 'day'; key: string; label: string }

const COLS = 'id, sender_id, content, created_at, is_priority, kind, media_path, duration_ms, removed_reason'
const NAME_COLORS = ['#1E74E8', '#0F8F4F', '#C2410C', '#7C3AED', '#BE185D', '#0E7490', '#A16207', '#4D7C0F']
const BG = '#EAF1FB'

async function getToken() {
  const { data: { session } } = await supabase.auth.getSession()
  return session?.access_token
}
function colorFor(id: string) {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return NAME_COLORS[h % NAME_COLORS.length]!
}
function hhmm(iso: string) {
  const d = new Date(iso)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
function dayLabel(iso: string) {
  const d = new Date(iso); const today = new Date()
  const key = (x: Date) => `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`
  const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1)
  if (key(d) === key(today)) return "Aujourd'hui"
  if (key(d) === key(yesterday)) return 'Hier'
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
}

export default function GroupChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const [group, setGroup] = useState<GroupInfo | null>(null)
  const [isMember, setIsMember] = useState(false)
  const [members, setMembers] = useState<string[]>([])
  const [messages, setMessages] = useState<Msg[]>([])
  const [names, setNames] = useState<Record<string, string>>({})
  const [media, setMedia] = useState<Record<string, string>>({})
  const [meId, setMeId] = useState<string | null>(null)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [priority, setPriority] = useState(false)
  const [infoOpen, setInfoOpen] = useState(false)
  const [viewer, setViewer] = useState<string | null>(null)
  const [recording, setRecording] = useState(false)
  const { me, can } = useBilling()
  const canWrite = !me || can('study_groups')
  const isOwner = !!group && group.created_by === meId
  const signing = useRef(new Set<string>())

  // ── Chargement ─────────────────────────────────────────────────────────────
  const loadMembers = useCallback(async () => {
    const { data: rows } = await supabase.from('group_members').select('user_id').eq('group_id', id)
    const ids = (rows ?? []).map((m: any) => m.user_id as string)
    setMembers(ids)
    if (!ids.length) return
    const { data: profs } = await supabase.from('public_profiles').select('id, full_name').in('id', ids)
    const map: Record<string, string> = {}
    for (const p of (profs ?? []) as { id: string; full_name: string | null }[]) map[p.id] = p.full_name ?? 'Membre'
    setNames(map)
  }, [id])

  const addMessages = useCallback((incoming: Msg[]) => {
    if (!incoming.length) return
    setMessages((prev) => {
      const byId = new Map(prev.map((m) => [m.id, m]))
      for (const m of incoming) byId.set(m.id, { ...byId.get(m.id), ...m, local: undefined })
      return [...byId.values()].sort((a, b) => a.created_at.localeCompare(b.created_at))
    })
  }, [])

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    setMeId(user?.id ?? null)
    const [{ data: g }, { data: mem }] = await Promise.all([
      supabase.from('study_groups').select('name, type, invite_code, created_by').eq('id', id).maybeSingle(),
      user
        ? supabase.from('group_members').select('user_id').eq('group_id', id).eq('user_id', user.id).maybeSingle()
        : Promise.resolve({ data: null }),
    ])
    setGroup((g as GroupInfo | null) ?? null)
    setIsMember(!!mem)
    if (mem) {
      const { data: msgs } = await supabase.from('group_messages').select(COLS).eq('group_id', id)
        .order('created_at', { ascending: false }).limit(150)
      setMessages(((msgs ?? []) as Msg[]).reverse())
      await loadMembers()
    }
    setLoading(false)
  }, [id, loadMembers])
  useEffect(() => { load() }, [load])

  // ── Temps réel (nouveaux messages + retraits) ─────────────────────────────
  useEffect(() => {
    if (!isMember) return
    let ch: ReturnType<typeof supabase.channel> | null = null
    let cancelled = false
    getToken().then((token) => {
      if (cancelled) return
      if (token) supabase.realtime.setAuth(token)
      ch = supabase.channel(`group:${id}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'group_messages', filter: `group_id=eq.${id}` },
          (payload) => { if (payload.new && (payload.new as Msg).id) addMessages([payload.new as Msg]) })
        .subscribe()
    })
    return () => { cancelled = true; if (ch) supabase.removeChannel(ch) }
  }, [id, isMember, addMessages])

  // Relève de secours toutes les 5 s (réseau mobile, veille) : nouveaux messages
  // + état des 30 derniers (pour voir les retraits même sans temps réel).
  useEffect(() => {
    if (!isMember) return
    const t = setInterval(async () => {
      const { data } = await supabase.from('group_messages').select(COLS).eq('group_id', id)
        .order('created_at', { ascending: false }).limit(30)
      addMessages((data ?? []) as Msg[])
    }, 5000)
    return () => clearInterval(t)
  }, [id, isMember, addMessages])

  // Un auteur inconnu = nouveau membre : on recharge les noms.
  const unknownSender = messages.some((m) => m.sender_id !== meId && !names[m.sender_id])
  useEffect(() => { if (unknownSender) loadMembers() }, [unknownSender, loadMembers])

  // URLs signées des photos.
  useEffect(() => {
    const todo = messages.map((m) => m.media_path).filter((p): p is string => !!p && !media[p] && !signing.current.has(p))
    if (!todo.length) return
    todo.forEach((p) => signing.current.add(p))
    signGroupMedia(todo).then((urls) => setMedia((prev) => ({ ...prev, ...urls })))
  }, [messages, media])

  // ── Envoi ─────────────────────────────────────────────────────────────────
  const post = useCallback(async (tempId: string, payload: Record<string, unknown>): Promise<boolean> => {
    const token = await getToken()
    const res = await fetch(`${API_URL}/api/groups/${id}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, 'Idempotency-Key': newRequestKey() },
      body: JSON.stringify(payload),
    }).catch(() => null)
    const json = res ? await res.json().catch(() => ({})) : {}
    if (res?.ok && json.data) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId))
      addMessages([json.data as Msg])
      return true
    }
    const planErr = planErrorOf(json)
    if (planErr) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId))
      Alert.alert(
        planErr.code === 'QUOTA_EXCEEDED' ? 'Quota atteint' : 'Formule requise',
        planErr.info ? `${planErr.info.title} ${planErr.info.body}` : planErr.message,
        planErr.info
          ? [{ text: 'Voir les formules', onPress: () => router.push(`/abonnement?plan=${planErr.info!.requiredPlan}` as any) }, { text: 'Plus tard', style: 'cancel' }]
          : [{ text: 'OK' }],
      )
      return false
    }
    setMessages((prev) => prev.map((m) => m.id === tempId ? { ...m, local: { ...m.local!, status: 'failed' } } : m))
    return false
  }, [id, router, addMessages])

  const sendText = useCallback(() => {
    const content = input.trim()
    if (!content || !meId) return
    const tempId = `tmp-${Date.now()}`
    const payload = { kind: 'text', content, priority }
    const retry = () => {
      setMessages((prev) => prev.map((m) => m.id === tempId ? { ...m, local: { ...m.local!, status: 'sending' } } : m))
      post(tempId, payload)
    }
    // Affiché tout de suite, comme dans une messagerie.
    setMessages((prev) => [...prev, {
      id: tempId, sender_id: meId, content, created_at: new Date().toISOString(), kind: 'text',
      is_priority: priority, local: { status: 'sending', retry },
    }])
    setInput('')
    setPriority(false)
    post(tempId, payload)
  }, [input, meId, priority, post])

  const sendPhoto = useCallback(async (source: 'camera' | 'library') => {
    if (!meId) return
    let asset
    try { asset = await pickGroupPhoto(source) } catch (e) { return Alert.alert('Photo', (e as Error).message) }
    if (!asset) return
    const caption = input.trim()
    const tempId = `tmp-${Date.now()}`
    setMessages((prev) => [...prev, {
      id: tempId, sender_id: meId, content: caption, created_at: new Date().toISOString(), kind: 'image',
      local: { status: 'sending', uri: asset.uri },
    }])
    setInput('')
    const png = asset.mimeType?.includes('png') || asset.uri.toLowerCase().endsWith('.png')
    const run = async () => {
      try {
        const path = await uploadGroupMedia(id, asset.uri, png ? 'png' : 'jpg', png ? 'image/png' : 'image/jpeg')
        setMedia((prev) => ({ ...prev, [path]: asset.uri }))
        await post(tempId, { kind: 'image', content: caption, media_path: path })
      } catch {
        setMessages((prev) => prev.map((m) => m.id === tempId ? { ...m, local: { status: 'failed', uri: asset.uri, retry: run } } : m))
      }
    }
    setMessages((prev) => prev.map((m) => m.id === tempId ? { ...m, local: { status: 'sending', uri: asset.uri, retry: run } } : m))
    run()
  }, [id, meId, input, post])

  const sendAudio = useCallback((uri: string, durationMs: number) => {
    setRecording(false)
    if (!meId) return
    const tempId = `tmp-${Date.now()}`
    const run = async () => {
      setMessages((prev) => prev.map((m) => m.id === tempId ? { ...m, local: { status: 'sending', uri, retry: run } } : m))
      try {
        const path = await uploadGroupMedia(id, uri, 'm4a', 'audio/mp4')
        setMedia((prev) => ({ ...prev, [path]: uri }))
        await post(tempId, { kind: 'audio', content: '', media_path: path, duration_ms: Math.round(durationMs) })
      } catch {
        setMessages((prev) => prev.map((m) => m.id === tempId ? { ...m, local: { status: 'failed', uri, retry: run } } : m))
      }
    }
    setMessages((prev) => [...prev, {
      id: tempId, sender_id: meId, content: '', created_at: new Date().toISOString(), kind: 'audio',
      duration_ms: durationMs, local: { status: 'sending', uri, retry: run },
    }])
    run()
  }, [id, meId, post])

  function attach() {
    Alert.alert('Envoyer une photo', undefined, [
      { text: 'Prendre une photo', onPress: () => sendPhoto('camera') },
      { text: 'Choisir dans la galerie', onPress: () => sendPhoto('library') },
      { text: 'Annuler', style: 'cancel' },
    ])
  }

  // ── Actions sur un message ────────────────────────────────────────────────
  async function removeForAll(m: Msg) {
    const token = await getToken()
    const res = await fetch(`${API_URL}/api/groups/${id}/messages/${m.id}`, {
      method: 'DELETE', headers: { Authorization: `Bearer ${token}` },
    }).catch(() => null)
    if (!res?.ok) return Alert.alert('Erreur', 'Suppression impossible. Réessaie.')
    addMessages([{ ...m, content: '', media_path: null, removed_reason: m.sender_id === meId ? 'author' : 'owner' }])
  }

  function onLongPress(m: Msg) {
    if (m.local || m.removed_reason) return
    const mine = m.sender_id === meId
    const options: { text: string; style?: 'destructive' | 'cancel'; onPress?: () => void }[] = []
    if (mine || isOwner) {
      options.push({ text: 'Supprimer pour tous', style: 'destructive', onPress: () => {
        Alert.alert('Supprimer ce message ?', 'Il disparaîtra pour tous les membres.', [
          { text: 'Annuler', style: 'cancel' },
          { text: 'Supprimer', style: 'destructive', onPress: () => removeForAll(m) },
        ])
      } })
    }
    if (!mine) {
      options.push({ text: 'Signaler', onPress: async () => {
        if (!meId) return
        await supabase.from('moderation_flags').insert({ message_id: m.id, flagged_user_id: m.sender_id, reporter_id: meId, reason: 'Signalé par un membre' })
        Alert.alert('Merci', 'Un modérateur Cognix va examiner ce message.')
      } })
    }
    options.push({ text: 'Annuler', style: 'cancel' })
    Alert.alert('Message', undefined, options)
  }

  // ── Groupe : quitter / supprimer ──────────────────────────────────────────
  function leave() {
    Alert.alert('Quitter le groupe ?', 'Tu ne recevras plus ses messages.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Quitter', style: 'destructive', onPress: async () => {
        if (!meId) return
        await supabase.from('group_members').delete().eq('group_id', id).eq('user_id', meId)
        setInfoOpen(false); router.back()
      } },
    ])
  }
  function deleteGroup() {
    Alert.alert('Supprimer le groupe ?', 'Le groupe et tous ses messages seront effacés pour tous les membres. Cette action est définitive.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => {
        const { error } = await supabase.from('study_groups').delete().eq('id', id)
        if (error) return Alert.alert('Erreur', 'Suppression impossible.')
        setInfoOpen(false); router.back()
      } },
    ])
  }

  async function joinOpenGroup() {
    if (!meId) return
    const { error } = await supabase.from('group_members').insert({ group_id: id, user_id: meId, role: 'member' })
    if (error && error.code !== '23505') return Alert.alert('Impossible de rejoindre', 'Réessaie dans un instant.')
    setLoading(true)
    load()
  }

  // ── Lignes (inversées : la plus récente en bas) ───────────────────────────
  const rows = useMemo<Row[]>(() => {
    const out: Row[] = []
    let lastDay = ''
    messages.forEach((m, i) => {
      const day = new Date(m.created_at).toDateString()
      if (day !== lastDay) { out.push({ type: 'day', key: `day-${day}`, label: dayLabel(m.created_at) }); lastDay = day }
      const prev = messages[i - 1]
      const showName = !prev || prev.sender_id !== m.sender_id || new Date(prev.created_at).toDateString() !== day
      out.push({ type: 'msg', msg: m, showName })
    })
    return out.reverse()
  }, [messages])

  if (loading) return <CognixLoader />

  const header = (
    <View style={styles.header}>
      <TouchableOpacity onPress={() => (router.canGoBack() ? router.back() : router.replace('/groupes'))} hitSlop={12} accessibilityLabel="Retour">
        <Ionicons name="arrow-back" size={24} color="#fff" />
      </TouchableOpacity>
      <TouchableOpacity style={styles.headerMain} onPress={() => isMember && setInfoOpen(true)} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel="Infos du groupe">
        <View style={styles.headerAvatar}><Text style={styles.headerAvatarText}>{group?.name?.[0]?.toUpperCase() ?? '?'}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>{group?.name ?? 'Groupe'}</Text>
          {isMember && <Text style={styles.headerSub} numberOfLines={1}>{members.length} membre{members.length > 1 ? 's' : ''} · touche pour les infos</Text>}
        </View>
      </TouchableOpacity>
      {isMember && isOwner && group && (
        <TouchableOpacity onPress={() => shareGroupInvite(group.name, group.invite_code)} hitSlop={12} accessibilityLabel="Inviter">
          <Ionicons name="person-add" size={22} color="#fff" />
        </TouchableOpacity>
      )}
    </View>
  )

  if (!isMember) {
    return (
      <View style={styles.container}>
        {header}
        <View style={styles.gate}>
          {group && group.type !== 'prive' ? (
            <>
              <Text style={styles.gateText}>Rejoins ce groupe pour lire et écrire les messages.</Text>
              <TouchableOpacity style={styles.gateBtn} onPress={joinOpenGroup}><Text style={styles.gateBtnText}>Rejoindre le groupe</Text></TouchableOpacity>
            </>
          ) : (
            <Text style={styles.gateText}>Ce groupe est privé. Demande le lien d'invitation à son créateur.</Text>
          )}
        </View>
      </View>
    )
  }

  const hasText = input.trim().length > 0

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      {header}

      <FlatList
        style={{ backgroundColor: BG }}
        data={rows}
        inverted
        keyExtractor={(r) => (r.type === 'day' ? r.key : r.msg.id)}
        contentContainerStyle={styles.list}
        ListFooterComponent={messages.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Bienvenue dans {group?.name} 👋</Text>
            <Text style={styles.emptyText}>{isOwner ? 'Invite tes camarades avec le bouton en haut à droite, puis lance la discussion.' : 'Dis bonjour et lance la discussion !'}</Text>
          </View>
        ) : null}
        renderItem={({ item }) => {
          if (item.type === 'day') return <View style={styles.dayWrap}><Text style={styles.day}>{item.label}</Text></View>
          const m = item.msg
          const mine = m.sender_id === meId
          const removed = !!m.removed_reason
          const img = m.kind === 'image' && !removed ? (m.local?.uri ?? (m.media_path ? media[m.media_path] : undefined)) : undefined
          return (
            <View style={[styles.row, mine && styles.rowMine, item.showName && { marginTop: 6 }]}>
              <Pressable
                onLongPress={() => onLongPress(m)}
                onPress={() => { if (m.local?.status === 'failed') m.local.retry?.() }}
                delayLongPress={350}
                style={[
                  styles.bubble, mine ? styles.bubbleMine : styles.bubbleOther,
                  item.showName && (mine ? styles.tailMine : styles.tailOther),
                  m.is_priority && !removed && styles.bubblePriority,
                  m.kind === 'image' && !removed && styles.bubbleImage,
                ]}
              >
                {!mine && item.showName && (
                  <Text style={[styles.sender, { color: colorFor(m.sender_id) }]} numberOfLines={1}>
                    {names[m.sender_id] ?? 'Membre'}{group?.created_by === m.sender_id ? ' · créateur' : ''}
                  </Text>
                )}
                {m.is_priority && !removed && <Text style={styles.priorityTag}>★ Question prioritaire</Text>}
                {removed ? (
                  <Text style={styles.removed}>
                    <Ionicons name="ban" size={13} color={colors.textMuted} />{' '}
                    {m.removed_reason === 'moderation' || m.removed_reason === 'admin'
                      ? 'Message retiré par la modération'
                      : m.removed_reason === 'owner' ? 'Message supprimé par le créateur du groupe' : 'Ce message a été supprimé'}
                  </Text>
                ) : (
                  <>
                    {m.kind === 'image' && (
                      <TouchableOpacity activeOpacity={0.9} onPress={() => img && setViewer(img)} onLongPress={() => onLongPress(m)}>
                        {img ? <Image source={{ uri: img }} style={styles.photo} /> : <View style={[styles.photo, styles.photoLoading]}><ActivityIndicator color={colors.primary} /></View>}
                      </TouchableOpacity>
                    )}
                    {m.kind === 'audio' && (
                      <VoicePlayer
                        uri={m.local?.uri ?? (m.media_path ? media[m.media_path] : undefined)}
                        durationMs={m.duration_ms}
                        tint={mine ? colors.primary : colorFor(m.sender_id)}
                      />
                    )}
                    {!!m.content && <Text style={[styles.msgText, m.kind === 'image' && { paddingHorizontal: 6, paddingTop: 4 }]}>{m.content}</Text>}
                  </>
                )}
                <View style={[styles.meta, m.kind === 'image' && !removed && { paddingHorizontal: 6 }]}>
                  {m.local?.status === 'failed'
                    ? <Text style={styles.failed}>Échec · touche pour réessayer</Text>
                    : <Text style={styles.time}>{hhmm(m.created_at)}</Text>}
                  {mine && !removed && (
                    m.local?.status === 'sending' ? <Ionicons name="time-outline" size={13} color={colors.textMuted} />
                    : m.local?.status === 'failed' ? <Ionicons name="alert-circle" size={14} color="#DC2626" />
                    : <Ionicons name="checkmark-done" size={15} color={colors.primary} />
                  )}
                </View>
              </Pressable>
            </View>
          )
        }}
      />

      {!canWrite ? (
        <TouchableOpacity style={styles.readOnly} onPress={() => router.push('/abonnement?plan=starter' as any)} accessibilityRole="button">
          <Text style={styles.readOnlyText}>Lecture seule avec la formule Gratuit. Participe aux discussions dès Starter →</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.composer}>
          {priority && <Text style={styles.priorityOn}>★ Question prioritaire : visible en premier par les enseignants et tuteurs</Text>}
          {recording ? (
            <VoiceRecorder onCancel={() => setRecording(false)} onDone={sendAudio} />
          ) : (
          <View style={styles.inputRow}>
            <View style={styles.pill}>
              <TouchableOpacity
                onPress={() => {
                  if (me && !can('priority_study_groups')) {
                    return Alert.alert('Questions prioritaires', 'Mettre une question en avant pour les enseignants et tuteurs est inclus dans Pro.', [
                      { text: 'Voir les formules', onPress: () => router.push('/abonnement?plan=pro' as any) }, { text: 'Plus tard', style: 'cancel' },
                    ])
                  }
                  setPriority((p) => !p)
                }}
                hitSlop={8} accessibilityRole="switch" accessibilityState={{ checked: priority }} accessibilityLabel="Question prioritaire"
              >
                <Ionicons name={priority ? 'star' : 'star-outline'} size={22} color={priority ? '#E0A100' : colors.textMuted} />
              </TouchableOpacity>
              <TextInput
                style={styles.input} placeholder="Message" placeholderTextColor={colors.textMuted}
                value={input} onChangeText={setInput} multiline maxLength={2000} accessibilityLabel="Message"
              />
              <TouchableOpacity onPress={attach} hitSlop={8} accessibilityLabel="Joindre une photo">
                <Ionicons name="image-outline" size={23} color={colors.textMuted} />
              </TouchableOpacity>
              {!hasText && (
                <TouchableOpacity onPress={() => sendPhoto('camera')} hitSlop={8} style={{ marginLeft: 12 }} accessibilityLabel="Prendre une photo">
                  <Ionicons name="camera-outline" size={24} color={colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>
            {/* Comme dans une messagerie : micro quand le champ est vide, avion en papier sinon. */}
            <TouchableOpacity
              style={styles.sendBtn}
              onPress={hasText ? sendText : () => setRecording(true)}
              accessibilityRole="button" accessibilityLabel={hasText ? 'Envoyer' : 'Enregistrer un message vocal'}
            >
              {hasText
                ? <Ionicons name="send" size={20} color="#fff" style={{ marginLeft: 3 }} />
                : <Ionicons name="mic" size={23} color="#fff" />}
            </TouchableOpacity>
          </View>
          )}
          <Text style={styles.modHint}>Messages vérifiés par la modération après l'envoi · appui long sur un message pour les options</Text>
        </View>
      )}

      {/* Photo en plein écran */}
      <Modal visible={!!viewer} transparent animationType="fade" onRequestClose={() => setViewer(null)}>
        <Pressable style={styles.viewer} onPress={() => setViewer(null)}>
          {viewer && <Image source={{ uri: viewer }} style={styles.viewerImg} resizeMode="contain" />}
          <View style={styles.viewerClose}><Ionicons name="close" size={28} color="#fff" /></View>
        </Pressable>
      </Modal>

      {/* Infos du groupe */}
      <Modal visible={infoOpen} animationType="slide" transparent onRequestClose={() => setInfoOpen(false)}>
        <Pressable style={styles.sheetBackdrop} onPress={() => setInfoOpen(false)} />
        <View style={styles.sheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHead}>
            <View style={[styles.headerAvatar, styles.sheetAvatar]}><Text style={[styles.headerAvatarText, { fontSize: 26 }]}>{group?.name?.[0]?.toUpperCase()}</Text></View>
            <Text style={styles.sheetTitle}>{group?.name}</Text>
            <Text style={styles.sheetSub}>{group?.type === 'prive' ? 'Groupe entre amis' : 'Ouvert à la classe'} · {members.length} membre{members.length > 1 ? 's' : ''}</Text>
          </View>
          <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ paddingBottom: 12 }}>
            {isOwner && group && (
              <View style={styles.inviteCard}>
                <Text style={styles.inviteTitle}>Inviter des camarades</Text>
                <Text style={styles.inviteLink} numberOfLines={1}>{inviteLink(group.invite_code)}</Text>
                <Text style={styles.inviteCode}>Code : {group.invite_code}</Text>
                <TouchableOpacity style={styles.inviteBtn} onPress={() => shareGroupInvite(group.name, group.invite_code)}>
                  <Ionicons name="share-social" size={18} color="#fff" />
                  <Text style={styles.inviteBtnText}>Partager le lien d'invitation</Text>
                </TouchableOpacity>
              </View>
            )}
            <Text style={styles.sheetSection}>Membres</Text>
            {members.map((uid) => (
              <View key={uid} style={styles.memberRow}>
                <View style={[styles.memberAvatar, { backgroundColor: colorFor(uid) }]}><Text style={styles.memberAvatarText}>{(names[uid] ?? 'M')[0]?.toUpperCase()}</Text></View>
                <Text style={styles.memberName} numberOfLines={1}>{uid === meId ? 'Toi' : (names[uid] ?? 'Membre')}</Text>
                {group?.created_by === uid && <Text style={styles.ownerTag}>Créateur</Text>}
              </View>
            ))}
            <TouchableOpacity style={styles.dangerRow} onPress={isOwner ? deleteGroup : leave}>
              <Ionicons name={isOwner ? 'trash-outline' : 'exit-outline'} size={20} color="#DC2626" />
              <Text style={styles.dangerText}>{isOwner ? 'Supprimer le groupe' : 'Quitter le groupe'}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.primary, paddingTop: 52, paddingHorizontal: 14, paddingBottom: 12 },
  headerMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  headerAvatarText: { color: '#fff', fontSize: 18, fontWeight: '900' },
  headerTitle: { color: '#fff', fontSize: 17, fontFamily: fonts.headingBlack },
  headerSub: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 1 },

  list: { paddingHorizontal: 10, paddingVertical: 10 },
  dayWrap: { alignItems: 'center', marginVertical: 10 },
  day: { backgroundColor: '#fff', color: colors.textMuted, fontSize: 12, fontWeight: '700', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 10, overflow: 'hidden', textTransform: 'capitalize' },
  row: { flexDirection: 'row', marginTop: 2 },
  rowMine: { justifyContent: 'flex-end' },
  bubble: { maxWidth: '80%', paddingHorizontal: 10, paddingTop: 6, paddingBottom: 4, borderRadius: 14, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  bubbleMine: { backgroundColor: '#D6E8FF' },
  bubbleOther: { backgroundColor: '#fff' },
  tailMine: { borderTopRightRadius: 3 },
  tailOther: { borderTopLeftRadius: 3 },
  bubbleImage: { padding: 4 },
  bubblePriority: { borderWidth: 1.5, borderColor: '#F2B705' },
  sender: { fontSize: 12.5, fontWeight: '800', marginBottom: 2 },
  priorityTag: { fontSize: 11, fontWeight: '900', color: '#8A5A00', marginBottom: 2 },
  msgText: { fontSize: 15, color: colors.text, lineHeight: 20 },
  removed: { fontSize: 14, color: colors.textMuted, fontStyle: 'italic' },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4, marginTop: 2 },
  time: { fontSize: 11, color: colors.textMuted },
  failed: { fontSize: 11, color: '#DC2626', fontWeight: '700' },
  photo: { width: 230, height: 230, borderRadius: 10, backgroundColor: '#DCE6F5' },
  photoLoading: { alignItems: 'center', justifyContent: 'center' },

  emptyCard: { alignSelf: 'center', backgroundColor: '#FFF8DB', borderRadius: 12, padding: 14, marginVertical: 20, maxWidth: 300 },
  emptyTitle: { fontSize: 14, fontWeight: '900', color: '#5C4300', textAlign: 'center' },
  emptyText: { fontSize: 13, color: '#5C4300', textAlign: 'center', marginTop: 4, lineHeight: 18 },

  composer: { backgroundColor: BG, paddingHorizontal: 8, paddingTop: 6 },
  priorityOn: { fontSize: 12, fontWeight: '800', color: '#8A5A00', paddingHorizontal: 8, paddingBottom: 6 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  pill: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', backgroundColor: '#fff', borderRadius: 24, paddingHorizontal: 12, paddingVertical: 10, gap: 10, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  input: { flex: 1, fontSize: 16, color: colors.text, maxHeight: 120, paddingVertical: 0, paddingTop: 1 },
  sendBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', shadowColor: colors.primary, shadowOpacity: 0.35, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
  sendBtnIdle: { backgroundColor: '#9DBEF0', shadowOpacity: 0, elevation: 0 },
  modHint: { fontSize: 10.5, color: colors.textMuted, textAlign: 'center', paddingVertical: 6 },
  readOnly: { backgroundColor: '#FFF8E6', paddingHorizontal: 14, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#F2D48A' },
  readOnlyText: { fontSize: 12, color: '#5C4300', fontWeight: '700' },

  gate: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14 },
  gateText: { fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 20 },
  gateBtn: { backgroundColor: colors.primary, borderRadius: 24, paddingHorizontal: 22, paddingVertical: 12 },
  gateBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },

  viewer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.95)', alignItems: 'center', justifyContent: 'center' },
  viewerImg: { width: '100%', height: '80%' },
  viewerClose: { position: 'absolute', top: 52, right: 20 },

  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(15,27,45,0.45)' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 18, paddingBottom: 30 },
  sheetHandle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: '#DCE6F5', marginTop: 10 },
  sheetHead: { alignItems: 'center', paddingVertical: 14 },
  sheetAvatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primary },
  sheetTitle: { fontSize: 19, fontFamily: fonts.headingBlack, color: colors.text, marginTop: 10, textAlign: 'center' },
  sheetSub: { fontSize: 13, color: colors.textMuted, marginTop: 3 },
  inviteCard: { backgroundColor: colors.primaryTint, borderRadius: 16, padding: 14, marginBottom: 14 },
  inviteTitle: { fontSize: 14, fontWeight: '900', color: colors.text },
  inviteLink: { fontSize: 12.5, color: colors.primary, marginTop: 6 },
  inviteCode: { fontSize: 13, fontWeight: '800', color: colors.text, marginTop: 4, letterSpacing: 1 },
  inviteBtn: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, borderRadius: 22, paddingVertical: 11, marginTop: 12 },
  inviteBtnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  sheetSection: { fontSize: 13, fontWeight: '900', color: colors.textMuted, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  memberRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  memberAvatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  memberAvatarText: { color: '#fff', fontWeight: '900', fontSize: 15 },
  memberName: { flex: 1, fontSize: 15, color: colors.text, fontWeight: '700' },
  ownerTag: { fontSize: 11, fontWeight: '800', color: colors.primary, backgroundColor: colors.primaryTint, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, overflow: 'hidden' },
  dangerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14, marginTop: 10, borderTopWidth: 1, borderTopColor: '#EEF2F8' },
  dangerText: { fontSize: 15, fontWeight: '800', color: '#DC2626' },
})
