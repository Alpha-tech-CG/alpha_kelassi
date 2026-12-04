'use client'

import React, { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Logo } from '@/components/brand/logo'

type Tab = 'email' | 'phone'

// Fournisseurs désactivés dans Supabase Auth (pas de Twilio, pas d'OAuth Google) :
// les afficher menait tout droit à « Unsupported phone provider ». À rallumer
// une fois configurés dans le dashboard.
const SMS_ENABLED = false
const GOOGLE_ENABLED = false

export default function LoginPage(): React.JSX.Element {
  const supabase = createClient()
  const router = useRouter()
  const [tab, setTab] = useState<Tab>('email')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // Retour du lien de confirmation d'e-mail (/auth/callback) ou d'un lien ouvert
  // depuis l'app : on dit à l'élève où il en est au lieu d'un écran muet.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('confirmed') === '1') {
      setNotice('Ton e-mail est confirmé Connecte-toi ici ou dans l’app Cognix.')
    } else if (params.get('error') === 'auth_callback_error') {
      setError('Ce lien a expiré ou a été ouvert sur un autre appareil. Si tu as déjà cliqué dessus, ton e-mail est confirmé : connecte-toi.')
    }
  }, [])

  async function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const json = await res.json()
      if (!res.ok && json.error?.code === 'EMAIL_NOT_CONFIRMED') {
        router.push(`/confirmer?email=${encodeURIComponent(email.trim().toLowerCase())}`)
        return
      }
      if (!res.ok) setError(json.error?.message ?? 'Une erreur est survenue.')
      else {
        router.push(json.data.redirectTo)
        router.refresh()
      }
    } catch {
      setError('Une erreur est survenue.')
    }
    setLoading(false)
  }

  async function handleGoogleLogin() {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${location.origin}/auth/callback` },
    })
  }

  async function handlePhoneLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone.startsWith('+') ? phone : `+242${phone}` }),
      })
      const json = await res.json()
      if (!res.ok) setError(json.error?.message ?? 'Une erreur est survenue.')
      else router.push(`/verify-otp?phone=${encodeURIComponent(phone)}`)
    } catch {
      setError('Une erreur est survenue.')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-cx-paper via-white to-[#BFD9FB] px-4 py-10">
      <div className="w-full max-w-md">

        {/* Logo */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2">
            <Logo size="lg" />
          </Link>
        </div>

        {/* Card */}
        <div className="bg-white rounded-[40px] shadow-[0_30px_80px_-40px_rgba(15,27,45,0.35)] p-8">
          <h1 className="text-2xl font-black text-gray-900 mb-1 text-center">Bon retour !</h1>
          <p className="text-sm text-gray-400 text-center mb-7">Connecte-toi pour continuer à réviser</p>

          {notice && (
            <div className="mb-5 p-3 bg-green-50 border border-green-100 text-green-700 rounded-xl text-sm">
              {notice}
            </div>
          )}

          {/* Tabs */}
          {SMS_ENABLED && (
          <div className="flex rounded-2xl bg-gray-100 p-1 mb-6">
            {(['email', 'phone'] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => { setTab(t); setError(null) }}
                className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${
                  tab === t ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {t === 'email' ? 'Email' : 'SMS'}
              </button>
            ))}
          </div>
          )}

          {error && (
            <div className="mb-5 p-3 bg-red-50 border border-red-100 text-red-700 rounded-xl text-sm">
              {error}
            </div>
          )}

          {tab === 'email' ? (
            <form onSubmit={handleEmailLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Adresse email</label>
                <input
                  type="email"
                  placeholder="ton@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Mot de passe</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Ton mot de passe"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-sm"
                  >
                    {showPassword ? 'Cacher' : 'Voir'}
                  </button>
                </div>
                <div className="text-right mt-1.5">
                  <Link href={"/forgot-password" as never} className="text-xs text-blue-600 hover:underline font-medium">
                    Mot de passe oublié ?
                  </Link>
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-blue-600 text-white rounded-2xl font-bold text-sm hover:bg-blue-700 disabled:opacity-50 transition-colors mt-2"
              >
                {loading ? 'Connexion…' : 'Se connecter →'}
              </button>
            </form>
          ) : (
            <form onSubmit={handlePhoneLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Numéro de téléphone</label>
                <div className="flex">
                  <span className="px-4 py-3 bg-gray-100 border border-gray-200 border-r-0 rounded-l-xl text-gray-600 text-sm font-medium">
                    🇨🇬 +242
                  </span>
                  <input
                    type="tel"
                    placeholder="06 XXX XX XX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                    className="flex-1 px-4 py-3 border border-gray-200 rounded-r-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-blue-600 text-white rounded-2xl font-bold text-sm hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {loading ? 'Envoi SMS…' : 'Recevoir le code SMS →'}
              </button>
            </form>
          )}

          {GOOGLE_ENABLED && (<>
          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-100" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-3 bg-white text-gray-400 font-medium">ou continuer avec</span>
            </div>
          </div>

          {/* Google */}
          <button
            onClick={handleGoogleLogin}
            className="w-full py-3 border border-gray-200 rounded-2xl font-semibold text-gray-700 hover:bg-gray-50 hover:border-gray-300 flex items-center justify-center gap-3 text-sm transition-all"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continuer avec Google
          </button>
          </>)}

          {/* Création de compte : un vrai bouton (le petit lien gris passait inaperçu). */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-100" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-3 bg-white text-gray-500 font-medium">Nouveau sur Cognix ?</span>
            </div>
          </div>
          <Link
            href="/register"
            className="block w-full py-3.5 text-center border-2 border-blue-600 text-blue-600 rounded-2xl font-bold text-sm hover:bg-blue-50 transition-colors"
          >
            Créer un compte gratuit
          </Link>
        </div>
      </div>
    </div>
  )
}
