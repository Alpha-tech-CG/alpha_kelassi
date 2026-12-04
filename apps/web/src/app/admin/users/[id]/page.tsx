import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Flame, Star, Award, BookOpen, Activity, MessageSquare, AlertTriangle, Clapperboard } from 'lucide-react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { LEVEL_META, PLAN_META, normalizePlan } from '@alpha-kelassi/types'
import { supabaseAdmin } from '@/lib/admin-guard'
import { accountState, isSignupIncomplete, type AuthUserLike } from '@/lib/account-admin'
import { isUuid } from '@/lib/query-validation'

export const dynamic = 'force-dynamic'

/**
 * Fiche élève — ce que fait l'élève (apprentissage + fil d'activité) et ses
 * problèmes éventuels. La GESTION (formule, bannissement, classe) reste dans le
 * dialogue « Gérer » de la liste ; ici c'est une vue de suivi, en lecture.
 * Protégée par le layout /admin (liste blanche + rôle admin).
 */

const SUCCESS_TX = new Set(['success', 'successful', 'completed', 'paid', 'done'])

// Libellés lisibles pour les événements les plus fréquents ; sinon le nom brut.
const EVENT_LABEL: Record<string, string> = {
  app_open: 'A ouvert l’app',
  page_view: 'A consulté une page',
  lesson_view: 'A ouvert une leçon',
  lesson_done: 'A terminé une leçon',
  quiz_start: 'A commencé un quiz',
  quiz_done: 'A terminé un quiz',
  flashcards_open: 'A révisé des flashcards',
  exam_start: 'A commencé une épreuve',
  ai_question: 'A posé une question à Cognix IA',
  web_vital: 'Mesure de vitesse',
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.round(diff / 60000)
  if (m < 1) return 'à l’instant'
  if (m < 60) return `il y a ${m} min`
  const h = Math.round(m / 60)
  if (h < 24) return `il y a ${h} h`
  const d = Math.round(h / 24)
  return `il y a ${d} j`
}

const dateTimeFr = (d: string | null) => (d ? new Date(d).toLocaleString('fr-FR') : '—')
const fcfa = (n: number | null) => (n == null ? '—' : `${n.toLocaleString('fr-FR')} FCFA`)

