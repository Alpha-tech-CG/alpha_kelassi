import { useEffect, useState, useCallback, useMemo, useRef } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet, Image, Modal, Pressable,
  KeyboardAvoidingView, Platform, Alert, ScrollView, ActivityIndicator,
  type NativeSyntheticEvent, type NativeScrollEvent,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { API_URL } from '../../lib/config'
import { colors, fonts } from '../../lib/theme'
import { newRequestKey, planErrorOf } from '../../lib/billing'
import { useBilling } from '../../hooks/useBilling'
import { CognixLoader } from '../../components/CognixLoader'
import {
  pickGroupPhotos, shareGroupInvite, signGroupMedia, uploadGroupMedia, inviteLink,
  colorFor, initials, hhmm, dayLabel, messagePreview, REACTIONS, reactionSummary, isMissingColumn,
  changeGroupPhoto, updateGroup,
} from '../../lib/groups'
import { WALLPAPERS, getWallpaper, setWallpaper, setWallpaperPhoto, type Wallpaper, type WallpaperId } from '../../lib/wallpapers'
import { VOICE_ENABLED, VoicePlayer, VoiceRecorder } from '../../components/VoiceMessage'
import { ActionSheet } from '../../components/ActionSheet'
import { ChatWallpaper } from '../../components/ChatWallpaper'
import { Avatar } from '../../components/ProfilePhotos'
import { signProfilePhotos } from '../../lib/profilePhotos'

// Chat de groupe façon messagerie : envoi immédiat (modération IA après, côté
// serveur), réponses, photos (plusieurs d'un coup), messages vocaux (1.0.21),
// réactions emoji, photos de profil des membres, « … écrit », non lus,
// suppression pour tous, invitation par lien réservée au créateur.

interface GroupInfo {
  name: string; type: string; invite_code: string; created_by: string
  /** migr 088 */
  description?: string | null; photo_path?: string | null
}
interface Msg {
  id: string; sender_id: string; content: string; created_at: string
  is_priority?: boolean; kind?: 'text' | 'image' | 'audio'; media_path?: string | null
  duration_ms?: number | null; removed_reason?: string | null; reply_to_id?: string | null
  /** { "<user_id>": "👍" } (migr 087). */
  reactions?: Record<string, string> | null
  /** Épinglé par le créateur (migr 088). */
  pinned_at?: string | null
  /** Messages locaux pas encore confirmés par le serveur. */
  local?: { status: 'sending' | 'failed'; uri?: string; retry?: () => void }
}
type Row = { type: 'msg'; msg: Msg; first: boolean; last: boolean } | { type: 'day'; key: string; label: string }

const BASE_COLS = 'id, sender_id, content, created_at, is_priority, kind, media_path, duration_ms, removed_reason, reply_to_id'
// Colonnes des migrations 087 (réactions) et 088 (épingles) : si la base n'est pas
// encore à jour, on relit sans la colonne absente plutôt que de laisser le chat vide.
const missingCols = new Set<string>()
const hasCol = (c: string) => !missingCols.has(c)
function cols() { return [BASE_COLS, ...['reactions', 'pinned_at'].filter(hasCol)].join(', ') }
async function fetchMessages(groupId: string, limit: number, pinnedOnly = false) {
  for (let attempt = 0; attempt < 3; attempt++) {
    let q = supabase.from('group_messages').select(cols()).eq('group_id', groupId)
    if (pinnedOnly) q = q.not('pinned_at', 'is', null)
    const res = await q.order('created_at', { ascending: false }).limit(limit)
    if (!isMissingColumn(res.error)) return (res.data ?? []) as unknown as Msg[]
    const col = /(reactions|pinned_at)/.exec(res.error?.message ?? '')?.[1]
    if (!col) return []
    // Déjà marquée par une lecture lancée en parallèle : on relit simplement sans elle.
    missingCols.add(col)
    if (pinnedOnly && col === 'pinned_at') return []
  }
  return []
}
const withReactionsCol = () => hasCol('reactions')
const BG = colors.surface
const MINE = colors.primary

async function getToken() {
  const { data: { session } } = await supabase.auth.getSession()
  return session?.access_token
}

