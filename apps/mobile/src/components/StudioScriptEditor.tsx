import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { isSpokenText, type CourseVideoScript, type Scene } from '@alpha-kelassi/types'
import { colors, radius, cardShadow, fonts } from '../lib/theme'
import {
  EDITABLE_VISUALS, formatSeconds, moveScene, removeScene, scriptSeconds, updateScene, updateVisual, visualValue,
} from '../lib/studioScript'

/**
 * Relecture du script dans l'application : titre et narration de chaque
 * scène, contenu affiché (textes et listes), ordre, suppression. Les formules
 * et le code se modifient sur le site ; le serveur revalide tout.
 */

const VISUAL_LABEL: Record<string, string> = {
  teacher: 'Présentation', bullet_points: 'Points clés', code: 'Code', diagram: 'Schéma',
  quiz: 'Question', definition: 'Définition', example: 'Exemple', recap: 'Récapitulatif',
}

function SceneCard({ scene, index, total, onChange }: {
  scene: Scene; index: number; total: number
  onChange: (fn: (s: CourseVideoScript) => CourseVideoScript) => void
}) {
  const [open, setOpen] = useState(index === 0)
  const spoken = isSpokenText(scene.narration)
  return (
    <View style={styles.scene}>
      <TouchableOpacity style={styles.sceneHead} onPress={() => setOpen((o) => !o)}>
        <View style={styles.num}><Text style={styles.numText}>{index + 1}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.sceneTitle} numberOfLines={1}>{scene.title}</Text>
          <Text style={styles.sceneType}>{VISUAL_LABEL[scene.visualType] ?? scene.visualType}{spoken ? '' : ' · à corriger'}</Text>
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textMuted} />
      </TouchableOpacity>

      {open && (
        <View style={{ gap: 8, marginTop: 10 }}>
          <Text style={styles.fieldLabel}>Titre</Text>
          <TextInput style={styles.input} value={scene.title} maxLength={120} onChangeText={(v) => onChange((s) => updateScene(s, scene.id, 'title', v))} />
          <Text style={styles.fieldLabel}>Ce que dit la voix</Text>
          <TextInput
            style={[styles.input, styles.multi, !spoken && { borderColor: colors.red }]} multiline value={scene.narration} maxLength={1200}
            onChangeText={(v) => onChange((s) => updateScene(s, scene.id, 'narration', v))}
          />
          {!spoken && <Text style={styles.error}>Écris tout en toutes lettres : pas de $, \, ^, _ ni de symboles (« x au carré », pas « x^2 »).</Text>}
          {(EDITABLE_VISUALS[scene.visualType] ?? []).map((f) => (
            <View key={f.key} style={{ gap: 4 }}>
              <Text style={styles.fieldLabel}>{f.label}</Text>
              <TextInput
                style={[styles.input, f.kind === 'lines' && styles.multi]} multiline={f.kind === 'lines'}
                value={visualValue(scene, f.key)}
                onChangeText={(v) => onChange((s) => updateVisual(s, scene.id, f.key, v, f.kind))}
              />
            </View>
          ))}
          <View style={styles.sceneActions}>
            <TouchableOpacity disabled={index === 0} onPress={() => onChange((s) => moveScene(s, scene.id, -1))} style={[styles.iconBtn, index === 0 && { opacity: 0.3 }]} accessibilityLabel="Monter la scène">
              <Ionicons name="arrow-up" size={18} color={colors.text} />
            </TouchableOpacity>
            <TouchableOpacity disabled={index === total - 1} onPress={() => onChange((s) => moveScene(s, scene.id, 1))} style={[styles.iconBtn, index === total - 1 && { opacity: 0.3 }]} accessibilityLabel="Descendre la scène">
              <Ionicons name="arrow-down" size={18} color={colors.text} />
            </TouchableOpacity>
            <TouchableOpacity disabled={total <= 2} onPress={() => onChange((s) => removeScene(s, scene.id))} style={[styles.iconBtn, total <= 2 && { opacity: 0.3 }]} accessibilityLabel="Supprimer la scène">
              <Ionicons name="trash-outline" size={18} color={colors.red} />
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  )
}

export function StudioScriptEditor({ script, onChange, issues }: {
  script: CourseVideoScript
  onChange: (fn: (s: CourseVideoScript) => CourseVideoScript) => void
  issues: string[] | null
}) {
  const seconds = scriptSeconds(script)
  const target = script.targetDurationSeconds
  const ratio = seconds / target
  return (
    <View style={{ gap: 10 }}>
      <View style={styles.summary}>
        <Text style={styles.summaryTitle}>{script.title}</Text>
        <Text style={styles.summaryText}>{script.summary}</Text>
        <Text style={[styles.duration, (ratio < 0.6 || ratio > 1.4) && { color: colors.red }]}>
          Durée lue : {formatSeconds(seconds)} (visée : {formatSeconds(target)})
          {ratio < 0.6 ? ' — trop court' : ratio > 1.4 ? ' — trop long' : ''}
        </Text>
        {script.disclaimer && <Text style={styles.disclaimer}>⚠ {script.disclaimer}</Text>}
      </View>
      {issues && issues.length > 0 && (
        <View style={styles.issues}>
          <Text style={styles.issuesTitle}>À corriger avant de valider</Text>
          {issues.map((i, k) => <Text key={k} style={styles.issue}>• {i}</Text>)}
        </View>
      )}
      {script.scenes.map((scene, i) => (
        <SceneCard key={scene.id} scene={scene} index={i} total={script.scenes.length} onChange={onChange} />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  summary: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: colors.cardBorder, gap: 6, ...cardShadow },
  summaryTitle: { fontSize: 16, fontFamily: fonts.heading, color: colors.text },
  summaryText: { fontSize: 13, fontFamily: fonts.regular, color: colors.textMuted, lineHeight: 19 },
  duration: { fontSize: 12, fontFamily: fonts.body, color: colors.primary },
  disclaimer: { fontSize: 12, fontFamily: fonts.regular, color: '#8A5300' },
  issues: { backgroundColor: '#FDECEC', borderRadius: radius.md, padding: 12, gap: 4 },
  issuesTitle: { fontSize: 13, fontFamily: fonts.body, color: colors.red },
  issue: { fontSize: 12, fontFamily: fonts.regular, color: colors.text },
  scene: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 12, borderWidth: 1, borderColor: colors.cardBorder },
  sceneHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  num: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  numText: { fontSize: 13, fontFamily: fonts.body, color: colors.primary },
  sceneTitle: { fontSize: 14, fontFamily: fonts.body, color: colors.text },
  sceneType: { fontSize: 11, fontFamily: fonts.regular, color: colors.textMuted },
  fieldLabel: { fontSize: 12, fontFamily: fonts.body, color: colors.textMuted },
  input: { backgroundColor: colors.background, borderRadius: radius.md, borderWidth: 1, borderColor: colors.cardBorder, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, fontFamily: fonts.regular, color: colors.text },
  multi: { minHeight: 90, textAlignVertical: 'top' },
  error: { fontSize: 12, fontFamily: fonts.regular, color: colors.red },
  sceneActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  iconBtn: { width: 38, height: 38, borderRadius: 10, borderWidth: 1, borderColor: colors.cardBorder, alignItems: 'center', justifyContent: 'center' },
})