export default async function AdminUserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!isUuid(id)) notFound()

  const { data: profile } = await supabaseAdmin
    .from('users')
    .select('id, full_name, email, phone, role, plan, study_level_pref, track_type, onboarding_completed, created_at, xp')
    .eq('id', id)
    .maybeSingle()
  if (!profile) notFound()
  const u = profile as {
    id: string; full_name: string | null; email: string | null; phone: string | null; role: string
    plan: string | null; study_level_pref: string | null; track_type: string | null
    onboarding_completed: boolean | null; created_at: string; xp: number | null
  }

  // app_events n'est pas dans les types générés : client non typé pour cette table.
  const sbAny = supabaseAdmin as unknown as SupabaseClient
  const [auth, lessonsDone, progressRows, badges, events, feedback, txs, jobs] = await Promise.all([
    supabaseAdmin.auth.admin.getUserById(id),
    supabaseAdmin.from('lesson_progress').select('lesson_id', { count: 'exact', head: true }).eq('user_id', id).eq('completed', true),
    supabaseAdmin.from('user_progress').select('streak_days, score_avg, subjects(name)').eq('user_id', id),
    supabaseAdmin.from('user_badges').select('badge_code', { count: 'exact', head: true }).eq('user_id', id),
    sbAny.from('app_events').select('name, platform, props, created_at').eq('user_id', id).order('created_at', { ascending: false }).limit(40),
    supabaseAdmin.from('beta_feedback').select('id, kind, rating, comment, page, status, created_at').eq('user_id', id).order('created_at', { ascending: false }).limit(15),
    supabaseAdmin.from('payment_transactions').select('reference, product_key, amount, status, failure_reason, created_at').eq('user_id', id).order('created_at', { ascending: false }).limit(8),
    supabaseAdmin.from('media_generation_jobs').select('id, status, created_at, options, source').eq('user_id', id).eq('status', 'failed').order('created_at', { ascending: false }).limit(8),
  ])

  const account = accountState(auth.data?.user as AuthUserLike | undefined)
  const incomplete = isSignupIncomplete(account, u.onboarding_completed ?? null)
  const plan = normalizePlan(u.plan)
  const planLabel = u.role === 'admin' ? 'Admin · accès complet' : PLAN_META[plan].label
  const levelLabel = u.study_level_pref && u.study_level_pref in LEVEL_META
    ? LEVEL_META[u.study_level_pref as keyof typeof LEVEL_META].label
    : u.study_level_pref ?? 'aucune'

  const progress = (progressRows.data ?? []) as unknown as { streak_days: number | null; score_avg: number | null; subjects: { name: string } | { name: string }[] | null }[]
  const subjName = (s: { name: string } | { name: string }[] | null) => (Array.isArray(s) ? s[0]?.name : s?.name) ?? 'Matière'
  const streak = Math.max(0, ...progress.map((p) => p.streak_days ?? 0))
  const evts = (events.data ?? []) as { name: string; platform: string | null; props: Record<string, unknown> | null; created_at: string }[]
  const fb = (feedback.data ?? []) as { id: string; kind: string; rating: number | null; comment: string | null; page: string | null; status: string; created_at: string }[]
  const transactions = (txs.data ?? []) as { reference: string; product_key: string; amount: number | null; status: string; failure_reason: string | null; created_at: string }[]
  const failedJobs = (jobs.data ?? []) as { id: string; status: string; created_at: string; source: { title?: string } | null }[]
  const failedTx = transactions.filter((t) => !SUCCESS_TX.has((t.status ?? '').toLowerCase()))

  const hasProblems = incomplete || account.banned || failedTx.length > 0 || failedJobs.length > 0
    || fb.some((f) => f.kind !== 'rating' && f.status === 'open')

  return (
    <div className="px-4 md:px-8 py-6 md:py-8 max-w-5xl">
      <Link href="/admin/users" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:underline">
        <ArrowLeft className="h-4 w-4" /> Tous les utilisateurs
      </Link>

      {/* En-tête identité */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-2xl font-black text-blue-600">
            {(u.full_name ?? u.email ?? '?')[0]?.toUpperCase()}
          </div>
          <div>
            <h1 className="text-2xl font-black text-gray-900">{u.full_name ?? <span className="italic text-gray-400">Sans nom</span>}</h1>
            <p className="text-sm text-gray-500">{u.email ?? u.phone ?? '—'}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge>{u.role === 'admin' ? 'Admin' : 'Élève'}</Badge>
              <Badge tone="blue">{levelLabel}</Badge>
              <Badge tone="blue">{planLabel}</Badge>
              {account.banned && <Badge tone="red">Banni</Badge>}
              {incomplete && <Badge tone="amber">Inscription inachevée</Badge>}
            </div>
          </div>
        </div>
        <div className="text-right text-xs text-gray-500">
          <p>Inscrit le {dateTimeFr(u.created_at)}</p>
          <p>Dernière connexion : {dateTimeFr(account.last_sign_in_at)}</p>
          <Link href="/admin/users" className="mt-2 inline-block rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-gray-700">
            Gérer (formule, classe, compte)
          </Link>
        </div>
      </div>

      {/* Apprentissage */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat Icon={BookOpen} value={String(lessonsDone.count ?? 0)} label="Leçons terminées" />
        <Stat Icon={Flame} value={String(streak)} label="Jours de série" />
        <Stat Icon={Star} value={(u.xp ?? 0).toLocaleString('fr-FR')} label="XP" />
        <Stat Icon={Award} value={String(badges.count ?? 0)} label="Badges" />
      </div>

      {progress.length > 0 && (
        <Section title="Progression par matière" Icon={BookOpen}>
          <div className="divide-y divide-gray-50">
            {progress.map((p, i) => (
              <div key={i} className="flex items-center justify-between py-2 text-sm">
                <span className="text-gray-700">{subjName(p.subjects)}</span>
                <span className="flex items-center gap-3 text-gray-500">
                  <span>{Math.round((p.score_avg ?? 0) * 100)}%</span>
                  <span className="text-xs text-orange-500">{p.streak_days ?? 0} j</span>
                </span>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* Problèmes */}
      {hasProblems && (
        <Section title="Problèmes" Icon={AlertTriangle} tone="amber">
          <ul className="space-y-2 text-sm">
            {account.banned && <li className="text-red-700">• Compte banni{account.banned_until ? ` jusqu’au ${dateTimeFr(account.banned_until)}` : ''}.</li>}
            {incomplete && <li className="text-amber-800">• Inscription inachevée : {!account.email_confirmed ? 'e-mail non confirmé' : 'parcours non choisi'}.</li>}
            {failedTx.map((t) => (
              <li key={t.reference} className="text-amber-800">
                • Paiement échoué · {t.product_key} · {fcfa(t.amount)} · {dateTimeFr(t.created_at)}{t.failure_reason ? ` — ${t.failure_reason}` : ''}
              </li>
            ))}
            {failedJobs.map((j) => (
              <li key={j.id} className="text-amber-800 flex items-center gap-1.5">
                <Clapperboard className="h-3.5 w-3.5" /> Création Studio échouée · {j.source?.title ?? 'Sans titre'} · {dateTimeFr(j.created_at)}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {/* Fil d'activité */}
      <Section title="Fil d’activité" Icon={Activity}>
        {evts.length === 0 ? (
          <p className="text-sm text-gray-400">Aucune activité enregistrée pour cet élève.</p>
        ) : (
          <ul className="space-y-1.5">
            {evts.map((e, i) => (
              <li key={i} className="flex items-center justify-between gap-3 text-sm">
                <span className="min-w-0 text-gray-700">
                  {EVENT_LABEL[e.name] ?? e.name}
                  {e.props && Object.keys(e.props).length > 0 && (
                    <span className="ml-1 text-xs text-gray-400">{summarizeProps(e.props)}</span>
                  )}
                </span>
                <span className="flex flex-shrink-0 items-center gap-2 text-xs text-gray-400">
                  {e.platform && <span className="rounded bg-gray-100 px-1.5 py-0.5">{e.platform}</span>}
                  {timeAgo(e.created_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {/* Support / avis */}
      {fb.length > 0 && (
        <Section title="Support & avis" Icon={MessageSquare}>
          <ul className="space-y-2 text-sm">
            {fb.map((f) => (
              <li key={f.id} className="border-b border-gray-50 pb-2 last:border-0">
                <span className="font-semibold text-gray-700">
                  {f.kind === 'rating' ? `Avis ${f.rating ?? '—'}/5` : f.kind === 'bug' ? 'Bug signalé' : 'Message'}
                </span>
                <span className="ml-2 text-xs text-gray-400">{dateTimeFr(f.created_at)} · {f.status}</span>
                {f.comment && <p className="mt-0.5 text-gray-600">{f.comment}</p>}
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  )
}

/* ── Petits composants de présentation ───────────────────────────────────── */
function Badge({ children, tone = 'gray' }: { children: React.ReactNode; tone?: 'gray' | 'blue' | 'red' | 'amber' }) {
  const tones = {
    gray: 'bg-gray-100 text-gray-700', blue: 'bg-blue-50 text-blue-700',
    red: 'bg-red-100 text-red-700', amber: 'bg-amber-100 text-amber-800',
  }
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${tones[tone]}`}>{children}</span>
}

function Stat({ Icon, value, label }: { Icon: typeof BookOpen; value: string; label: string }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4 text-center shadow-sm">
      <Icon className="mx-auto mb-1.5 h-5 w-5 text-blue-600" strokeWidth={1.75} aria-hidden="true" />
      <p className="text-xl font-black text-gray-900">{value}</p>
      <p className="text-[10px] font-bold uppercase tracking-wide text-gray-400">{label}</p>
    </div>
  )
}

function Section({ title, Icon, tone, children }: { title: string; Icon: typeof BookOpen; tone?: 'amber'; children: React.ReactNode }) {
  return (
    <section className={`mb-6 rounded-2xl border bg-white p-5 shadow-sm ${tone === 'amber' ? 'border-amber-200' : 'border-gray-100'}`}>
      <h2 className="mb-3 flex items-center gap-2 font-black text-gray-900">
        <Icon className={`h-4 w-4 ${tone === 'amber' ? 'text-amber-600' : 'text-blue-600'}`} strokeWidth={2} aria-hidden="true" />
        {title}
      </h2>
      {children}
    </section>
  )
}

function summarizeProps(props: Record<string, unknown>): string {
  const parts: string[] = []
  for (const [k, v] of Object.entries(props)) {
    if (k === 'device_id' || v == null || typeof v === 'object') continue
    parts.push(`${k}: ${String(v)}`)
    if (parts.length >= 3) break
  }
  return parts.length ? `(${parts.join(', ')})` : ''
}
