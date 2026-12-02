import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { SignOutButton } from '@/components/sign-out-button'
import { PLAN_META, normalizePlan } from '@alpha-kelassi/types'
import {
  TrendingUp, Sparkles, CalendarClock, Crown, ShieldCheck, FileText,
  Lock, Trash2, ChevronRight, Flame, Star, Award, type LucideIcon,
} from 'lucide-react'

export const metadata = { title: 'Profil — Cognix' }

/**
 * Pôle « Profil » du web, calqué sur l'onglet Profil de l'app mobile :
 * les stats de l'élève, puis le suivi (progression, analyse, planning), la
 * formule, et enfin le compte (sécurité, mentions légales, suppression).
 * Regroupe ici les pages qui étaient éparpillées dans la barre latérale.
 */

const LEVEL_LABEL: Record<string, string> = {
  cepe: 'CEPE', bepc: 'BEPC', bac_bg: 'BAC BG', bac_a: 'BAC A', bac_c: 'BAC C',
  bac_d: 'BAC D', bac_e: 'BAC E', bac_f3: 'BAC F3', bac_g2: 'BAC G2',
  bac_g3: 'BAC G3', bac_h: 'BAC H', bac_r: 'BAC R',
}

interface Row {
  href: string
  label: string
  sub: string
  Icon: LucideIcon
  danger?: boolean
}

export default async function ProfilPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: profile }, { data: prog }, { count: badges }] = await Promise.all([
    supabase.from('users').select('full_name, xp, plan, role, study_level_pref').eq('id', user.id).single(),
    supabase.from('user_progress').select('streak_days').eq('user_id', user.id),
    supabase.from('user_badges').select('badge_code', { count: 'exact', head: true }).eq('user_id', user.id),
  ])

  const name = profile?.full_name?.split(' ')[0] ?? 'Élève'
  const xp = (profile as { xp?: number } | null)?.xp ?? 0
  const streak = Math.max(0, ...((prog ?? []) as { streak_days: number }[]).map((p) => p.streak_days))
  const level = (profile as { study_level_pref?: string | null } | null)?.study_level_pref ?? null
  const isAdmin = profile?.role === 'admin'
  const plan = normalizePlan(profile?.plan)
  const planLabel = isAdmin ? 'Admin · accès complet' : PLAN_META[plan].label
  const gameLevel = Math.max(1, Math.floor(xp / 100) + 1)

  const stats = [
    { v: String(streak), l: 'Jours série', Icon: Flame },
    { v: xp >= 1000 ? (xp / 1000).toFixed(1) + 'k' : String(xp), l: 'XP Total', Icon: Star },
    { v: String(badges ?? 0), l: 'Badges', Icon: Award },
  ]

  const suivi: Row[] = [
    { href: '/progression', label: 'Ma progression', sub: 'Avancement par matière et séries de révision', Icon: TrendingUp },
    { href: '/analyse', label: 'Mon analyse', sub: 'Erreurs, points faibles et recommandations', Icon: Sparkles },
    { href: '/planning', label: 'Planning', sub: 'Cours à l’école et révisions à la maison', Icon: CalendarClock },
  ]

  const compte: Row[] = [
    { href: '/billing', label: plan !== 'free' || isAdmin ? `Ma formule : ${planLabel}` : 'Découvrir les formules', sub: 'Starter, Pro, Pro Max — gère ton abonnement', Icon: Crown },
    { href: '/compte/securite', label: 'Sécurité', sub: 'Mot de passe et double authentification', Icon: ShieldCheck },
    { href: '/cgu', label: 'Conditions d’utilisation', sub: 'Les règles du service', Icon: FileText },
    { href: '/confidentialite', label: 'Confidentialité', sub: 'Comment tes données sont protégées', Icon: Lock },
    { href: '/compte/supprimer', label: 'Supprimer mon compte', sub: 'Efface définitivement toutes tes données', Icon: Trash2, danger: true },
  ]

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      {/* En-tête : avatar + classe + formule, dans le bleu Cognix comme le mobile */}
      <div className="relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-blue-700 to-[#0F1B2D] px-8 py-10 text-center shadow-xl">
        <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-3xl border-4 border-white/70 bg-white/15 text-4xl font-black text-white">
          {name[0]?.toUpperCase() ?? '?'}
        </div>
        <h1 className="text-2xl font-black text-white">{name}</h1>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <span className="rounded-full bg-white/20 px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-white">
            Élève{level ? ` · ${LEVEL_LABEL[level] ?? level}` : ''} · Niveau {gameLevel}
          </span>
          <span className="rounded-full bg-white/20 px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-white">
            Formule {planLabel}
          </span>
        </div>
      </div>

      {/* Stats */}
      <div className="mb-8 grid grid-cols-3 gap-3">
        {stats.map((s) => (
          <div key={s.l} className="rounded-2xl border border-gray-100 bg-white p-4 text-center shadow-sm">
            <s.Icon className="mx-auto mb-1.5 h-5 w-5 text-blue-600" strokeWidth={1.75} aria-hidden="true" />
            <p className="text-lg font-black text-gray-900">{s.v}</p>
            <p className="text-[10px] font-bold uppercase tracking-wide text-gray-400">{s.l}</p>
          </div>
        ))}
      </div>

      <Section title="Mon suivi" rows={suivi} />
      <Section title="Compte & confidentialité" rows={compte} />

      <SignOutButton className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white py-3.5 text-sm font-bold text-red-600 transition-colors hover:bg-red-50" />
    </div>
  )
}

function Section({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <div className="mb-8">
      <h2 className="mb-3 px-1 text-sm font-black uppercase tracking-wider text-gray-400">{title}</h2>
      <div className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        {rows.map((r) => (
          <Link key={r.href} href={r.href} className="flex items-center gap-4 p-4 transition-colors hover:bg-gray-50">
            <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${r.danger ? 'bg-red-50' : 'bg-blue-50'}`}>
              <r.Icon className={`h-5 w-5 ${r.danger ? 'text-red-600' : 'text-blue-600'}`} strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className={`text-sm font-bold ${r.danger ? 'text-red-600' : 'text-gray-900'}`}>{r.label}</p>
              <p className="mt-0.5 text-xs text-gray-400">{r.sub}</p>
            </div>
            <ChevronRight className="h-4 w-4 flex-shrink-0 text-gray-300" aria-hidden="true" />
          </Link>
        ))}
      </div>
    </div>
  )
}
