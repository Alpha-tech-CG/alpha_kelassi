import { memo } from 'react'
import { Image, StyleSheet, View } from 'react-native'
import Svg, { Defs, Pattern, Rect, Path, Circle, Ellipse, G, Text as SvgText } from 'react-native-svg'

/**
 * Fond du chat de groupe : petits dessins d'école répétés (livre, crayon,
 * étoile, atome, ampoule, formules), très pâles, façon fond de messagerie.
 * `doodle` null : fond uni. `image` : photo choisie par l'élève, assombrie.
 */
export const ChatWallpaper = memo(function ChatWallpaper({
  color = '#1E74E8', background = '#E8EEF7', image, doodle = true,
}: { color?: string; background?: string; image?: string; doodle?: boolean }) {
  if (image) {
    return (
      <View style={[StyleSheet.absoluteFill, { backgroundColor: background }]} pointerEvents="none">
        <Image source={{ uri: image }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(10,15,28,0.18)' }]} />
      </View>
    )
  }
  if (!doodle) return <View style={[StyleSheet.absoluteFill, { backgroundColor: background }]} pointerEvents="none" />
  const s = { stroke: color, strokeWidth: 1.6, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: background }]} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id="doodles" patternUnits="userSpaceOnUse" width="168" height="168">
            <G opacity={0.1}>
              {/* livre ouvert */}
              <Path {...s} d="M14 30 q12 -6 24 0 v22 q-12 -6 -24 0 z M38 30 q12 -6 24 0 v22 q-12 -6 -24 0 z" />
              {/* crayon */}
              <G transform="rotate(-35 118 32)">
                <Rect {...s} x={100} y={27} width={34} height={10} rx={2} />
                <Path {...s} d="M134 27 l9 5 l-9 5" />
                <Path {...s} d="M106 27 v10" />
              </G>
              {/* étoile */}
              <Path {...s} d="M30 92 l4 9 l10 1 l-7.5 6.5 l2.5 9.5 l-9 -5 l-9 5 l2.5 -9.5 l-7.5 -6.5 l10 -1 z" />
              {/* atome */}
              <G>
                <Ellipse {...s} cx={104} cy={100} rx={18} ry={7} />
                <Ellipse {...s} cx={104} cy={100} rx={18} ry={7} transform="rotate(60 104 100)" />
                <Ellipse {...s} cx={104} cy={100} rx={18} ry={7} transform="rotate(-60 104 100)" />
                <Circle cx={104} cy={100} r={2.4} fill={color} />
              </G>
              {/* ampoule */}
              <Path {...s} d="M62 140 a11 11 0 1 1 14 0 v6 h-14 z M64 150 h10" />
              {/* bulle de discussion */}
              <Path {...s} d="M126 138 h28 a5 5 0 0 1 5 5 v12 a5 5 0 0 1 -5 5 h-18 l-7 6 v-6 h-3 a5 5 0 0 1 -5 -5 v-12 a5 5 0 0 1 5 -5 z" />
              <SvgText x={150} y={80} fontSize={14} fontWeight="700" fill={color}>π</SvgText>
              <SvgText x={8} y={150} fontSize={13} fontWeight="700" fill={color}>x²</SvgText>
              <SvgText x={70} y={20} fontSize={12} fontWeight="700" fill={color}>A+</SvgText>
            </G>
          </Pattern>
        </Defs>
        <Rect x={0} y={0} width="100%" height="100%" fill="url(#doodles)" />
      </Svg>
    </View>
  )
})
