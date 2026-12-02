import { useEffect, useState } from 'react'
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { colors, fonts, radius } from '../../lib/theme'
import { CognixLoader } from '../../components/CognixLoader'

/**
 * Ouvert par le lien d'invitation (kelassi://groupes/rejoindre?code=ABC234,
 * depuis la page web /rejoindre/ABC234) : inscrit l'élève puis ouvre le chat.
 */
export default function RejoindreGroupe() {
  const { code } = useLocalSearchParams<{ code?: string }>()
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    (async () => {
      const c = String(code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { setError('Connecte-toi d’abord, puis rouvre le lien d’invitation.'); return }
      if (c.length !== 6) { setError('Ce lien d’invitation est incomplet.'); return }
      const { data, error: err } = await supabase.rpc('join_group_by_code', { p_code: c })
      if (err || !data) {
        setError(err?.message?.includes('CODE_NOT_FOUND')
          ? 'Ce groupe n’existe plus. Demande un nouveau lien à ton camarade.'
          : err?.message?.includes('GROUP_FULL') ? 'Ce groupe est complet.' : 'Impossible de rejoindre le groupe pour le moment.')
        return
      }
      router.replace(`/groupes/${data as string}`)
    })()
  }, [code, router])

  if (!error) return <CognixLoader />
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Invitation</Text>
      <Text style={styles.text}>{error}</Text>
      <TouchableOpacity style={styles.btn} onPress={() => router.replace('/groupes')}>
        <Text style={styles.btnText}>Voir mes groupes</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 14 },
  title: { fontSize: 20, fontFamily: fonts.headingBlack, color: colors.text },
  text: { fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 20 },
  btn: { backgroundColor: colors.primary, borderRadius: radius.full, paddingHorizontal: 22, paddingVertical: 12, marginTop: 6 },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
})
