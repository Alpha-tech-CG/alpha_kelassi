import { useEffect, useMemo, useRef } from 'react'
import { View, Image, Animated, Easing, Dimensions, StyleSheet, type ImageSourcePropType } from 'react-native'

/**
 * Fond décoratif : un « mur » de photos (élèves + matières) en plusieurs
 * colonnes qui défilent verticalement en boucle. Les colonnes alternent le sens
 * (vers le bas / vers le haut) pour un effet vivant. Purement décoratif :
 * `pointerEvents="none"` pour ne jamais capter les touchers de l'écran au-dessus.
 */

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window')

const COLS = 3
const TILE_H = 180
const GAP = 6
const COL_W = (SCREEN_W + GAP) / COLS // léger chevauchement pour ne pas laisser de couture
const TILES_PER_COL = Math.ceil(SCREEN_H / TILE_H) + 2 // assez haut pour couvrir l'écran
const COL_H = TILES_PER_COL * TILE_H

// Uniquement les photos réalistes : scènes d'élèves (personnes) + livres.
// Pas les vignettes de matières (boulier, fioles, lettres…), qui ne cadrent pas
// avec un fond « vie scolaire ».
const IMAGES: ImageSourcePropType[] = [
  require('../../assets/landing/eleves-bibliotheque.jpg'),
  require('../../assets/landing/eleve-revision.jpg'),
  require('../../assets/landing/eleves-manguier.jpg'),
  require('../../assets/landing/parent-enfant.jpg'),
  require('../../assets/landing/students-library.jpeg'),
  require('../../assets/subjects/literature.jpg'), // piles de livres
  require('../../assets/subjects/general.jpg'), // dictionnaires
]

/** Une colonne : TILES_PER_COL images choisies à partir d'un décalage, bouclées. */
function pickColumn(offset: number): ImageSourcePropType[] {
  return Array.from({ length: TILES_PER_COL }, (_, i) => IMAGES[(offset + i * 2) % IMAGES.length]!)
}

function ScrollingColumn({
  images,
  direction,
  duration,
}: {
  images: ImageSourcePropType[]
  direction: 'up' | 'down'
  duration: number
}) {
  const translate = useRef(new Animated.Value(0)).current

  useEffect(() => {
    const from = direction === 'up' ? 0 : -COL_H
    const to = direction === 'up' ? -COL_H : 0
    translate.setValue(from)
    const anim = Animated.loop(
      Animated.timing(translate, {
        toValue: to,
        duration,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    )
    anim.start()
    return () => anim.stop()
  }, [direction, duration, translate])

  // On rend la liste deux fois : à -COL_H la 2e copie tombe pile sur la 1re → boucle sans couture.
  const doubled = [...images, ...images]

  return (
    <View style={styles.colClip}>
      <Animated.View style={{ transform: [{ translateY: translate }] }}>
        {doubled.map((src, i) => (
          <Image key={i} source={src} style={styles.tile} resizeMode="cover" />
        ))}
      </Animated.View>
    </View>
  )
}

export function ImageWall() {
  const cols = useMemo(
    () => [
      { images: pickColumn(0), direction: 'down' as const, duration: 26000 },
      { images: pickColumn(5), direction: 'up' as const, duration: 32000 },
      { images: pickColumn(9), direction: 'down' as const, duration: 22000 },
    ],
    []
  )

  return (
    <View style={styles.wall} pointerEvents="none">
      {cols.map((c, i) => (
        <ScrollingColumn key={i} images={c.images} direction={c.direction} duration={c.duration} />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  wall: { ...StyleSheet.absoluteFillObject, flexDirection: 'row' },
  colClip: { width: COL_W, height: COL_H, overflow: 'hidden' },
  tile: { width: COL_W - GAP, height: TILE_H - GAP, margin: GAP / 2, borderRadius: 10 },
})
