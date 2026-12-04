# CLAUDE.md

Cognix (dépôt alpha-kelassi) : application de révision des examens d'État du
Congo-Brazzaville, du CEPE au baccalauréat. Web + console admin (Next.js) et
application mobile (Expo).

## Commandes

- Installer : `pnpm install`
- Tests d'un paquet : `pnpm --filter @alpha-kelassi/web test` (ou `@alpha-kelassi/types`)
- Un fichier de test web : `node --import ./test/register.mjs --test test/<fichier>.test.ts` (depuis `apps/web`)
- Type-check : `pnpm --filter @alpha-kelassi/web type-check`
- Lint : `pnpm --filter @alpha-kelassi/web lint`
- `next dev` / `next build` peuvent manquer de mémoire sur le poste de dev : « Compiled successfully » suffit.

## Stack

- Turborepo pnpm : `apps/web` (Next.js 15 App Router, l'API de production), `apps/mobile` (Expo 52), `apps/video` (Remotion : rendu des vidéos du Studio sur Lambda), `packages/types` (règles et types partagés).
- Supabase : Postgres + RLS + Auth + Storage. Migrations SQL numérotées dans `supabase/migrations/`, retour arrière dans `supabase/rollback/`. Pas de Prisma.
- IA : Gemini (`apps/web/src/lib/ai/model.ts`). Quotas et débit : Upstash Redis + compteurs en base (`consumeUsage`).
- Paiements : FeexPay (Mobile Money). Pas de Stripe. Tout est gratuit depuis la migration 080.
- Hébergement : Vercel (plan Hobby : crons quotidiens au plus, pas de worker permanent).
- Tests : `node --test` (TS natif), pas Vitest.

## Règles de code

- TypeScript strict, ES Modules.
- Valider toutes les entrées API avec Zod.
- Les routes appelées par le mobile utilisent `authenticate(req)` (cookies ou Bearer).
- Droits et quotas : toujours côté serveur (`lib/subscription/server.ts`), règles dans `packages/types/src/subscriptions.ts`.
- Aucune clé d'API dans le frontend.
- Messages à l'élève : en français, tutoiement, jamais de détail technique.
- Ne pas modifier une fonctionnalité existante sans validation explicite.

## Studio (vidéos et podcasts générés)

Spécification : `docs/course-video-feature.md`. Installation : `docs/media-generation-setup.md`.
Code : `apps/web/src/lib/media/` (script, voix `speech.ts`, étapes `pipeline.ts`, rendu `video.ts`), routes `api/generation/*`, `api/voices`, `api/webhooks/remotion`, page `(dashboard)/studio` ; composition Remotion `apps/video` ; écrans mobiles `apps/mobile/src/app/studio/*` (`lib/studio.ts`, sélecteurs `components/SelectField.tsx`) ; onglet « Studio » = `apps/mobile/src/app/(tabs)/tuteur.tsx` (tuiles Podcast, Vidéo, Flashcards, Cognix IA et dernières créations ; le fichier garde son nom pour ne pas casser les liens) ; le chat Cognix IA est l'écran `apps/mobile/src/app/cognix-ia.tsx` (conversation vocale : `components/VoiceTutor.tsx`) ; contrat de rendu `packages/types/src/media-render.ts`. Après toute modification de `apps/video` ou de `media-render.ts` : redéployer le site Remotion (`lambda:deploy-site`).

Parcours : l'élève choisit un podcast (2 animateurs, Gemini TTS) ou une vidéo (voix off ElevenLabs,
rendu Remotion Lambda), puis matière → chapitre → partie facultative (`lib/media/chapter-parts.ts`,
exercices écartés). Pas de durée à choisir (`autoDurationMinutes`), pas de relecture du script :
extraction (droits de l'élève) → script Gemini validé par Zod → crédits réservés → voix → (rendu) → stockage.
Statuts : `queued`, `extracting`, `scripting`, `awaiting_script_approval` (anciens jobs),
`generating_audio`, `rendering_video`, `completed`, `failed`, `canceled`.
Toute génération est asynchrone et traçable par `jobId` ; les crédits sont rendus en cas d'échec.
Ouverture : `MEDIA_PODCAST_ENABLED` (`admins` | `true`), `MEDIA_SPEECH_ENABLED` / `MEDIA_VIDEO_ENABLED` pour la vidéo.

## Sécurité

- Consentement explicite obligatoire avant tout clonage de voix.
- Ne pas envoyer de documents protégés à un fournisseur externe sans confirmation des droits.
- Ne jamais présenter une sortie IA comme un conseil médical, juridique ou financier personnalisé.

## Avant de finir

- Type-check et tests des paquets touchés.
- Documenter les nouveaux endpoints et les nouvelles variables dans `apps/web/.env.example`.