export default function GroupChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const [group, setGroup] = useState<GroupInfo | null>(null)
  const [isMember, setIsMember] = useState(false)
  const [members, setMembers] = useState<string[]>([])
  const [messages, setMessages] = useState<Msg[]>([])
  const [names, setNames] = useState<Record<string, string>>({})
  const [avatars, setAvatars] = useState<Record<string, string>>({})
  const [attachOpen, setAttachOpen] = useState(false)
  const [groupPhoto, setGroupPhoto] = useState<string | undefined>()
  const [photoBusy, setPhotoBusy] = useState(false)
  const [descDraft, setDescDraft] = useState<string | null>(null)
  const [wall, setWall] = useState<Wallpaper | null>(null)
  const [wallOpen, setWallOpen] = useState(false)
  const [pinIndex, setPinIndex] = useState(0)
  const [flashId, setFlashId] = useState<string | null>(null)
  const [media, setMedia] = useState<Record<string, string>>({})
  const [meId, setMeId] = useState<string | null>(null)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [priority, setPriority] = useState(false)
  const [infoOpen, setInfoOpen] = useState(false)
  const [viewer, setViewer] = useState<string | null>(null)
  const [recording, setRecording] = useState(false)
  const [replyTo, setReplyTo] = useState<Msg | null>(null)
  const [menuFor, setMenuFor] = useState<Msg | null>(null)
  const [typing, setTyping] = useState<Record<string, number>>({})
  const [awayFromBottom, setAwayFromBottom] = useState(false)
  const [newWhileAway, setNewWhileAway] = useState(0)
  const { me, can } = useBilling()
  const canWrite = !me || can('study_groups')
  const isOwner = !!group && group.created_by === meId
  const signing = useRef(new Set<string>())
  const listRef = useRef<FlatList<Row>>(null)
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null)
  const lastTypingSent = useRef(0)
  const awayRef = useRef(false)

  const markRead = useCallback(() => { supabase.rpc('mark_group_read', { p_group: id }).then(() => null, () => null) }, [id])

  // ── Chargement ─────────────────────────────────────────────────────────────
  const loadMembers = useCallback(async () => {
    const { data: rows } = await supabase.from('group_members').select('user_id').eq('group_id', id)
    const ids = (rows ?? []).map((m: any) => m.user_id as string)
    setMembers(ids)
    if (!ids.length) return
    // Photo de profil des membres (migr 087) ; sans la colonne, les noms seuls.
    let res = await supabase.from('public_profiles').select('id, full_name, avatar_path').in('id', ids)
    if (isMissingColumn(res.error)) res = await supabase.from('public_profiles').select('id, full_name').in('id', ids) as typeof res
    const profs = (res.data ?? []) as { id: string; full_name: string | null; avatar_path?: string | null }[]
    const map: Record<string, string> = {}
    for (const p of profs) map[p.id] = p.full_name ?? 'Membre'
    setNames(map)
    const urls = await signProfilePhotos(profs.map((p) => p.avatar_path)).catch(() => ({} as Record<string, string>))
    const pics: Record<string, string> = {}
    for (const p of profs) if (p.avatar_path && urls[p.avatar_path]) pics[p.id] = urls[p.avatar_path]!
    setAvatars(pics)
  }, [id])

  const addMessages = useCallback((incoming: Msg[]) => {
    if (!incoming.length) return
    setMessages((prev) => {
      const byId = new Map(prev.map((m) => [m.id, m]))
      let fresh = 0
      for (const m of incoming) {
        if (!byId.has(m.id)) fresh++
        byId.set(m.id, { ...byId.get(m.id), ...m, local: undefined })
      }
      if (fresh && awayRef.current) setNewWhileAway((n) => n + fresh)
      return [...byId.values()].sort((a, b) => a.created_at.localeCompare(b.created_at))
    })
  }, [])

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    setMeId(user?.id ?? null)
    const [{ data: g }, { data: mem }] = await Promise.all([
      supabase.from('study_groups').select('name, type, invite_code, created_by, description, photo_path').eq('id', id).maybeSingle()
        .then((r) => (isMissingColumn(r.error) ? supabase.from('study_groups').select('name, type, invite_code, created_by').eq('id', id).maybeSingle() : r)),
      user
        ? supabase.from('group_members').select('user_id').eq('group_id', id).eq('user_id', user.id).maybeSingle()
        : Promise.resolve({ data: null }),
    ])
    setGroup((g as GroupInfo | null) ?? null)
    setIsMember(!!mem)
    const photoPath = (g as GroupInfo | null)?.photo_path
    if (photoPath) signGroupMedia([photoPath]).then((u) => setGroupPhoto(u[photoPath])).catch(() => null)
    if (mem) {
      const [msgs, pins] = await Promise.all([fetchMessages(id, 150), fetchMessages(id, 3, true)])
      const known = new Set(msgs.map((m) => m.id))
      // Les messages épinglés plus anciens que les 150 derniers sont chargés aussi.
      setMessages([...msgs, ...pins.filter((p) => !known.has(p.id))].sort((a, b) => a.created_at.localeCompare(b.created_at)))
      await loadMembers()
      markRead()
    }
    setLoading(false)
  }, [id, loadMembers, markRead])
  useEffect(() => { load() }, [load])
  useEffect(() => { getWallpaper(id).then(setWall).catch(() => null) }, [id])
  useEffect(() => () => { markRead() }, [markRead])

  // ── Temps réel : messages, retraits, « … écrit » ──────────────────────────
  useEffect(() => {
    if (!isMember) return
    let cancelled = false
    getToken().then((token) => {
      if (cancelled) return
      if (token) supabase.realtime.setAuth(token)
      channelRef.current = supabase.channel(`group:${id}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'group_messages', filter: `group_id=eq.${id}` },
          (payload) => {
            const m = payload.new as Msg
            if (!m?.id) return
            addMessages([m])
            setTyping((t) => { const n = { ...t }; delete n[m.sender_id]; return n })
            markRead()
          })
        .on('broadcast', { event: 'typing' }, ({ payload }) => {
          const uid = (payload as { user_id?: string })?.user_id
          if (uid) setTyping((t) => ({ ...t, [uid]: Date.now() }))
        })
        .subscribe()
    })
    return () => { cancelled = true; if (channelRef.current) supabase.removeChannel(channelRef.current); channelRef.current = null }
  }, [id, isMember, addMessages, markRead])

  // Les « … écrit » s'effacent après 4 s sans signal.
  useEffect(() => {
    if (!Object.keys(typing).length) return
    const t = setTimeout(() => setTyping((cur) => {
      const now = Date.now(); const n: Record<string, number> = {}
      for (const [k, v] of Object.entries(cur)) if (now - v < 4000) n[k] = v
      return n
    }), 1000)
    return () => clearTimeout(t)
  }, [typing])

  function onType(text: string) {
    setInput(text)
    const now = Date.now()
    if (meId && text.trim() && now - lastTypingSent.current > 2500 && channelRef.current) {
      lastTypingSent.current = now
      channelRef.current.send({ type: 'broadcast', event: 'typing', payload: { user_id: meId } }).catch(() => null)
    }
  }

  // Relève de secours toutes les 5 s (réseau mobile, veille).
  useEffect(() => {
    if (!isMember) return
    const t = setInterval(async () => {
      addMessages(await fetchMessages(id, 30))
    }, 5000)
    return () => clearInterval(t)
  }, [id, isMember, addMessages])

  const unknownSender = messages.some((m) => m.sender_id !== meId && !names[m.sender_id])
  useEffect(() => { if (unknownSender) loadMembers() }, [unknownSender, loadMembers])

  useEffect(() => {
    const todo = messages.map((m) => m.media_path).filter((p): p is string => !!p && !media[p] && !signing.current.has(p))
    if (!todo.length) return
    todo.forEach((p) => signing.current.add(p))
    signGroupMedia(todo).then((urls) => setMedia((prev) => ({ ...prev, ...urls })))
  }, [messages, media])

  const byId = useMemo(() => new Map(messages.map((m) => [m.id, m])), [messages])
  const pinned = useMemo(
    () => messages.filter((m) => m.pinned_at && !m.removed_reason).sort((a, b) => (b.pinned_at ?? '').localeCompare(a.pinned_at ?? '')),
    [messages],
  )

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

  const pushLocal = useCallback((m: Msg) => {
    setMessages((prev) => [...prev, m])
    listRef.current?.scrollToOffset({ offset: 0, animated: true })
  }, [])

  const sendText = useCallback(() => {
    const content = input.trim()
    if (!content || !meId) return
    const tempId = `tmp-${Date.now()}`
    const payload = { kind: 'text', content, priority, reply_to_id: replyTo?.id }
    const retry = () => {
      setMessages((prev) => prev.map((m) => m.id === tempId ? { ...m, local: { ...m.local!, status: 'sending' } } : m))
      post(tempId, payload)
    }
    pushLocal({
      id: tempId, sender_id: meId, content, created_at: new Date().toISOString(), kind: 'text',
      is_priority: priority, reply_to_id: replyTo?.id ?? null, local: { status: 'sending', retry },
    })
    setInput(''); setPriority(false); setReplyTo(null)
    post(tempId, payload)
  }, [input, meId, priority, replyTo, post, pushLocal])

  const sendMedia = useCallback((kind: 'image' | 'audio', uri: string, ext: string, mime: string, extra: { content?: string; duration_ms?: number }) => {
    if (!meId) return
    const tempId = `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const reply = replyTo?.id
    const run = async () => {
      setMessages((prev) => prev.map((m) => m.id === tempId ? { ...m, local: { status: 'sending', uri, retry: run } } : m))
      try {
        const path = await uploadGroupMedia(id, uri, ext, mime)
        setMedia((prev) => ({ ...prev, [path]: uri }))
        await post(tempId, { kind, content: extra.content ?? '', media_path: path, duration_ms: extra.duration_ms, reply_to_id: reply })
      } catch {
        setMessages((prev) => prev.map((m) => m.id === tempId ? { ...m, local: { status: 'failed', uri, retry: run } } : m))
      }
    }
    pushLocal({
      id: tempId, sender_id: meId, content: extra.content ?? '', created_at: new Date().toISOString(), kind,
      duration_ms: extra.duration_ms ?? null, reply_to_id: reply ?? null, local: { status: 'sending', uri, retry: run },
    })
    setReplyTo(null)
    run()
  }, [id, meId, replyTo, post, pushLocal])

  const sendPhoto = useCallback(async (source: 'camera' | 'library') => {
    let assets
    try { assets = await pickGroupPhotos(source) } catch (e) { return Alert.alert('Photo', (e as Error).message) }
    if (!assets.length) return
    // Le texte saisi devient la légende de la première photo.
    const caption = input.trim()
    setInput('')
    assets.forEach((asset, i) => {
      const png = asset.mimeType?.includes('png') || asset.uri.toLowerCase().endsWith('.png')
      sendMedia('image', asset.uri, png ? 'png' : 'jpg', png ? 'image/png' : 'image/jpeg', { content: i === 0 ? caption : '' })
    })
  }, [input, sendMedia])

  const sendAudio = useCallback((uri: string, durationMs: number) => {
    setRecording(false)
    sendMedia('audio', uri, 'm4a', 'audio/mp4', { duration_ms: Math.round(durationMs) })
  }, [sendMedia])

  // ── Réactions (appui long → barre d'emojis ; pastille touchée → même emoji) ──
  const react = useCallback(async (m: Msg, emoji: string) => {
    if (!meId || m.local || m.removed_reason || !withReactionsCol()) return
    const before = m.reactions ?? {}
    const next = { ...before }
    if (next[meId] === emoji) delete next[meId]; else next[meId] = emoji
    setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, reactions: next } : x)))
    const { data, error } = await supabase.rpc('react_to_group_message', { p_message: m.id, p_emoji: emoji })
    setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, reactions: error ? before : (data as Record<string, string>) ?? next } : x)))
    if (error) Alert.alert('Réaction', 'Ta réaction n’a pas pu être envoyée. Réessaie.')
  }, [meId])

  function attach() { setAttachOpen(true) }

  // ── Épingles (créateur), photo et description du groupe, fond d'écran ──
  async function togglePin(m: Msg) {
    const pin = !m.pinned_at
    const before = m.pinned_at ?? null
    setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, pinned_at: pin ? new Date().toISOString() : null } : x)))
    const { error } = await supabase.rpc('pin_group_message', { p_message: m.id, p_pin: pin })
    if (error) {
      setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, pinned_at: before } : x)))
      Alert.alert('Épingler', 'L’action n’a pas pu aboutir. Réessaie.')
    } else if (pin) {
      // Au-delà de 3 épingles, la plus ancienne saute (comme côté serveur).
      setMessages((prev) => {
        const keep = new Set(prev.filter((x) => x.pinned_at).sort((a, b) => (b.pinned_at ?? '').localeCompare(a.pinned_at ?? '')).slice(0, 3).map((x) => x.id))
        return prev.map((x) => (x.pinned_at && !keep.has(x.id) ? { ...x, pinned_at: null } : x))
      })
      setPinIndex(0)
    }
  }

  function jumpTo(messageId: string) {
    const index = rows.findIndex((r) => r.type === 'msg' && r.msg.id === messageId)
    if (index < 0) return
    listRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.5 })
    setFlashId(messageId)
    setTimeout(() => setFlashId((cur) => (cur === messageId ? null : cur)), 1600)
  }

  async function pickGroupPhoto() {
    setPhotoBusy(true)
    try {
      const r = await changeGroupPhoto(id)
      if (r) { setGroupPhoto(r.uri); setGroup((g) => (g ? { ...g, photo_path: r.path } : g)) }
    } catch (e) { Alert.alert('Photo du groupe', (e as Error).message) }
    finally { setPhotoBusy(false) }
  }
  function groupPhotoMenu() {
    if (!isOwner) return
    if (!group?.photo_path) return pickGroupPhoto()
    Alert.alert('Photo du groupe', undefined, [
      { text: 'Changer la photo', onPress: pickGroupPhoto },
      { text: 'Retirer la photo', style: 'destructive', onPress: async () => {
        const msg = await updateGroup(id, { photo_path: null })
        if (msg) return Alert.alert('Photo du groupe', msg)
        setGroupPhoto(undefined); setGroup((g) => (g ? { ...g, photo_path: null } : g))
      } },
      { text: 'Annuler', style: 'cancel' },
    ])
  }
  async function saveDescription() {
    if (descDraft === null) return
    const text = descDraft.trim()
    const msg = await updateGroup(id, { description: text || null })
    if (msg) return Alert.alert('Description', msg)
    setGroup((g) => (g ? { ...g, description: text || null } : g))
    setDescDraft(null)
  }
  async function chooseWallpaper(choice: WallpaperId) {
    try {
      const w = choice === 'photo' ? await setWallpaperPhoto(id) : await setWallpaper(id, choice)
      if (w) setWall(w)
    } catch (e) { Alert.alert('Fond d’écran', (e as Error).message) }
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
  async function report(m: Msg) {
    if (!meId) return
    await supabase.from('moderation_flags').insert({ message_id: m.id, flagged_user_id: m.sender_id, reporter_id: meId, reason: 'Signalé par un membre' })
    Alert.alert('Merci', 'Un modérateur Cognix va examiner ce message.')
  }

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

  // ── Lignes (liste inversée : la plus récente en bas) ──────────────────────
  const rows = useMemo<Row[]>(() => {
    const out: Row[] = []
    let lastDay = ''
    messages.forEach((m, i) => {
      const day = new Date(m.created_at).toDateString()
      if (day !== lastDay) { out.push({ type: 'day', key: `day-${day}`, label: dayLabel(m.created_at) }); lastDay = day }
      const prev = messages[i - 1]; const next = messages[i + 1]
      const close = (a?: Msg, b?: Msg) => !!a && !!b && a.sender_id === b.sender_id
        && new Date(a.created_at).toDateString() === new Date(b.created_at).toDateString()
        && Math.abs(new Date(b.created_at).getTime() - new Date(a.created_at).getTime()) < 5 * 60000
      out.push({ type: 'msg', msg: m, first: !close(prev, m), last: !close(m, next) })
    })
    return out.reverse()
  }, [messages])

  function onScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const away = e.nativeEvent.contentOffset.y > 250
    awayRef.current = away
    if (away !== awayFromBottom) setAwayFromBottom(away)
    if (!away && newWhileAway) setNewWhileAway(0)
  }

  if (loading) return <CognixLoader />

  const typingNames = Object.keys(typing).filter((u) => u !== meId).map((u) => (names[u] ?? 'Quelqu’un').split(' ')[0])
  const subtitle = typingNames.length
    ? `${typingNames.slice(0, 2).join(', ')}${typingNames.length > 2 ? '…' : ''} ${typingNames.length > 1 ? 'écrivent' : 'écrit'}…`
    : `${members.length} membre${members.length > 1 ? 's' : ''}`

  const header = (
    <View style={styles.header}>
      <TouchableOpacity onPress={() => (router.canGoBack() ? router.back() : router.replace('/groupes'))} hitSlop={12} accessibilityLabel="Retour">
        <Ionicons name="chevron-back" size={28} color="#fff" />
      </TouchableOpacity>
      <TouchableOpacity style={styles.headerMain} onPress={() => isMember && setInfoOpen(true)} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel="Infos du groupe">
        <Avatar uri={groupPhoto} label={initials(group?.name)} size={40} background="rgba(255,255,255,0.22)" style={styles.headerAvatar} textStyle={styles.headerAvatarText} />
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>{group?.name ?? 'Groupe'}</Text>
          {isMember && <Text style={[styles.headerSub, typingNames.length > 0 && styles.headerTyping]} numberOfLines={1}>{subtitle}</Text>}
        </View>
      </TouchableOpacity>
      {isMember && isOwner && group && (
        <TouchableOpacity onPress={() => shareGroupInvite(group.name, group.invite_code)} hitSlop={10} style={styles.headerBtn} accessibilityLabel="Inviter">
          <Ionicons name="person-add-outline" size={21} color="#fff" />
        </TouchableOpacity>
      )}
      {isMember && (
        <TouchableOpacity onPress={() => setInfoOpen(true)} hitSlop={10} style={styles.headerBtn} accessibilityLabel="Infos du groupe">
          <Ionicons name="ellipsis-vertical" size={20} color="#fff" />
        </TouchableOpacity>
      )}
    </View>
  )

  if (!isMember) {
    return (
      <View style={styles.container}>
        {header}
        <View style={styles.gate}>
          <View style={styles.gateIcon}><Ionicons name={group && group.type !== 'prive' ? 'people' : 'lock-closed'} size={34} color={colors.primary} /></View>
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
  const replyName = (m: Msg) => (m.sender_id === meId ? 'Toi' : names[m.sender_id] ?? 'Membre')

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      {header}

      {pinned.length > 0 && (() => {
        const p = pinned[pinIndex % pinned.length]!
        return (
          <TouchableOpacity
            style={styles.pinBar} activeOpacity={0.85}
            onPress={() => { jumpTo(p.id); setPinIndex((i) => i + 1) }}
            accessibilityLabel={`Message épinglé : ${messagePreview(p)}`}
          >
            <View style={styles.pinTicks}>
              {pinned.map((x, i) => <View key={x.id} style={[styles.pinTick, i === pinIndex % pinned.length && styles.pinTickOn]} />)}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.pinTitle}>Message épinglé{pinned.length > 1 ? ` ${(pinIndex % pinned.length) + 1}/${pinned.length}` : ''}</Text>
              <Text style={styles.pinText} numberOfLines={1}>{messagePreview(p)}</Text>
            </View>
            <Ionicons name="pin" size={18} color={colors.primary} />
          </TouchableOpacity>
        )
      })()}

      <View style={{ flex: 1 }}>
        {wall?.id === 'photo'
          ? <ChatWallpaper image={wall.uri} />
          : <ChatWallpaper
              background={WALLPAPERS[(wall?.id ?? 'cognix') as Exclude<WallpaperId, 'photo'>].background}
              color={WALLPAPERS[(wall?.id ?? 'cognix') as Exclude<WallpaperId, 'photo'>].doodle ?? undefined}
              doodle={WALLPAPERS[(wall?.id ?? 'cognix') as Exclude<WallpaperId, 'photo'>].doodle !== null}
            />}
        <FlatList
          ref={listRef}
          data={rows}
          inverted
          onScroll={onScroll}
          scrollEventThrottle={64}
          keyExtractor={(r) => (r.type === 'day' ? r.key : r.msg.id)}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          onScrollToIndexFailed={(info) => {
            listRef.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: true })
            setTimeout(() => listRef.current?.scrollToIndex({ index: info.index, animated: true, viewPosition: 0.5 }), 300)
          }}
          ListFooterComponent={messages.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyEmoji}>👋</Text>
              <Text style={styles.emptyTitle}>Bienvenue dans {group?.name}</Text>
              <Text style={styles.emptyText}>{isOwner ? 'Invite tes camarades avec le bouton en haut, puis lance la discussion.' : 'Dis bonjour et lance la discussion !'}</Text>
            </View>
          ) : (
            <View style={styles.e2e}><Ionicons name="shield-checkmark" size={12} color="#8A6D00" /><Text style={styles.e2eText}>Groupe modéré par Cognix · reste poli et bienveillant</Text></View>
          )}
          renderItem={({ item }) => {
            if (item.type === 'day') return <View style={styles.dayWrap}><Text style={styles.day}>{item.label}</Text></View>
            const m = item.msg
            const mine = m.sender_id === meId
            const removed = !!m.removed_reason
            const isImage = m.kind === 'image' && !removed
            const img = isImage ? (m.local?.uri ?? (m.media_path ? media[m.media_path] : undefined)) : undefined
            const parent = m.reply_to_id ? byId.get(m.reply_to_id) : undefined
            const fg = mine ? '#fff' : colors.text
            const sub = mine ? 'rgba(255,255,255,0.75)' : colors.textMuted
            const status = mine && !removed && (
              m.local?.status === 'sending' ? <Ionicons name="time-outline" size={12} color={sub} />
              : m.local?.status === 'failed' ? <Ionicons name="alert-circle" size={14} color={mine ? '#FFD1D1' : '#DC2626'} />
              : <Ionicons name="checkmark-done" size={15} color={sub} />
            )
            const meta = (
              <View style={[styles.meta, isImage && !m.content && styles.metaOnImage]}>
                {m.local?.status === 'failed'
                  ? <Text style={[styles.time, { color: mine ? '#FFD1D1' : '#DC2626', fontWeight: '800' }]}>Échec · touche pour réessayer</Text>
                  : <Text style={[styles.time, { color: isImage && !m.content ? '#fff' : sub }]}>{hhmm(m.created_at)}</Text>}
                {status}
              </View>
            )
            const chips = removed ? [] : reactionSummary(m.reactions, meId)
            return (
              <View style={[styles.row, mine && styles.rowMine, item.last && { marginBottom: 6 }, chips.length > 0 && { marginBottom: 14 }]}>
                {!mine && (
                  item.last
                    ? <Avatar uri={avatars[m.sender_id]} label={initials(names[m.sender_id])} size={30} background={colorFor(m.sender_id)} style={styles.avatar} textStyle={styles.avatarText} />
                    : <View style={styles.avatarSpace} />
                )}
                <View style={[styles.bubbleCol, mine && { alignItems: 'flex-end' }]}>
                <Pressable
                  onLongPress={() => !m.local && setMenuFor(m)}
                  onPress={() => { if (m.local?.status === 'failed') m.local.retry?.() }}
                  delayLongPress={300}
                  style={({ pressed }) => [
                    styles.bubble, { maxWidth: '100%' }, mine ? styles.bubbleMine : styles.bubbleOther,
                    item.last && (mine ? styles.tailMine : styles.tailOther),
                    m.is_priority && !removed && styles.bubblePriority,
                    flashId === m.id && styles.bubbleFlash,
                    isImage && styles.bubbleImage,
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  {!mine && item.first && !isImage && (
                    <Text style={[styles.sender, { color: colorFor(m.sender_id) }]} numberOfLines={1}>
                      {names[m.sender_id] ?? 'Membre'}{group?.created_by === m.sender_id ? '  ·  créateur' : ''}
                    </Text>
                  )}
                  {m.is_priority && !removed && <Text style={[styles.priorityTag, mine && { color: '#FFE38A' }]}>★ Question prioritaire</Text>}
                  {parent && !removed && (
                    <View style={[styles.quote, mine ? styles.quoteMine : styles.quoteOther, { borderLeftColor: mine ? '#fff' : colorFor(parent.sender_id) }]}>
                      <Text style={[styles.quoteName, { color: mine ? '#fff' : colorFor(parent.sender_id) }]} numberOfLines={1}>{replyName(parent)}</Text>
                      <Text style={[styles.quoteText, { color: mine ? 'rgba(255,255,255,0.85)' : colors.textMuted }]} numberOfLines={2}>{messagePreview(parent)}</Text>
                    </View>
                  )}
                  {removed ? (
                    <View style={styles.removedRow}>
                      <Ionicons name="ban" size={14} color={sub} />
                      <Text style={[styles.removed, { color: sub }]}>
                        {m.removed_reason === 'moderation' || m.removed_reason === 'admin'
                          ? 'Message retiré par la modération'
                          : m.removed_reason === 'owner' ? 'Supprimé par le créateur du groupe' : 'Ce message a été supprimé'}
                      </Text>
                    </View>
                  ) : (
                    <>
                      {isImage && (
                        <TouchableOpacity activeOpacity={0.9} onPress={() => img && setViewer(img)} onLongPress={() => !m.local && setMenuFor(m)}>
                          {img ? <Image source={{ uri: img }} style={styles.photo} /> : <View style={[styles.photo, styles.photoLoading]}><ActivityIndicator color={colors.primary} /></View>}
                          {m.local?.status === 'sending' && <View style={styles.photoSending}><ActivityIndicator color="#fff" /></View>}
                          {!m.content && <View style={styles.photoMetaWrap}>{meta}</View>}
                        </TouchableOpacity>
                      )}
                      {m.kind === 'audio' && (
                        <VoicePlayer uri={m.local?.uri ?? (m.media_path ? media[m.media_path] : undefined)} durationMs={m.duration_ms} tint={mine ? '#fff' : colorFor(m.sender_id)} seed={m.id} />
                      )}
                      {!!m.content && <Text style={[styles.msgText, { color: fg }, isImage && styles.caption]}>{m.content}</Text>}
                    </>
                  )}
                  {!(isImage && !m.content) && meta}
                </Pressable>
                {chips.length > 0 && (
                  <View style={[styles.chips, mine ? { right: 8 } : { left: 8 }]}>
                    {chips.map((c) => (
                      <TouchableOpacity
                        key={c.emoji} onPress={() => react(m, c.emoji)} style={[styles.chip, c.mine && styles.chipMine]}
                        accessibilityLabel={`${c.emoji} ${c.count}${c.mine ? ', ta réaction' : ''}`}
                      >
                        <Text style={styles.chipEmoji}>{c.emoji}</Text>
                        {c.count > 1 && <Text style={styles.chipCount}>{c.count}</Text>}
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
                </View>
              </View>
            )
          }}
        />

        {awayFromBottom && (
          <TouchableOpacity style={styles.toBottom} onPress={() => { listRef.current?.scrollToOffset({ offset: 0, animated: true }); setNewWhileAway(0) }} accessibilityLabel="Aller aux derniers messages">
            <Ionicons name="chevron-down" size={22} color={colors.primary} />
            {newWhileAway > 0 && <View style={styles.toBottomBadge}><Text style={styles.toBottomBadgeText}>{newWhileAway}</Text></View>}
          </TouchableOpacity>
        )}
      </View>

      {!canWrite ? (
        <TouchableOpacity style={styles.readOnly} onPress={() => router.push('/abonnement?plan=starter' as any)} accessibilityRole="button">
          <Text style={styles.readOnlyText}>Lecture seule avec la formule Gratuit. Participe aux discussions dès Starter →</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.composer}>
          {replyTo && (
            <View style={styles.replyBar}>
              <View style={[styles.replyAccent, { backgroundColor: replyTo.sender_id === meId ? colors.primary : colorFor(replyTo.sender_id) }]} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.quoteName, { color: replyTo.sender_id === meId ? colors.primary : colorFor(replyTo.sender_id) }]} numberOfLines={1}>Réponse à {replyName(replyTo)}</Text>
                <Text style={styles.replyText} numberOfLines={1}>{messagePreview(replyTo)}</Text>
              </View>
              <TouchableOpacity onPress={() => setReplyTo(null)} hitSlop={10} accessibilityLabel="Annuler la réponse"><Ionicons name="close" size={20} color={colors.textMuted} /></TouchableOpacity>
            </View>
          )}
          {priority && <Text style={styles.priorityOn}>★ Question prioritaire : vue en premier par les enseignants et tuteurs</Text>}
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
                  hitSlop={8} style={styles.pillIcon} accessibilityRole="switch" accessibilityState={{ checked: priority }} accessibilityLabel="Question prioritaire"
                >
                  <Ionicons name={priority ? 'star' : 'star-outline'} size={22} color={priority ? '#E0A100' : '#8A97AB'} />
                </TouchableOpacity>
                <TextInput
                  style={styles.input} placeholder="Message" placeholderTextColor="#8A97AB"
                  value={input} onChangeText={onType} multiline maxLength={2000} accessibilityLabel="Message"
                />
                <TouchableOpacity onPress={attach} hitSlop={8} style={styles.pillIcon} accessibilityLabel="Joindre une photo">
                  <Ionicons name="attach" size={25} color="#8A97AB" style={{ transform: [{ rotate: '45deg' }] }} />
                </TouchableOpacity>
                {!hasText && (
                  <TouchableOpacity onPress={() => sendPhoto('camera')} hitSlop={8} style={styles.pillIcon} accessibilityLabel="Prendre une photo">
                    <Ionicons name="camera" size={23} color="#8A97AB" />
                  </TouchableOpacity>
                )}
              </View>
              {/* Micro quand le champ est vide (1.0.21), avion en papier sinon. */}
              <TouchableOpacity
                style={[styles.sendBtn, !hasText && !VOICE_ENABLED && styles.sendBtnIdle]}
                onPress={hasText ? sendText : VOICE_ENABLED ? () => setRecording(true) : undefined}
                disabled={!hasText && !VOICE_ENABLED}
                accessibilityRole="button" accessibilityLabel={hasText || !VOICE_ENABLED ? 'Envoyer' : 'Enregistrer un message vocal'}
              >
                {hasText || !VOICE_ENABLED
                  ? <Ionicons name="send" size={20} color="#fff" style={{ marginLeft: 3 }} />
                  : <Ionicons name="mic" size={24} color="#fff" />}
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {/* Menu d'un message (appui long) */}
      <Modal visible={!!menuFor} transparent animationType="fade" onRequestClose={() => setMenuFor(null)}>
        <Pressable style={styles.menuBackdrop} onPress={() => setMenuFor(null)}>
          {menuFor && (
            <View style={styles.menu}>
              {!menuFor.removed_reason && withReactionsCol() && (
                <View style={styles.reactBar}>
                  {REACTIONS.map((e) => {
                    const on = !!meId && menuFor.reactions?.[meId] === e
                    return (
                      <TouchableOpacity key={e} onPress={() => { const m = menuFor; setMenuFor(null); react(m, e) }} style={[styles.reactBtn, on && styles.reactBtnOn]} accessibilityLabel={`Réagir ${e}`}>
                        <Text style={styles.reactEmoji}>{e}</Text>
                      </TouchableOpacity>
                    )
                  })}
                </View>
              )}
              <Text style={styles.menuPreview} numberOfLines={2}>{messagePreview(menuFor)}</Text>
              {!menuFor.removed_reason && canWrite && (
                <MenuItem icon="arrow-undo" label="Répondre" onPress={() => { setReplyTo(menuFor); setMenuFor(null) }} />
              )}
              {!menuFor.removed_reason && isOwner && hasCol('pinned_at') && (
                <MenuItem icon={menuFor.pinned_at ? 'pin-outline' : 'pin'} label={menuFor.pinned_at ? 'Désépingler' : 'Épingler'} onPress={() => { const m = menuFor; setMenuFor(null); togglePin(m) }} />
              )}
              {!menuFor.removed_reason && (menuFor.sender_id === meId || isOwner) && (
                <MenuItem icon="trash-outline" label="Supprimer pour tous" danger onPress={() => {
                  const m = menuFor; setMenuFor(null)
                  Alert.alert('Supprimer ce message ?', 'Il disparaîtra pour tous les membres.', [
                    { text: 'Annuler', style: 'cancel' }, { text: 'Supprimer', style: 'destructive', onPress: () => removeForAll(m) },
                  ])
                }} />
              )}
              {!menuFor.removed_reason && menuFor.sender_id !== meId && (
                <MenuItem icon="flag-outline" label="Signaler" onPress={() => { const m = menuFor; setMenuFor(null); report(m) }} />
              )}
            </View>
          )}
        </Pressable>
      </Modal>

      {/* Pièces jointes, façon messagerie */}
      <ActionSheet
        visible={attachOpen} onClose={() => setAttachOpen(false)} layout="grid" title="Envoyer"
        options={[
          { key: 'library', label: 'Galerie', icon: 'images', color: '#7C3AED', onPress: () => sendPhoto('library') },
          { key: 'camera', label: 'Appareil photo', icon: 'camera', color: '#E11D48', onPress: () => sendPhoto('camera') },
          ...(VOICE_ENABLED ? [{ key: 'voice', label: 'Message vocal', icon: 'mic' as const, color: '#EA580C', onPress: () => setRecording(true) }] : []),
          ...(isOwner && group ? [{ key: 'invite', label: 'Inviter', icon: 'person-add' as const, color: '#0F8F4F', onPress: () => shareGroupInvite(group.name, group.invite_code) }] : []),
        ]}
      />

      {/* Description du groupe (créateur) */}
      <Modal visible={descDraft !== null} transparent animationType="fade" onRequestClose={() => setDescDraft(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.menuBackdrop}>
          <View style={styles.descEditor}>
            <Text style={styles.descEditorTitle}>Description du groupe</Text>
            <TextInput
              style={styles.descInput} value={descDraft ?? ''} onChangeText={setDescDraft} multiline maxLength={500} autoFocus
              placeholder="Ex. : on révise la Physique du BAC C ensemble, exercices le mardi soir." placeholderTextColor={colors.textMuted}
            />
            <Text style={styles.descCount}>{(descDraft ?? '').length}/500</Text>
            <View style={styles.descActions}>
              <TouchableOpacity onPress={() => setDescDraft(null)} style={styles.descCancel}><Text style={styles.descCancelText}>Annuler</Text></TouchableOpacity>
              <TouchableOpacity onPress={saveDescription} style={styles.descSave}><Text style={styles.descSaveText}>Enregistrer</Text></TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Fond d'écran du groupe */}
      <ActionSheet
        visible={wallOpen} onClose={() => setWallOpen(false)} layout="grid" title="Fond d’écran"
        message="Seulement sur ton téléphone, pour ce groupe."
        options={[
          ...(Object.keys(WALLPAPERS) as Exclude<WallpaperId, 'photo'>[]).map((k) => ({
            key: k, label: WALLPAPERS[k].label + (wall?.id === k ? ' ✓' : ''), icon: (k === 'uni' ? 'square' : 'color-palette') as 'square' | 'color-palette',
            color: WALLPAPERS[k].doodle ?? '#8A97AB', onPress: () => chooseWallpaper(k),
          })),
          { key: 'photo', label: 'Ma photo' + (wall?.id === 'photo' ? ' ✓' : ''), icon: 'image' as const, color: '#0E7490', onPress: () => chooseWallpaper('photo') },
        ]}
      />

      {/* Photo en plein écran */}
      <Modal visible={!!viewer} transparent animationType="fade" onRequestClose={() => setViewer(null)}>
        <Pressable style={styles.viewer} onPress={() => setViewer(null)}>
          {viewer && <Image source={{ uri: viewer }} style={styles.viewerImg} resizeMode="contain" />}
          <View style={styles.viewerClose}><Ionicons name="close" size={30} color="#fff" /></View>
        </Pressable>
      </Modal>

      {/* Infos du groupe */}
      <Modal visible={infoOpen} animationType="slide" transparent onRequestClose={() => setInfoOpen(false)}>
        <Pressable style={styles.sheetBackdrop} onPress={() => setInfoOpen(false)} />
        <View style={styles.sheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHead}>
            <TouchableOpacity onPress={groupPhotoMenu} disabled={!isOwner || photoBusy} activeOpacity={0.85} accessibilityLabel={isOwner ? 'Changer la photo du groupe' : 'Photo du groupe'}>
              <Avatar uri={groupPhoto} label={initials(group?.name)} size={84} background={colors.primary} textStyle={styles.sheetAvatarText} loading={photoBusy} />
              {isOwner && <View style={styles.sheetCam}><Ionicons name="camera" size={15} color={colors.primary} /></View>}
            </TouchableOpacity>
            <Text style={styles.sheetTitle}>{group?.name}</Text>
            <Text style={styles.sheetSub}>{group?.type === 'prive' ? 'Groupe entre amis' : 'Ouvert à la classe'} · {members.length} membre{members.length > 1 ? 's' : ''}</Text>
          </View>
          <ScrollView style={{ maxHeight: 460 }} contentContainerStyle={{ paddingBottom: 12 }}>
            {/* Description */}
            {(!!group?.description || isOwner) && (
              <TouchableOpacity style={styles.descCard} disabled={!isOwner} onPress={() => { setInfoOpen(false); setTimeout(() => setDescDraft(group?.description ?? ''), 350) }} activeOpacity={0.8}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.descLabel}>Description</Text>
                  <Text style={[styles.descText, !group?.description && { color: colors.textMuted, fontStyle: 'italic' }]}>
                    {group?.description || 'Ajoute une description : le but du groupe, les règles, les horaires…'}
                  </Text>
                </View>
                {isOwner && <Ionicons name="create-outline" size={20} color={colors.primary} />}
              </TouchableOpacity>
            )}

            {/* Fond d'écran (réglage de ce téléphone) */}
            <TouchableOpacity style={styles.infoRow} onPress={() => { setInfoOpen(false); setTimeout(() => setWallOpen(true), 350) }}>
              <View style={[styles.infoIcon, { backgroundColor: '#EEE9FA' }]}><Ionicons name="color-palette" size={19} color="#6D28D9" /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoTitle}>Fond d’écran</Text>
                <Text style={styles.infoSub}>{wall?.id === 'photo' ? 'Ma photo' : WALLPAPERS[(wall?.id ?? 'cognix') as Exclude<WallpaperId, 'photo'>].label}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </TouchableOpacity>

            {/* Messages épinglés */}
            {pinned.length > 0 && (
              <>
                <Text style={styles.sheetSection}>Épinglés</Text>
                {pinned.map((p) => (
                  <TouchableOpacity key={p.id} style={styles.infoRow} onPress={() => { setInfoOpen(false); setTimeout(() => jumpTo(p.id), 350) }}>
                    <View style={[styles.infoIcon, { backgroundColor: colors.primaryTint }]}><Ionicons name="pin" size={18} color={colors.primary} /></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.infoTitle} numberOfLines={1}>{p.sender_id === meId ? 'Toi' : names[p.sender_id] ?? 'Membre'}</Text>
                      <Text style={styles.infoSub} numberOfLines={2}>{messagePreview(p)}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </>
            )}

            {isOwner && group && (
              <View style={styles.inviteCard}>
                <View style={styles.inviteHead}>
                  <View style={styles.inviteIcon}><Ionicons name="link" size={18} color="#fff" /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inviteTitle}>Lien d'invitation</Text>
                    <Text style={styles.inviteLink} numberOfLines={1}>{inviteLink(group.invite_code)}</Text>
                  </View>
                </View>
                <TouchableOpacity style={styles.inviteBtn} onPress={() => shareGroupInvite(group.name, group.invite_code)}>
                  <Ionicons name="share-social" size={18} color="#fff" />
                  <Text style={styles.inviteBtnText}>Envoyer le lien (WhatsApp, SMS…)</Text>
                </TouchableOpacity>
                <Text style={styles.inviteCode}>Code à taper dans l'appli : {group.invite_code}</Text>
              </View>
            )}
            <Text style={styles.sheetSection}>{members.length} membre{members.length > 1 ? 's' : ''}</Text>
            {[...members].sort((a, b) => (a === group?.created_by ? -1 : b === group?.created_by ? 1 : 0)).map((uid) => (
              <View key={uid} style={styles.memberRow}>
                <Avatar uri={avatars[uid]} label={initials(names[uid])} size={42} background={colorFor(uid)} textStyle={styles.memberAvatarText} />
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

function MenuItem({ icon, label, onPress, danger }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; danger?: boolean }) {
  return (
    <TouchableOpacity style={styles.menuItem} onPress={onPress}>
      <Ionicons name={icon} size={20} color={danger ? '#DC2626' : colors.text} />
      <Text style={[styles.menuLabel, danger && { color: '#DC2626' }]}>{label}</Text>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.primary, paddingTop: 50, paddingLeft: 6, paddingRight: 10, paddingBottom: 10, shadowColor: '#0F1B2D', shadowOpacity: 0.15, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 4, zIndex: 2 },
  headerMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.35)' },
  headerAvatarText: { color: '#fff', fontSize: 15, fontWeight: '900' },
  headerTitle: { color: '#fff', fontSize: 17, fontFamily: fonts.headingBlack },
  headerSub: { color: 'rgba(255,255,255,0.8)', fontSize: 12.5, marginTop: 1 },
  headerTyping: { color: '#FFE38A', fontWeight: '700', fontStyle: 'italic' },
  headerBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },

  list: { paddingHorizontal: 8, paddingTop: 8, paddingBottom: 8 },
  dayWrap: { alignItems: 'center', marginVertical: 12 },
  day: { backgroundColor: colors.card, color: colors.textMuted, fontSize: 12, fontWeight: '800', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 10, overflow: 'hidden', textTransform: 'capitalize' },
  e2e: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center', backgroundColor: '#FFF6D6', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6, marginVertical: 10, maxWidth: 320 },
  e2eText: { fontSize: 11.5, color: '#8A6D00', flexShrink: 1 },

  row: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 2, gap: 6 },
  rowMine: { justifyContent: 'flex-end' },
  avatar: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginBottom: 1 },
  avatarText: { color: '#fff', fontSize: 11.5, fontWeight: '900' },
  avatarSpace: { width: 30 },
  bubbleCol: { maxWidth: '78%' },
  chips: { position: 'absolute', bottom: -14, flexDirection: 'row', gap: 4 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.card, borderRadius: 12, paddingHorizontal: 6, paddingVertical: 2, borderWidth: 1, borderColor: colors.cardBorder, shadowColor: '#0F1B2D', shadowOpacity: 0.08, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  chipMine: { backgroundColor: colors.primaryTint, borderColor: '#B9D3F7' },
  chipEmoji: { fontSize: 13 },
  chipCount: { fontSize: 11.5, fontWeight: '800', color: colors.textMuted },
  reactBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.divider },
  reactBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  reactBtnOn: { backgroundColor: colors.primaryTint },
  reactEmoji: { fontSize: 26 },
  bubble: { maxWidth: '78%', minWidth: 76, paddingHorizontal: 11, paddingTop: 7, paddingBottom: 5, borderRadius: 18, shadowColor: '#0F1B2D', shadowOpacity: 0.07, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  bubbleMine: { backgroundColor: MINE },
  bubbleOther: { backgroundColor: colors.card },
  tailMine: { borderBottomRightRadius: 5 },
  tailOther: { borderBottomLeftRadius: 5 },
  bubbleImage: { padding: 3, paddingBottom: 3 },
  bubblePriority: { borderWidth: 2, borderColor: '#F2B705' },
  sender: { fontSize: 13, fontWeight: '800', marginBottom: 2 },
  priorityTag: { fontSize: 11, fontWeight: '900', color: '#8A5A00', marginBottom: 3 },
  msgText: { fontSize: 15.5, lineHeight: 21 },
  caption: { paddingHorizontal: 8, paddingTop: 6 },
  quote: { borderLeftWidth: 3.5, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5, marginBottom: 5 },
  quoteMine: { backgroundColor: 'rgba(255,255,255,0.16)' },
  quoteOther: { backgroundColor: colors.surface },
  quoteName: { fontSize: 12.5, fontWeight: '800' },
  quoteText: { fontSize: 13, marginTop: 1 },
  removedRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 2 },
  removed: { fontSize: 14, fontStyle: 'italic' },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 3, marginTop: 2 },
  metaOnImage: { backgroundColor: 'rgba(0,0,0,0.38)', borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2, marginTop: 0 },
  time: { fontSize: 11 },
  photo: { width: 240, height: 240, borderRadius: 15, backgroundColor: colors.cardBorder },
  photoLoading: { alignItems: 'center', justifyContent: 'center' },
  photoSending: { ...StyleSheet.absoluteFillObject, borderRadius: 15, backgroundColor: 'rgba(15,27,45,0.35)', alignItems: 'center', justifyContent: 'center' },
  photoMetaWrap: { position: 'absolute', right: 8, bottom: 8 },

  toBottom: { position: 'absolute', right: 14, bottom: 12, width: 42, height: 42, borderRadius: 21, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', shadowColor: '#0F1B2D', shadowOpacity: 0.18, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 4 },
  toBottomBadge: { position: 'absolute', top: -6, right: -4, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  toBottomBadgeText: { color: '#fff', fontSize: 11, fontWeight: '900' },

  emptyCard: { alignSelf: 'center', alignItems: 'center', backgroundColor: colors.card, borderRadius: 18, padding: 18, marginVertical: 28, maxWidth: 300, shadowColor: '#0F1B2D', shadowOpacity: 0.06, shadowRadius: 6, elevation: 1 },
  emptyEmoji: { fontSize: 34 },
  emptyTitle: { fontSize: 15, fontWeight: '900', color: colors.text, textAlign: 'center', marginTop: 6 },
  emptyText: { fontSize: 13, color: colors.textMuted, textAlign: 'center', marginTop: 4, lineHeight: 18 },

  composer: { backgroundColor: BG, paddingHorizontal: 8, paddingTop: 6, paddingBottom: Platform.OS === 'ios' ? 26 : 10 },
  replyBar: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.card, borderRadius: 14, paddingRight: 12, paddingVertical: 8, marginBottom: 6, overflow: 'hidden' },
  replyAccent: { width: 4, alignSelf: 'stretch', borderRadius: 2, marginLeft: 8 },
  replyText: { fontSize: 13, color: colors.textMuted, marginTop: 1 },
  priorityOn: { fontSize: 12, fontWeight: '800', color: '#8A5A00', paddingHorizontal: 8, paddingBottom: 6 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  pill: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', backgroundColor: colors.card, borderRadius: 25, paddingHorizontal: 6, minHeight: 50, shadowColor: '#0F1B2D', shadowOpacity: 0.06, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  pillIcon: { height: 50, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, fontSize: 16, color: colors.text, maxHeight: 130, paddingTop: Platform.OS === 'ios' ? 15 : 12, paddingBottom: Platform.OS === 'ios' ? 15 : 12, paddingHorizontal: 4 },
  sendBtn: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', shadowColor: colors.primary, shadowOpacity: 0.35, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
  sendBtnIdle: { backgroundColor: '#A9C6F2', shadowOpacity: 0, elevation: 0 },
  readOnly: { backgroundColor: '#FFF8E6', paddingHorizontal: 14, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#F2D48A' },
  readOnlyText: { fontSize: 12, color: '#5C4300', fontWeight: '700' },

  gate: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 14 },
  gateIcon: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  gateText: { fontSize: 15, color: colors.textMuted, textAlign: 'center', lineHeight: 21 },
  gateBtn: { backgroundColor: colors.primary, borderRadius: 24, paddingHorizontal: 24, paddingVertical: 13 },
  gateBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },

  menuBackdrop: { flex: 1, backgroundColor: 'rgba(15,27,45,0.45)', justifyContent: 'center', padding: 32 },
  menu: { backgroundColor: colors.card, borderRadius: 18, paddingVertical: 6, overflow: 'hidden' },
  menuPreview: { fontSize: 13, color: colors.textMuted, paddingHorizontal: 18, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.divider },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingVertical: 14 },
  menuLabel: { fontSize: 16, color: colors.text, fontWeight: '600' },

  viewer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.96)', alignItems: 'center', justifyContent: 'center' },
  viewerImg: { width: '100%', height: '80%' },
  viewerClose: { position: 'absolute', top: 52, right: 20 },

  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(15,27,45,0.45)' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 18, paddingBottom: 30 },
  sheetHandle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.cardBorder, marginTop: 10 },
  sheetHead: { alignItems: 'center', paddingVertical: 16 },
  sheetCam: { position: 'absolute', right: -2, bottom: -2, width: 30, height: 30, borderRadius: 15, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.cardBorder },
  descCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, backgroundColor: colors.background, borderRadius: 16, padding: 14, marginBottom: 12 },
  descLabel: { fontSize: 12, fontWeight: '900', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 4 },
  descText: { fontSize: 14.5, color: colors.text, lineHeight: 20 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  infoIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  infoTitle: { fontSize: 15, fontWeight: '800', color: colors.text },
  infoSub: { fontSize: 13, color: colors.textMuted, marginTop: 1 },
  descEditor: { backgroundColor: colors.card, borderRadius: 20, padding: 18 },
  descEditorTitle: { fontSize: 17, fontFamily: fonts.headingBlack, color: colors.text, marginBottom: 10 },
  descInput: { minHeight: 110, maxHeight: 220, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: 14, padding: 12, fontSize: 15, color: colors.text, textAlignVertical: 'top', backgroundColor: colors.background },
  descCount: { alignSelf: 'flex-end', fontSize: 11.5, color: colors.textMuted, marginTop: 4 },
  descActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 10 },
  descCancel: { paddingHorizontal: 14, paddingVertical: 10 },
  descCancelText: { fontSize: 15, fontWeight: '800', color: colors.textMuted },
  descSave: { backgroundColor: colors.primary, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10 },
  descSaveText: { fontSize: 15, fontWeight: '900', color: '#fff' },
  pinBar: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.card, paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.cardBorder, zIndex: 1 },
  pinTicks: { width: 3, alignSelf: 'stretch', gap: 2 },
  pinTick: { flex: 1, borderRadius: 2, backgroundColor: colors.cardBorder },
  pinTickOn: { backgroundColor: colors.primary },
  pinTitle: { fontSize: 12.5, fontWeight: '900', color: colors.primary },
  pinText: { fontSize: 13.5, color: colors.text, marginTop: 1 },
  bubbleFlash: { borderWidth: 2, borderColor: '#F2B705' },
  sheetAvatar: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  sheetAvatarText: { color: '#fff', fontSize: 26, fontWeight: '900' },
  sheetTitle: { fontSize: 20, fontFamily: fonts.headingBlack, color: colors.text, marginTop: 10, textAlign: 'center' },
  sheetSub: { fontSize: 13, color: colors.textMuted, marginTop: 3 },
  inviteCard: { backgroundColor: colors.primaryTint, borderRadius: 18, padding: 14, marginBottom: 16 },
  inviteHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  inviteIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  inviteTitle: { fontSize: 15, fontWeight: '900', color: colors.text },
  inviteLink: { fontSize: 12.5, color: colors.primary, marginTop: 2 },
  inviteBtn: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, borderRadius: 22, paddingVertical: 12, marginTop: 12 },
  inviteBtnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  inviteCode: { fontSize: 12, color: colors.textMuted, marginTop: 8, textAlign: 'center' },
  sheetSection: { fontSize: 12.5, fontWeight: '900', color: colors.textMuted, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  memberRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 },
  memberAvatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  memberAvatarText: { color: '#fff', fontWeight: '900', fontSize: 15 },
  memberName: { flex: 1, fontSize: 15.5, color: colors.text, fontWeight: '700' },
  ownerTag: { fontSize: 11, fontWeight: '800', color: colors.primary, backgroundColor: colors.primaryTint, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, overflow: 'hidden' },
  dangerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 15, marginTop: 12, borderTopWidth: 1, borderTopColor: colors.divider },
  dangerText: { fontSize: 15.5, fontWeight: '800', color: '#DC2626' },
})
