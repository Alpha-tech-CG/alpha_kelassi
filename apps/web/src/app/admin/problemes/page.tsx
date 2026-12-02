import Link from 'next/link'
import { AlertTriangle, Headphones, CreditCard, Clapperboard, UserX, ChevronRight } from 'lucide-react'
import { supabaseAdmin } from '@/lib/admin-guard'

export const dynamic = 'force-dynamic'

/**
 * « Problèmes » : tout ce qui peut bloquer un élève, réuni en une page —
 * demandes de support ouvertes, paiements échoués, créations Studio échouées,
 * inscriptions inachevées. Protégée par le layout /admin.
 */

const SUCCESS_TX = new Set(['success', 'successful', 'completed', 'paid', 'done'])
const dateTimeFr = (d: string | null) => (d ? new Date(d).toLocaleString('fr-FR') : '—')
const fcfa = (n: number | null) => (n == null ? '—' : `${n.toLocaleString('fr-FR')} FCFA`)

async function namesByIds(ids: (string | null)[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter((v): v is string => !!v))]
  if (!unique.length) return new Map()
  const { data } = await supabaseAdmin.from('users').select('id, full_name, email').in('id', unique)
  return new Map((data ?? []).map((u) => [u.id as string, (u.full_name as string | null) ?? (u.email as string | null) ?? 'Élève']))
}

export default async function AdminProblemsPage() {
  const [supportRes, txRes, jobsRes, incompleteRes] = await Promise.all([
    supabaseAdmin.from('beta_feedback')
      .select('id, user_id, kind, comment, page, app_version, status, created_at')
      .eq('status', 'open').neq('kind', 'rating').order('created_at', { ascending: true }).limit(100),
    supabaseAdmin.from('payment_transactions')
      .select('reference, user_id, product_key, amount, status, failure_reason, created_at')
      .order('created_at', { ascending: false }).limit(80),
    supabaseAdmin.from('media_generation_jobs')
      .select('id, user_id, status, created_at, source')
      .eq('status', 'failed').order('created_at', { ascending: false }).limit(40),
    supabaseAdmin.from('users')
      .select('id, full_name, email, created_at, onboarding_completed')
      .eq('onboarding_completed', false).order('created_at', { ascending: false }).limit(60),
  ])

  const support = (supportRes.data ?? []) as { id: string; user_id: string | null; kind: string; comment: string | null; page: string | null; app_version: string | null; status: string; created_at: string }[]
  const allTx = (txRes.data ?? []) as { reference: string; user_id: string | null; product_key: string; amount: number | null; status: string; failure_reason: string | null; created_at: string }[]
  const failedTx = allTx.filter((t) => !SUCCESS_TX.has((t.status ?? '').toLowerCase())).slice(0, 40)
  const jobs = (jobsRes.data ?? []) as { id: string; user_id: string | null; status: string; created_at: string; source: { title?: string } | null }[]
  const incomplete = (incompleteRes.data ?? []) as { id: string; full_name: string | null; email: string | null; created_at: string }[]

  const names = await namesByIds([
    ...support.map((s) => s.user_id),
    ...failedTx.map((t) => t.user_id),
    ...jobs.map((j) => j.user_id),
  ])
  const nameOf = (uid: string | null) => (uid ? (names.get(uid) ?? 'Élève') : '—')

  const total = support.length + failedTx.length + jobs.length + incomplete.length

  return (
    <div className="px-4 md:px-8 py-6 md:py-8 max-w-5xl">
      <div className="mb-6">
        <h1 className="flex items-center gap-2 text-2xl font-black text-gray-900">
          <AlertTriangle className="h-6 w-6 text-amber-500" strokeWidth={2} /> Problèmes
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          {total === 0 ? 'Rien à signaler — tout est au vert.' : `${total} point(s) à traiter, réunis ici.`}
        </p>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Count Icon={Headphones} n={support.length} label="Support ouvert" tone="blue" />
        <Count Icon={CreditCard} n={failedTx.length} label="Paiements échoués" tone="red" />
        <Count Icon={Clapperboard} n={jobs.length} label="Studio échoué" tone="amber" />
        <Count Icon={UserX} n={incomplete.length} label="Inscriptions inachevées" tone="gray" />
      </div>

      <Block title="Demandes de support ouvertes" Icon={Headphones} empty={support.length === 0} emptyText="Aucune demande en attente.">
        {support.map((s) => (
          <Row key={s.id} uid={s.user_id} name={nameOf(s.user_id)} date={s.created_at}
            text={`${s.kind === 'bug' ? 'Bug' : 'Message'} — ${s.comment ?? '(sans texte)'}`}
            meta={[s.page, s.app_version].filter(Boolean).join(' · ')} />
        ))}
        {support.length > 0 && <Link href="/admin/support" className="mt-2 inline-block text-xs font-semibold text-blue-600 hover:underline">Ouvrir le support →</Link>}
      </Block>

      <Block title="Paiements échoués" Icon={CreditCard} empty={failedTx.length === 0} emptyText="Aucun paiement échoué récent.">
        {failedTx.map((t) => (
          <Row key={t.reference} uid={t.user_id} name={nameOf(t.user_id)} date={t.created_at}
            text={`${t.product_key} · ${fcfa(t.amount)} · ${t.status}`}
            meta={[t.failure_reason, t.reference].filter(Boolean).join(' · ')} />
        ))}
      </Block>

      <Block title="Créations Studio échouées" Icon={Clapperboard} empty={jobs.length === 0} emptyText="Aucune création échouée.">
        {jobs.map((j) => (
          <Row key={j.id} uid={j.user_id} name={nameOf(j.user_id)} date={j.created_at} text={j.source?.title ?? 'Sans titre'} />
        ))}
      </Block>

      <Block title="Inscriptions inachevées (parcours non choisi)" Icon={UserX} empty={incomplete.length === 0} emptyText="Aucune inscription en attente.">
        {incomplete.map((u) => (
          <Row key={u.id} uid={u.id} name={u.full_name ?? u.email ?? 'Sans nom'} date={u.created_at} text="N’a pas terminé le questionnaire d’inscription." />
        ))}
      </Block>
    </div>
  )
}

