import type { Metadata } from 'next'
import Link from 'next/link'
import { PublicShell } from '@/components/public-shell'

export const metadata: Metadata = {
  title: 'Suppression de compte — Cognix',
  description:
    'Comment demander la suppression de votre compte Cognix et des données associées.',
}

export default function SuppressionComptePage() {
  return (
    <PublicShell>
      <div className="mx-auto max-w-3xl px-5 py-12">
        <div className="rounded-[40px] bg-white p-7 shadow-[0_30px_80px_-40px_rgba(15,27,45,0.25)] sm:p-12">
          <h1 className="mb-2 text-3xl font-bold">Suppression de compte</h1>
          <p className="mb-10 text-sm text-gray-400">
            Application Cognix — éditée par Alpha-Tech (Brazzaville, République du Congo)
          </p>

          <div className="prose prose-gray max-w-none space-y-8 text-sm leading-relaxed">
            <section>
              <p>
                Tu peux demander à tout moment la suppression de ton compte Cognix et des
                données associées. La suppression est <strong>définitive</strong> et{' '}
                <strong>immédiate</strong>.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-semibold">Comment supprimer ton compte</h2>
              <ul className="list-disc space-y-2 pl-6">
                <li>
                  <strong>Depuis l'application mobile</strong> : onglet{' '}
                  <strong>Profil</strong> → section <strong>« Compte &amp; confidentialité »</strong>{' '}
                  → <strong>« Supprimer mon compte »</strong>.
                </li>
                <li>
                  <strong>Depuis le site</strong> : connecte-toi, puis ouvre{' '}
                  <Link href="/compte/supprimer" className="text-blue-600 hover:underline">
                    Supprimer mon compte
                  </Link>
                  .
                </li>
                <li>
                  <strong>Par e-mail</strong> : si tu ne parviens pas à te connecter, écris à{' '}
                  <a href="mailto:info@alphatechcongo.com" className="text-blue-600">
                    info@alphatechcongo.com
                  </a>{' '}
                  depuis l'adresse e-mail de ton compte, en demandant la suppression. Nous
                  traitons la demande sous 30 jours maximum.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-semibold">Données supprimées</h2>
              <p className="mb-2">
                À la suppression du compte, les données suivantes sont effacées définitivement :
              </p>
              <ul className="list-disc space-y-1 pl-6">
                <li>Profil (nom, e-mail / téléphone, niveau scolaire)</li>
                <li>Progression, résultats de quiz et de flashcards</li>
                <li>Conversations avec le tuteur IA</li>
                <li>Appartenance aux groupes et messages associés</li>
              </ul>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-semibold">Données conservées</h2>
              <p>
                Les justificatifs de paiement éventuels sont conservés jusqu'à 5 ans pour
                répondre à nos obligations légales et comptables ; ils sont dissociés de ton
                profil. Aucune autre donnée n'est conservée après la suppression du compte.
              </p>
            </section>

            <section>
              <p className="text-gray-500">
                Pour en savoir plus sur le traitement de tes données, consulte notre{' '}
                <Link href="/confidentialite" className="text-blue-600 hover:underline">
                  politique de confidentialité
                </Link>
                .
              </p>
            </section>
          </div>
        </div>
      </div>
    </PublicShell>
  )
}
