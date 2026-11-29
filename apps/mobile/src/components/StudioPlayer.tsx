import { useEffect, useState } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, Linking, Share } from 'react-native'
import { WebView } from 'react-native-webview'
import { Ionicons } from '@expo/vector-icons'
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from 'expo-audio'
import { MEDIA_FORMAT_META, type MediaFormat } from '@alpha-kelassi/types'
import { colors, radius, cardShadow, fonts } from '../lib/theme'
import type { StudioAsset, StudioJob } from '../lib/studio'

/**
 * Lecture d'une génération terminée. La vidéo passe par une WebView (balise
 * <video>) : aucun module natif de plus, l'écran arrive donc par mise à jour
 * OTA. Les sous-titres sont incrustés dans la vidéo. Liens signés valables
 * quelques heures : on les redemande en rouvrant l'écran.
 */

const RATIO: Record<string, number> = { '16:9': 16 / 9, '9:16': 9 / 16, '1:1': 1 }

function videoHtml(url: string): string {
  const safe = url.replace(/"/g, '&quot;')
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;height:100%;background:#000}video{width:100%;height:100%;object-fit:contain;background:#000}
</style></head><body><video src="${safe}" controls playsinline preload="metadata"></video></body></html>`
}

function fmt(seconds: number): string {
  const s = Math.max(0, Math.round(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

function Podcast({ asset }: { asset: StudioAsset }) {
  const player = useAudioPlayer(asset.url ? { uri: asset.url } : null)
  const status = useAudioPlayerStatus(player)
  const total = status.duration || asset.durationSeconds || 0
  const progress = total > 0 ? Math.min(1, status.currentTime / total) : 0

  useEffect(() => () => { try { player.pause() } catch { /* déjà libéré */ } }, [player])
  useEffect(() => {
    if (status.didJustFinish) { player.pause(); player.seekTo(0).catch(() => null) }
  }, [status.didJustFinish, player])

  async function toggle() {
    if (status.playing) return player.pause()
    // Le podcast continue écran verrouillé et en mode silencieux.
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false, shouldPlayInBackground: true }).catch(() => null)
    player.play()
  }
  const skip = (d: number) => player.seekTo(Math.max(0, Math.min(total, status.currentTime + d))).catch(() => null)

  return (
    <View style={styles.podcast}>
      <Text style={styles.blockTitle}>Podcast</Text>
      <View style={styles.track}><View style={[styles.trackFill, { width: `${progress * 100}%` }]} /></View>
      <View style={styles.timeRow}>
        <Text style={styles.time}>{fmt(status.currentTime)}</Text>
        <Text style={styles.time}>{fmt(total)}</Text>
      </View>
      <View style={styles.controls}>
        <TouchableOpacity onPress={() => skip(-15)} accessibilityLabel="Reculer de 15 secondes"><Ionicons name="play-back" size={26} color={colors.primary} /></TouchableOpacity>
        <TouchableOpacity onPress={toggle} style={styles.play} accessibilityLabel={status.playing ? 'Pause' : 'Écouter'}>
          <Ionicons name={status.playing ? 'pause' : 'play'} size={28} color="#fff" style={!status.playing && { marginLeft: 3 }} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => skip(15)} accessibilityLabel="Avancer de 15 secondes"><Ionicons name="play-forward" size={26} color={colors.primary} /></TouchableOpacity>
      </View>
    </View>
  )
}

const DOWNLOAD_LABEL: Record<string, string> = {
  video: 'Vidéo',
  podcast: 'Podcast MP3',
  subtitles_srt: 'Sous-titres',
  transcript: 'Transcription',
  summary: 'Résumé',
}

export function StudioPlayer({ job, onRegenerate }: { job: StudioJob; onRegenerate: () => void }) {
  const videos = job.assets.filter((a) => a.kind === 'video' && a.url)
  const podcast = job.assets.find((a) => a.kind === 'podcast' && a.url)
  const downloads = job.assets.filter((a) => a.url && DOWNLOAD_LABEL[a.kind])
  const [format, setFormat] = useState(videos[0]?.format ?? '16:9')
  const video = videos.find((v) => v.format === format) ?? videos[0]
  const title = job.script?.title ?? job.source.title

  async function share() {
    const url = video?.url ?? podcast?.url
    if (!url) return
    await Share.share({ title, message: `${title} — créé avec Cognix\n${url}` }).catch(() => null)
  }

  return (
    <View style={{ gap: 14 }}>
      {video?.url && (
        <View style={{ gap: 8 }}>
          {videos.length > 1 && (
            <View style={styles.formats}>
              {videos.map((v) => (
                <TouchableOpacity key={v.id} onPress={() => setFormat(v.format ?? '16:9')} style={[styles.formatChip, format === v.format && styles.formatChipOn]}>
                  <Text style={[styles.formatText, format === v.format && { color: colors.primary }]}>{v.format}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          <View style={[styles.video, { aspectRatio: RATIO[video.format ?? '16:9'] ?? 16 / 9 }, video.format === '9:16' && { width: '70%', alignSelf: 'center' }]}>
            <WebView
              key={video.url}
              source={{ html: videoHtml(video.url) }}
              originWhitelist={['*']}
              allowsInlineMediaPlayback
              allowsFullscreenVideo
              mediaPlaybackRequiresUserAction={false}
              javaScriptEnabled={false}
              style={{ backgroundColor: '#000' }}
            />
          </View>
        </View>
      )}

      {podcast && <Podcast asset={podcast} />}

      {!video && !podcast && <Text style={styles.empty}>Les fichiers ne sont pas disponibles pour le moment. Reviens dans un instant.</Text>}

      <View style={styles.actions}>
        {downloads.map((a) => (
          <TouchableOpacity key={a.id} style={styles.action} onPress={() => Linking.openURL(a.url!)}>
            <Ionicons name="download-outline" size={16} color={colors.text} />
            <Text style={styles.actionText}>{DOWNLOAD_LABEL[a.kind]}{a.kind === 'video' && a.format ? ` ${MEDIA_FORMAT_META[a.format as MediaFormat]?.label.split(' ')[0] ?? a.format}` : ''}</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity style={styles.action} onPress={share} disabled={!video && !podcast}>
          <Ionicons name="share-social-outline" size={16} color={colors.text} />
          <Text style={styles.actionText}>Partager</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.action} onPress={onRegenerate}>
          <Ionicons name="refresh" size={16} color={colors.text} />
          <Text style={styles.actionText}>Régénérer</Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.note}>Les liens de téléchargement et de partage restent valables quelques heures.</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  formats: { flexDirection: 'row', gap: 8 },
  formatChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full, borderWidth: 1.5, borderColor: colors.cardBorder, backgroundColor: colors.card },
  formatChipOn: { borderColor: colors.primary, backgroundColor: colors.primaryTint },
  formatText: { fontSize: 12, fontFamily: fonts.body, color: colors.textMuted },
  video: { width: '100%', borderRadius: radius.lg, overflow: 'hidden', backgroundColor: '#000' },
  podcast: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: colors.cardBorder, gap: 8, ...cardShadow },
  blockTitle: { fontSize: 15, fontFamily: fonts.heading, color: colors.text },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.primaryTint, overflow: 'hidden' },
  trackFill: { height: 6, backgroundColor: colors.primary },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between' },
  time: { fontSize: 12, fontFamily: fonts.regular, color: colors.textMuted },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 32 },
  play: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  empty: { backgroundColor: colors.card, borderRadius: radius.md, padding: 14, fontSize: 13, fontFamily: fonts.regular, color: colors.textMuted },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.cardBorder, paddingHorizontal: 12, paddingVertical: 9 },
  actionText: { fontSize: 13, fontFamily: fonts.body, color: colors.text },
  note: { fontSize: 11, fontFamily: fonts.regular, color: colors.textMuted },
})