function Count({ Icon, n, label, tone }: { Icon: typeof Headphones; n: number; label: string; tone: 'blue' | 'red' | 'amber' | 'gray' }) {
  const tones = { blue: 'text-blue-600', red: 'text-red-600', amber: 'text-amber-600', gray: 'text-gray-500' }
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
      <Icon className={`mb-1.5 h-5 w-5 ${tones[tone]}`} strokeWidth={1.75} aria-hidden="true" />
      <p className="text-2xl font-black text-gray-900">{n}</p>
      <p className="text-xs text-gray-500">{label}</p>
    </div>
  )
}

function Block({ title, Icon, empty, emptyText, children }: { title: string; Icon: typeof Headphones; empty: boolean; emptyText: string; children: React.ReactNode }) {
  return (
    <section className="mb-6 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <h2 className="mb-3 flex items-center gap-2 font-black text-gray-900">
        <Icon className="h-4 w-4 text-gray-500" strokeWidth={2} aria-hidden="true" /> {title}
      </h2>
      {empty ? <p className="text-sm text-gray-400">{emptyText}</p> : <div className="divide-y divide-gray-50">{children}</div>}
    </section>
  )
}

function Row({ uid, name, text, meta, date }: { uid: string | null; name: string; text: string; meta?: string; date: string }) {
  return (
    <div className="flex items-start justify-between gap-3 py-2.5 text-sm">
      <div className="min-w-0">
        {uid ? (
          <Link href={`/admin/users/${uid}`} className="font-semibold text-blue-700 hover:underline">{name}</Link>
        ) : (
          <span className="font-semibold text-gray-500">{name}</span>
        )}
        <p className="text-gray-600">{text}</p>
        {meta && <p className="text-xs text-gray-400">{meta}</p>}
      </div>
      <span className="flex flex-shrink-0 items-center gap-1 whitespace-nowrap text-xs text-gray-400">
        {dateTimeFr(date)}
        {uid && <ChevronRight className="h-3.5 w-3.5" />}
      </span>
    </div>
  )
}
