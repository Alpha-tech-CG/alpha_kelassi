import { useEffect, useRef, useState } from 'react'
import { Text as RNText, AppState, AppStateStatus, View, StyleSheet } from 'react-native'
import { Stack, useRouter, useSegments, useRootNavigationState } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import {
  useFonts,
  Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black,
} from '@expo-google-fonts/nunito'
import { Poppins_700Bold, Poppins_800ExtraBold, Poppins_900Black } from '@expo-google-fonts/poppins'
import NetInfo from '@react-native-community/netinfo'
import { supabase } from '../lib/supabase'
import { viderLaFile } from '../lib/outbox'
import { Splash, SPLASH_BG } from '../components/Splash'
import { LockScreen } from '../components/LockScreen'
import { startAppLockTracking, shouldRequireUnlock, clearAppLock } from '../lib/appLock'
import { trackAppOpen } from '../lib/analytics'
import { UpdateGate } from '../components/UpdateGate'
import { syncRemindersFromServer, clearReminders, Notifications } from '../lib/reminders'
import { syncTimetableReminders, clearTimetableReminders } from '../lib/timetable'
import { registerPushOnLogin } from '../lib/pushNotifications'
import { clearRecentSubjects } from '../lib/recentSubjects'
import type { Session } from '@supabase/supabase-js'
import { colors, isDark } from '../lib/theme'

// Police par défaut de toute l'app = Nunito (design final). Les titres passent
// en Poppins via `fonts.heading` dans les styles.
const RNTextAny = RNText as unknown as { defaultProps?: { style?: unknown } }
RNTextAny.defaultProps = RNTextAny.defaultProps || {}
RNTextAny.defaultProps.style = { fontFamily: 'Nunito_700Bold' }

