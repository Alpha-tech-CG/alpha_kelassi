import { type ReactNode } from 'react'
import { View, Text, Image, StyleSheet, ActivityIndicator, type StyleProp, type ViewStyle, type TextStyle } from 'react-native'
import { colors } from '../lib/theme'

/** Photo de profil, ou l'initiale sur un fond de couleur tant qu'il n'y en a pas. */
export function Avatar({
  uri, label, size, radius, background = '#ffffff33', style, textStyle, loading,
}: {
  uri?: string
  /** Texte affiché sans photo (initiale ou initiales). */
  label: string
  size: number
  radius?: number
  background?: string
  style?: StyleProp<ViewStyle>
  textStyle?: StyleProp<TextStyle>
  loading?: boolean
}) {
  const r = radius ?? size / 2
  return (
    <View style={[{ width: size, height: size, borderRadius: r, backgroundColor: background, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, style]}>
      {uri
        ? <Image source={{ uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
        : <Text style={[{ color: '#fff', fontWeight: '900', fontSize: size * 0.4 }, textStyle]}>{label}</Text>}
      {loading && <View style={styles.busy}><ActivityIndicator color="#fff" /></View>}
    </View>
  )
}

/**
 * Bandeau d'en-tête : la photo de couverture de l'élève, assombrie pour que le
 * texte blanc reste lisible ; le bleu Cognix tant qu'il n'en a pas choisi.
 */
export function CoverHeader({ uri, style, children, loading }: { uri?: string; style?: StyleProp<ViewStyle>; children: ReactNode; loading?: boolean }) {
  return (
    <View style={[{ backgroundColor: colors.primary, overflow: 'hidden' }, style]}>
      {!!uri && (
        <>
          <Image source={{ uri }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
          <View style={styles.shade} />
        </>
      )}
      {loading && <View style={styles.coverBusy}><ActivityIndicator color="#fff" /></View>}
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  busy: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(15,27,45,0.45)', alignItems: 'center', justifyContent: 'center' },
  shade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(10,15,28,0.42)' },
  coverBusy: { position: 'absolute', top: 14, left: 0, right: 0, alignItems: 'center', paddingTop: 40 },
})
