import { useMemo, useState } from 'react'
import { View, Text, TouchableOpacity, Modal, FlatList, TextInput, StyleSheet, ActivityIndicator, Pressable } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, radius, fonts } from '../lib/theme'

/**
 * Sélecteur : un champ qu'on touche pour ouvrir la liste des choix (feuille
 * qui monte du bas de l'écran), avec une recherche quand la liste est longue.
 */

export interface SelectOption {
  value: string
  label: string
  hint?: string
  /** Décalage visuel (sous-partie). */
  indent?: number
}

const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{Mn}/gu, '')

export function SelectField({
  label, placeholder, options, value, onChange, disabled, loading, emptyText,
}: {
  label: string
  placeholder: string
  options: SelectOption[]
  value: string | null
  onChange: (value: string) => void
  disabled?: boolean
  loading?: boolean
  emptyText?: string
}) {
  const insets = useSafeAreaInsets()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const selected = options.find((o) => o.value === value)
  const filtered = useMemo(() => {
    const q = normalize(query.trim())
    return q ? options.filter((o) => normalize(o.label).includes(q)) : options
  }, [options, query])

  function choose(v: string) {
    onChange(v)
    setOpen(false)
    setQuery('')
  }

  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity
        style={[styles.field, disabled && { opacity: 0.5 }]}
        disabled={disabled || loading}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label} : ${selected?.label ?? placeholder}`}
      >
        <Text style={[styles.value, !selected && styles.placeholder]} numberOfLines={2}>{selected?.label ?? placeholder}</Text>
        {loading ? <ActivityIndicator size="small" color={colors.primary} /> : <Ionicons name="chevron-down" size={20} color={colors.textMuted} />}
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Fermer" />
        <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }]}>
          <View style={styles.handle} />
          <View style={styles.sheetHead}>
            <Text style={styles.sheetTitle}>{label}</Text>
            <TouchableOpacity onPress={() => setOpen(false)} accessibilityLabel="Fermer"><Ionicons name="close" size={24} color={colors.textMuted} /></TouchableOpacity>
          </View>
          {options.length > 8 && (
            <View style={styles.search}>
              <Ionicons name="search" size={18} color={colors.textMuted} />
              <TextInput value={query} onChangeText={setQuery} placeholder="Rechercher…" placeholderTextColor={colors.textMuted} style={styles.searchInput} autoCorrect={false} />
            </View>
          )}
          <FlatList
            data={filtered}
            keyExtractor={(o) => o.value}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={<Text style={styles.empty}>{emptyText ?? 'Aucun résultat.'}</Text>}
            renderItem={({ item }) => {
              const on = item.value === value
              return (
                <TouchableOpacity style={[styles.option, on && styles.optionOn, { paddingLeft: 14 + (item.indent ?? 0) * 18 }]} onPress={() => choose(item.value)}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.optionText, on && { color: colors.primary }, (item.indent ?? 0) > 0 && { fontFamily: fonts.regular }]}>{item.label}</Text>
                    {item.hint && <Text style={styles.optionHint}>{item.hint}</Text>}
                  </View>
                  {on && <Ionicons name="checkmark" size={20} color={colors.primary} />}
                </TouchableOpacity>
              )
            }}
          />
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  label: { fontSize: 13, fontFamily: fonts.body, color: colors.textMuted },
  field: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.cardBorder, paddingHorizontal: 14, paddingVertical: 14 },
  value: { flex: 1, fontSize: 15, fontFamily: fonts.body, color: colors.text },
  placeholder: { color: colors.textMuted, fontFamily: fonts.regular },
  backdrop: { flex: 1, backgroundColor: 'rgba(10,15,28,0.45)' },
  sheet: { maxHeight: '75%', backgroundColor: colors.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 16, paddingTop: 8 },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.outlineVariant, marginBottom: 8 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
  sheetTitle: { fontSize: 17, fontFamily: fonts.heading, color: colors.text },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.background, borderRadius: radius.md, paddingHorizontal: 12, marginVertical: 8 },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 14, fontFamily: fonts.regular, color: colors.text },
  option: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13, paddingRight: 12, borderRadius: radius.md },
  optionOn: { backgroundColor: colors.primaryTint },
  optionText: { fontSize: 15, fontFamily: fonts.body, color: colors.text },
  optionHint: { fontSize: 12, fontFamily: fonts.regular, color: colors.textMuted, marginTop: 2 },
  empty: { fontSize: 13, fontFamily: fonts.regular, color: colors.textMuted, padding: 16, textAlign: 'center' },
})