// NOTE : WatermelonDB a été entièrement retiré (dépendances + src/db/ supprimés) :
// son init JSI au démarrage faisait planter l'app, pour aucun écran consommateur.
// L'offline des leçons est assuré par src/lib/lessonCache.ts (expo-file-system :
// texte + images mis en cache en tâche de fond). Un vrai offline-first structuré
// (file de mutations synchronisée) reste à spécifier si besoin.

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black,
    Poppins_700Bold, Poppins_800ExtraBold, Poppins_900Black,
  })
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const [splashDone, setSplashDone] = useState(false) // animation du logo terminée et effacée
  const [locked, setLocked] = useState(false)
  const insets = useSafeAreaInsets()
  const segments = useSegments()
  const router = useRouter()
  const navState = useRootNavigationState()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
    })
    return () => { subscription.unsubscribe() }
  }, [])

  // Verrouillage biométrique/PIN après inactivité (> 5 min en arrière-plan).
  // Entièrement défensif : toute erreur d'API native est avalée, l'app ne
  // doit jamais planter ni bloquer un utilisateur sans biométrie enrôlée.
  useEffect(() => {
    try {
      startAppLockTracking()
    } catch {
      // no-op
    }

    // Vérifie aussi une fois au montage (cold start). Si l'OS a tué le process JS
    // pendant que l'app était en arrière-plan depuis plus de 5 min, aucun événement
    // AppState 'change' n'est émis au relancement (l'app démarre déjà 'active') :
    // sans ce contrôle initial, le verrouillage serait silencieusement contourné.
    shouldRequireUnlock()
      .then((needsUnlock) => {
        if (needsUnlock) setLocked(true)
      })
      .catch(() => {
        // En cas de doute, on ne verrouille pas — on ne bloque jamais l'accès.
      })

    trackAppOpen()

    const onChange = (state: AppStateStatus) => {
      if (state !== 'active') return
      trackAppOpen()
      shouldRequireUnlock()
        .then((needsUnlock) => {
          if (needsUnlock) setLocked(true)
        })
        .catch(() => {
          // En cas de doute, on ne verrouille pas — on ne bloque jamais l'accès.
        })
    }

    let sub: { remove: () => void } | null = null
    try {
      sub = AppState.addEventListener('change', onChange)
    } catch {
      // no-op — API AppState indisponible sur cette plateforme/appareil.
    }
    return () => {
      try { sub?.remove() } catch { /* no-op */ }
    }
  }, [])

  // Drainage automatique de la file d'écriture hors-ligne (outbox) : au démarrage
  // si l'appareil est en ligne, puis à chaque retour de connexion (hors-ligne ->
  // en ligne). Entièrement défensif : viderLaFile() est un no-op sans session ni
  // réseau, donc on ne bloque ni ne fait planter quoi que ce soit.
  useEffect(() => {
    let precedent: boolean | null = null
    const drain = () => {
      viderLaFile().catch(() => {
        // no-op — les actions restent en file pour la prochaine occasion.
      })
    }
    const unsubscribe = NetInfo.addEventListener((state) => {
      const online = state.isConnected ?? false
      if (online && precedent === false) drain() // transition hors-ligne -> en ligne
      precedent = online
    })
    NetInfo.fetch()
      .then((state) => {
        if (state.isConnected) drain()
      })
      .catch(() => {
        // no-op
      })
    return () => {
      try {
        unsubscribe()
      } catch {
        // no-op
      }
    }
  }, [])

  // Rappels de révision (notifications locales) : reprogrammés à la connexion
  // et à chaque retour au premier plan, effacés à la déconnexion.
  const userId = session?.user.id ?? null
  useEffect(() => {
    if (!ready) return
    if (!userId) { clearReminders(); clearTimetableReminders(); clearRecentSubjects(); return }
    syncRemindersFromServer()
    syncTimetableReminders()
    // Notifications push (messages de groupe, corrections prêtes) : autorisation demandée une fois.
    registerPushOnLogin()
    let sub: { remove: () => void } | null = null
    try {
      sub = AppState.addEventListener('change', (state) => {
        if (state === 'active') { syncRemindersFromServer(); syncTimetableReminders() }
      })
    } catch { /* no-op */ }
    return () => { try { sub?.remove() } catch { /* no-op */ } }
  }, [ready, userId])

  // Toucher une notification ouvre l'écran concerné (planning, emploi du temps,
  // groupe, correction), y compris quand l'appli était fermée.
  const lastResponse = Notifications.useLastNotificationResponse()
  const handledResponse = useRef<string | null>(null)
  useEffect(() => {
    if (!navState?.key || !session || !lastResponse) return
    const id = lastResponse.notification.request.identifier
    if (handledResponse.current === id) return
    handledResponse.current = id
    const url = (lastResponse.notification.request.content.data as { url?: string } | null)?.url
    if (url && /^\/(planning|emploi-du-temps|groupes|correction)(\/[\w-]+)?$/.test(url)) router.push(url as any)
  }, [lastResponse, navState?.key, session, router])

  function handleUnlock() {
    setLocked(false)
    clearAppLock().catch(() => { /* no-op */ })
  }

  // Redirection selon l'état d'auth — UNIQUEMENT une fois la session connue ET le
  // navigateur racine monté (navState?.key). Sans ce garde, router.replace() était
  // appelé avant le montage du Stack → crash "Attempted to navigate before
  // mounting the Root Layout component".
  useEffect(() => {
    if (!ready || !navState?.key) return

    const inAuth = segments[0] === '(auth)'

    if (!session && !inAuth) {
      router.replace('/(auth)/login')
      return
    }
    if (session && inAuth) {
      supabase.from('users').select('onboarding_completed').eq('id', session.user.id).single()
        .then(({ data }) => {
          router.replace(data?.onboarding_completed ? '/(tabs)' : ('/onboarding' as any))
        })
    }
  }, [ready, navState?.key, session, segments, router])

  // Session RESTAURÉE (appli rouverte) : le contrôle ci-dessus ne joue qu'en sortant
  // des écrans de connexion. Un élève qui avait quitté l'appli pendant le choix des
  // matières arrivait donc directement sur les onglets, inscription non terminée.
  // Depuis la migration 090, la base ne lui montre alors que les NOMS des matières :
  // 0 chapitre partout. On le renvoie finir son parcours (une fois par compte).
  const onboardingChecked = useRef<string | null>(null)
  useEffect(() => {
    if (!ready || !navState?.key || !session) return
    const first = segments[0] as string | undefined
    if (first === '(auth)' || first === 'onboarding') return
    if (onboardingChecked.current === session.user.id) return
    onboardingChecked.current = session.user.id
    supabase.from('users').select('role, onboarding_completed').eq('id', session.user.id).single()
      .then(({ data }) => {
        // Hors ligne ou erreur : `data` est null, on ne bloque personne.
        if (data?.role === 'student' && data.onboarding_completed === false) {
          router.replace('/onboarding' as any)
        }
      })
  }, [ready, navState?.key, session, segments, router])

  const appReady = fontsLoaded && ready

  // Le splash animé reste monté par-dessus l'appli pendant que celle-ci démarre
  // (polices, session, redirection) : il ne s'efface qu'une fois les deux prêts.
  return (
    <>
      {appReady ? (
        <>
        {/* Transitions animées entre les écrans : glissement latéral, fondu pour les
            écrans de passage (connexion, choix du parcours). */}
        {/* Android edge-to-edge : chaque écran garde ses boutons du bas au-dessus
            de la barre de navigation du système. Les onglets gèrent eux-mêmes
            cet espace (barre d'onglets plus haute), d'où l'exception (tabs). */}
        <Stack
          screenOptions={({ route }) => ({
            headerShown: false,
            animation: 'slide_from_right',
            animationDuration: 280,
            // (tabs) : fond du thème obligatoire, sinon le blanc par défaut de la
            // navigation apparaît dans les coins arrondis de la barre d'onglets
            // (taches blanches en mode sombre).
            contentStyle: route.name === '(tabs)'
              ? { backgroundColor: colors.background }
              : { paddingBottom: insets.bottom, backgroundColor: colors.card },
          })}
        >
          <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
          <Stack.Screen name="cours/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="examens/[id]" options={{ headerShown: true, title: '' }} />
          {/* L'écran a son propre en-tête (bouton retour + compteur) */}
          <Stack.Screen name="flashcards/index" options={{ headerShown: false }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }} />
        </Stack>
        <StatusBar style={splashDone && !isDark ? 'dark' : 'light'} backgroundColor={splashDone ? colors.background : SPLASH_BG} />
        {/* Verrouillage biométrique/PIN : overlay plein écran par-dessus la
            navigation existante, affiché seulement quand un déverrouillage est
            requis (retour au premier plan après > 5 min en arrière-plan). */}
        {locked && session ? (
          <View style={StyleSheet.absoluteFill}>
            <LockScreen onUnlock={handleUnlock} />
          </View>
        ) : null}
        </>
      ) : null}
      {!splashDone ? (
        <View style={StyleSheet.absoluteFill}>
          <Splash ready={appReady} onDone={() => setSplashDone(true)} />
        </View>
      ) : null}
      {/* Mise à jour OTA appliquée dès l'ouverture (par-dessus tout, splash compris). */}
      <UpdateGate />
    </>
  )
}
