import { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native'
import { router } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { API_URL } from '../../lib/config'
import { colors, fonts, radius, cardShadow } from '../../lib/theme'
import { ImageWall } from '../../components/ImageWall'

type Tab = 'email' | 'phone'

// Le fournisseur SMS (Twilio) n'est pas configuré dans Supabase : l'onglet SMS
// renvoyait « Unsupported phone provider ». À rallumer une fois configuré.
const SMS_ENABLED = false

export default function LoginScreen() {
  const [tab, setTab] = useState<Tab>(SMS_ENABLED ? 'phone' : 'email')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleEmailLogin() {
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    // Pas de navigation ici : le layout racine envoie vers l'onboarding ou les
    // onglets selon le profil (un router.replace('/(tabs)') sautait le parcours).
    if (error && /not confirmed/i.test(error.message)) {
      // Compte créé mais jamais confirmé : on propose la saisie du code.
      router.push({ pathname: '/(auth)/verify-email', params: { email: email.trim().toLowerCase() } } as any)
    } else if (error) {
      Alert.alert(
        'Connexion impossible',
        /invalid login credentials/i.test(error.message)
            ? 'E-mail ou mot de passe incorrect.'
            : error.message
      )
    }
    setLoading(false)
  }

  async function handlePhoneLogin() {
    setLoading(true)
    const formattedPhone = phone.startsWith('+') ? phone : `+242${phone}`
    const { error } = await supabase.auth.signInWithOtp({ phone: formattedPhone })
    if (error) {
      Alert.alert('Erreur', error.message)
    } else {
      router.push({ pathname: '/(auth)/verify-otp', params: { phone: formattedPhone } })
    }
    setLoading(false)
  }

  async function handleForgotPassword() {
    const mail = email.trim().toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(mail)) {
      Alert.alert('Mot de passe oublié', 'Écris d’abord ton adresse e-mail, puis touche « Mot de passe oublié ? ».')
      return
    }
    setLoading(true)
    const { error } = await supabase.auth.resetPasswordForEmail(mail, {
      redirectTo: `${API_URL}/login`,
    })
    setLoading(false)
    Alert.alert(
      'Mot de passe oublié',
      error
        ? "Impossible d'envoyer l'e-mail pour le moment. Réessaie dans un instant."
        : `Si un compte existe pour ${mail}, un lien de réinitialisation vient d'être envoyé. Pense à vérifier tes spams.`
    )
  }

  return (
    <View style={styles.container}>
      <ImageWall />
      <View style={styles.overlay} />
      <KeyboardAvoidingView
        behavior="padding"
        style={styles.flex}
      >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.hero}>
          <Image
            source={require('../../../assets/cognix-emblem-dark.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.title}>Bienvenue sur Cognix</Text>
          <Text style={styles.subtitle}>Prépare ton examen avec l'IA</Text>
        </View>

        <View style={styles.card}>
          {/* Tabs (SMS désactivé tant que Twilio n'est pas branché) */}
          {SMS_ENABLED ? (
            <View style={styles.tabs}>
              {(['phone', 'email'] as Tab[]).map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[styles.tab, tab === t && styles.tabActive]}
                  onPress={() => setTab(t)}
                >
                  <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
                    {t === 'phone' ? 'SMS' : 'E-mail'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null}

          {tab === 'phone' ? (
            <>
              <Text style={styles.label}>Numéro de téléphone</Text>
              <View style={styles.phoneRow}>
                <View style={styles.prefix}>
                  <Text style={styles.prefixText}>+242</Text>
                </View>
                <TextInput
                  style={[styles.input, styles.phoneInput]}
                  placeholder="06 XXX XX XX"
                  placeholderTextColor={colors.outlineVariant}
                  keyboardType="phone-pad"
                  value={phone}
                  onChangeText={setPhone}
                />
              </View>
              <TouchableOpacity
                style={[styles.button, loading && styles.buttonDisabled]}
                onPress={handlePhoneLogin}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator color={colors.onPrimary} />
                ) : (
                  <Text style={styles.buttonText}>Recevoir le code SMS</Text>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.label}>E-mail</Text>
              <TextInput
                style={styles.input}
                placeholder="ton@email.com"
                placeholderTextColor={colors.outlineVariant}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                returnKeyType="next"
                value={email}
                onChangeText={setEmail}
              />

              <Text style={styles.label}>Mot de passe</Text>
              <View>
                <TextInput
                  style={[styles.input, { paddingRight: 64 }]}
                  placeholder="••••••••"
                  placeholderTextColor={colors.outlineVariant}
                  secureTextEntry={!showPassword}
                  autoComplete="current-password"
                  value={password}
                  onChangeText={setPassword}
                  onSubmitEditing={handleEmailLogin}
                />
                <TouchableOpacity style={styles.eye} onPress={() => setShowPassword((v) => !v)}>
                  <Text style={styles.eyeText}>{showPassword ? 'Cacher' : 'Voir'}</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity onPress={handleForgotPassword} style={styles.forgotWrap}>
                <Text style={styles.forgot}>Mot de passe oublié ?</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, loading && styles.buttonDisabled]}
                onPress={handleEmailLogin}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator color={colors.onPrimary} />
                ) : (
                  <Text style={styles.buttonText}>Se connecter</Text>
                )}
              </TouchableOpacity>
            </>
          )}

          {/* Création de compte : un vrai bouton dans la carte (le lien sous
              la carte, en petit texte sur le mur d'images, passait inaperçu). */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>Nouveau sur Cognix ?</Text>
            <View style={styles.dividerLine} />
          </View>
          <TouchableOpacity
            style={styles.registerButton}
            onPress={() => router.push('/(auth)/register' as any)}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Créer un compte gratuit"
          >
            <Text style={styles.registerButtonText}>Créer un compte gratuit</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.navy },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(10,15,28,0.62)' },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 40 },
  hero: { alignItems: 'center', marginBottom: 28 },
  logo: { width: 108, height: 108, marginBottom: 16 },
  title: {
    fontFamily: fonts.heading,
    fontSize: 28,
    color: '#FFFFFF',
    marginBottom: 6,
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 15,
    color: 'rgba(255,255,255,0.88)',
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: radius.xl,
    padding: 22,
    ...cardShadow,
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.primaryTint,
    borderRadius: radius.md,
    padding: 4,
    marginBottom: 20,
  },
  tab: { flex: 1, paddingVertical: 9, borderRadius: radius.sm, alignItems: 'center' },
  tabActive: { backgroundColor: colors.card, ...cardShadow },
  tabText: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
  tabTextActive: { fontFamily: fonts.body, color: colors.text },
  label: { fontFamily: fonts.body, fontSize: 13, color: colors.textMuted, marginBottom: 7, marginLeft: 2 },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontFamily: fonts.body,
    color: colors.text,
    marginBottom: 16,
  },
  eye: { position: 'absolute', right: 14, top: 0, height: 52, justifyContent: 'center' },
  eyeText: { fontFamily: fonts.body, color: colors.primary, fontSize: 14 },
  forgotWrap: { alignSelf: 'flex-end', marginTop: -6, marginBottom: 18 },
  forgot: { fontFamily: fonts.body, color: colors.primary, fontSize: 13 },
  phoneRow: { flexDirection: 'row', marginBottom: 16 },
  prefix: {
    backgroundColor: colors.primaryTint,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    borderRightWidth: 0,
    borderTopLeftRadius: radius.md,
    borderBottomLeftRadius: radius.md,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  prefixText: { fontFamily: fonts.body, fontSize: 15, color: colors.text },
  phoneInput: { flex: 1, borderTopLeftRadius: 0, borderBottomLeftRadius: 0, marginBottom: 0 },
  button: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { fontFamily: fonts.body, color: colors.onPrimary, fontSize: 16 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginTop: 22, marginBottom: 14 },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.cardBorder },
  dividerText: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, marginHorizontal: 10 },
  registerButton: {
    borderWidth: 2,
    borderColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  registerButtonText: { fontFamily: fonts.body, color: colors.primary, fontSize: 16 },
})
