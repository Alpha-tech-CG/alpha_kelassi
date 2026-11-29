import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { colors } from '../../lib/theme'

export default function VerifyOTPScreen() {
  const { phone } = useLocalSearchParams<{ phone: string }>()
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleVerify() {
    setLoading(true)
    const { error } = await supabase.auth.verifyOtp({
      phone: phone ?? '',
      token: otp,
      type: 'sms',
    })

    if (error) {
      Alert.alert('Code invalide', 'Le code est invalide ou a expiré. Réessaie.')
    }
    // Succès : le layout racine redirige (onboarding pour un nouveau compte).
    setLoading(false)
  }

  return (
    <View style={styles.container}>
      
      <Text style={styles.title}>Code SMS</Text>
      <Text style={styles.subtitle}>
        Entrez le code reçu au{'\n'}<Text style={styles.phone}>{phone}</Text>
      </Text>

      <TextInput
        style={styles.otpInput}
        placeholder="000000"
        keyboardType="number-pad"
        maxLength={6}
        value={otp}
        onChangeText={(v) => setOtp(v.replace(/\D/g, ''))}
      />

      <TouchableOpacity
        style={[styles.button, (loading || otp.length < 6) && styles.buttonDisabled]}
        onPress={handleVerify}
        disabled={loading || otp.length < 6}
      >
        <Text style={styles.buttonText}>{loading ? 'Vérification...' : 'Confirmer'}</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  emoji: { fontSize: 48, marginBottom: 12 },
  title: { color: colors.text, fontSize: 24, fontWeight: '700', marginBottom: 8 },
  subtitle: { fontSize: 14, color: colors.textMuted, textAlign: 'center', marginBottom: 32 },
  phone: { fontWeight: '700', color: colors.text },
  otpInput: { color: colors.text, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.divider, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 16, fontSize: 28, letterSpacing: 12, fontFamily: 'monospace', textAlign: 'center', width: '100%', marginBottom: 20 },
  button: { backgroundColor: '#1E74E8', borderRadius: 10, paddingVertical: 15, alignItems: 'center', width: '100%' },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
})
