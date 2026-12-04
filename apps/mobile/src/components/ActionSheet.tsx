import { Modal, Pressable, View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors, fonts } from '../lib/theme'

export interface SheetOption {
  key: string
  label: string
  icon: keyof typeof Ionicons.glyphMap
  /** Couleur de la pastille (grille) ou de l'icône (liste). */
  color?: string
  danger?: boolean
  onPress: () => void
}

/**
 * Feuille d'actions en bas d'écran (remplace Alert.alert, limité à 3 boutons
 * sur Android). `grid` : pastilles rondes colorées façon messagerie (pièces
 * jointes) ; `list` : lignes avec icône.
 */
export function ActionSheet({
  visible, title, message, options, onClose, layout = 'list',
}: {
  visible: boolean
  title?: string
  message?: string
  options: SheetOption[]
  onClose: () => void
  layout?: 'list' | 'grid'
}) {
  const choose = (o: SheetOption) => { onClose(); setTimeout(o.onPress, Platform.OS === 'ios' ? 350 : 0) }
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Fermer" />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        {!!title && <Text style={styles.title}>{title}</Text>}
        {!!message && <Text style={styles.message}>{message}</Text>}
        {layout === 'grid' ? (
          <View style={styles.grid}>
            {options.map((o) => (
              <TouchableOpacity key={o.key} style={styles.cell} onPress={() => choose(o)} accessibilityRole="button" accessibilityLabel={o.label}>
                <View style={[styles.round, { backgroundColor: o.color ?? colors.primary }]}>
                  <Ionicons name={o.icon} size={26} color="#fff" />
                </View>
                <Text style={styles.cellLabel} numberOfLines={2}>{o.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <View style={styles.list}>
            {options.map((o) => (
              <TouchableOpacity key={o.key} style={styles.row} onPress={() => choose(o)} accessibilityRole="button">
                <View style={[styles.rowIcon, { backgroundColor: o.danger ? '#FDECEC' : colors.primaryTint }]}>
                  <Ionicons name={o.icon} size={21} color={o.danger ? '#DC2626' : (o.color ?? colors.primary)} />
                </View>
                <Text style={[styles.rowLabel, o.danger && { color: '#DC2626' }]}>{o.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        <TouchableOpacity style={styles.cancel} onPress={onClose} accessibilityRole="button">
          <Text style={styles.cancelText}>Annuler</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15,27,45,0.45)' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 18, paddingBottom: Platform.OS === 'ios' ? 34 : 18 },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.cardBorder, marginTop: 10, marginBottom: 8 },
  title: { fontSize: 18, fontFamily: fonts.headingBlack, color: colors.text, textAlign: 'center', marginTop: 4 },
  message: { fontSize: 13, color: colors.textMuted, textAlign: 'center', marginTop: 4, lineHeight: 18, paddingHorizontal: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-start', paddingVertical: 14, rowGap: 18 },
  cell: { width: '25%', alignItems: 'center', gap: 8 },
  round: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', shadowColor: '#0F1B2D', shadowOpacity: 0.15, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  cellLabel: { fontSize: 12.5, color: colors.text, fontWeight: '700', textAlign: 'center' },
  list: { paddingVertical: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 11 },
  rowIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { fontSize: 16, fontWeight: '700', color: colors.text },
  cancel: { alignItems: 'center', paddingVertical: 14, borderTopWidth: 1, borderTopColor: colors.divider, marginTop: 4 },
  cancelText: { fontSize: 15.5, fontWeight: '800', color: colors.textMuted },
})
