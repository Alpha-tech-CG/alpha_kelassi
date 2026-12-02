'use client'

import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, BarChart, Bar,
} from 'recharts'
import { PLAN_META, normalizePlan } from '@alpha-kelassi/types'

/**
 * Graphes de la vue d'ensemble admin (Recharts). Composant client : il reçoit
 * les données déjà chargées côté serveur (admin_app_stats, migration 069) et ne
 * fait aucune requête lui-même.
 */

interface Props {
  series: { day: string; signups: number; active: number }[]
  platforms: Record<string, number>
  payingByPlan: Record<string, number>
}

const BLUE = '#2563eb'
const SKY = '#0ea5e9'
const PIE_COLORS = ['#2563eb', '#0ea5e9', '#f59e0b', '#10b981', '#8b5cf6']
const PLATFORM_LABEL: Record<string, string> = { web: 'Site web', ios: 'iPhone', android: 'Android' }

const dayLabel = (d: string) =>
  new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 md:p-6">
      <h2 className="font-bold text-gray-900">{title}</h2>
      {subtitle && <p className="text-xs text-gray-400 mt-0.5 mb-3">{subtitle}</p>}
      {children}
    </section>
  )
}

const Empty = ({ children }: { children: React.ReactNode }) => (
  <div className="flex h-64 items-center justify-center text-sm text-gray-400">{children}</div>
)

const tooltipStyle = {
  contentStyle: { borderRadius: 12, border: '1px solid #e5e7eb', fontSize: 12 },
  labelStyle: { fontWeight: 700, color: '#111827' },
}

export function OverviewCharts({ series, platforms, payingByPlan }: Props) {
  const hasSeries = series.some((s) => s.signups > 0 || s.active > 0)
  const platformData = Object.entries(platforms)
    .map(([k, v]) => ({ name: PLATFORM_LABEL[k] ?? k, value: v }))
    .sort((a, b) => b.value - a.value)
  const planData = Object.entries(payingByPlan)
    .map(([plan, n]) => ({ name: PLAN_META[normalizePlan(plan)]?.label ?? plan, value: n }))
    .sort((a, b) => b.value - a.value)

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Inscriptions & activité dans le temps */}
      <Card title="Inscriptions et activité" subtitle="Par jour, sur 30 jours">
        {!hasSeries ? <Empty>Pas encore d’activité enregistrée.</Empty> : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="gSignups" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={BLUE} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={BLUE} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gActive" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={SKY} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={SKY} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="day" tickFormatter={dayLabel} tick={{ fontSize: 11, fill: '#94a3b8' }} minTickGap={28} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={34} />
                <Tooltip {...tooltipStyle} labelFormatter={(d) => dayLabel(String(d))}
                  formatter={(v: number, n) => [v, n === 'signups' ? 'Inscriptions' : 'Élèves actifs']} />
                <Area type="monotone" dataKey="active" name="active" stroke={SKY} strokeWidth={2} fill="url(#gActive)" />
                <Area type="monotone" dataKey="signups" name="signups" stroke={BLUE} strokeWidth={2} fill="url(#gSignups)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
        <Legend2 items={[{ c: BLUE, l: 'Inscriptions' }, { c: SKY, l: 'Élèves actifs' }]} />
      </Card>

      {/* Plateformes */}
      <Card title="Plateformes" subtitle="Appareils ou comptes distincts (30 jours)">
        {platformData.length === 0 ? <Empty>Aucun événement reçu.</Empty> : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={platformData} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="80%" paddingAngle={2}>
                  {platformData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip {...tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
        <Legend2 items={platformData.map((d, i) => ({ c: PIE_COLORS[i % PIE_COLORS.length]!, l: `${d.name} (${d.value})` }))} />
      </Card>

      {/* Abonnés par formule */}
      <Card title="Abonnés payants par formule" subtitle="Abonnements en cours de validité">
        {planData.length === 0 ? <Empty>Aucun abonné payant pour l’instant.</Empty> : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={planData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={34} />
                <Tooltip {...tooltipStyle} cursor={{ fill: '#f8fafc' }} formatter={(v: number) => [v, 'Abonnés']} />
                <Bar dataKey="value" fill={BLUE} radius={[6, 6, 0, 0]} maxBarSize={64} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>
    </div>
  )
}

function Legend2({ items }: { items: { c: string; l: string }[] }) {
  if (items.length === 0) return null
  return (
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
      {items.map((it) => (
        <span key={it.l} className="flex items-center gap-1.5 text-xs text-gray-500">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: it.c }} /> {it.l}
        </span>
      ))}
    </div>
  )
}
