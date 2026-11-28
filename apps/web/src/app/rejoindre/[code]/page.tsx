import type { Metadata } from 'next'
import Link from 'next/link'
import { PublicShell } from '@/components/public-shell'
import { supabaseAdmin } from '@/lib/admin-guard'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: { absolute: 'Rejoindre un groupe de révision — Cognix' },
  description: 'Un camarade t’invite dans son groupe de révision sur Cognix.',
  robots: { index: false, follow: false },
}

/**
 * Lien d'invitation partagé par le créateur d'un groupe :
 *   https://<site>/rejoindre/ABC234
 * Le bouton ouvre l'appli (schéma kelassi://), qui inscrit l'élève avec le code.
 * Sans l'appli : lien de téléchargement + le code à taper à la main.
 */
export default async function RejoindrePage({ params }: { params: Promise<{ code: string }> }) {
  const { code: raw } = await params
  const code = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)
  const { data: group } = code.length === 6
    ? await supabaseAdmin.from('study_groups').select('name').eq('invite_code', code).maybeSingle()
    : { data: null }

  const appLink = `kelassi://groupes/rejoindre?code=${code}`

  return (
    <PublicShell>
      <section className="mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 text-3xl font-extrabold text-white shadow-xl shadow-blue-600/25">
          {group?.name?.[0]?.toUpperCase() ?? '?'}
        </div>
        {group ? (
          <>
            <p className="text-muted-foreground mt-6 text-sm font-semibold uppercase tracking-wider">Invitation à un groupe de révision</p>
            <h1 className="text-primary mt-2 text-2xl font-extrabold">{group.name}</h1>
            <a
              href={appLink}
              className="mt-8 inline-flex w-full items-center justify-center rounded-full bg-blue-600 px-7 py-4 text-base font-bold text-white shadow-xl shadow-blue-600/25"
            >
              Rejoindre dans l’appli Cognix
            </a>
            <p className="text-muted-foreground mt-6 text-sm leading-relaxed">
              Le bouton ne marche pas ? Ouvre Cognix, va dans <strong>Groupes</strong>, touche
              {' '}<strong>Rejoindre avec un code</strong> et tape :
            </p>
            <p className="mt-3 rounded-xl bg-blue-50 px-6 py-3 font-mono text-2xl font-extrabold tracking-[0.3em] text-blue-700">{code}</p>
            <Link href="/telecharger" className="mt-8 text-sm font-bold text-blue-700 underline">
              Pas encore l’appli ? Télécharge Cognix
            </Link>
          </>
        ) : (
          <>
            <h1 className="text-primary mt-6 text-2xl font-extrabold">Invitation introuvable</h1>
            <p className="text-muted-foreground mt-3 text-sm">Ce lien n’est plus valide : le groupe a peut-être été supprimé. Demande un nouveau lien à ton camarade.</p>
          </>
        )}
      </section>
    </PublicShell>
  )
}
