# Studio : vidéos animées et podcasts générés par l'IA

Spécification de la fonctionnalité, adaptée à la stack réelle de Cognix
(Next.js + Supabase + Gemini + Vercel). Installation et déploiement :
[media-generation-setup.md](media-generation-setup.md).

## Objectif

L'élève transforme un cours en :

- une vidéo animée expliquée par une voix off (MP4, sous-titres, quiz facultatif) ;
- un podcast (MP3) ;
- une transcription et un résumé.

Il n'écrit aucun prompt : il choisit des options dans l'interface (`/studio`).

## Parcours

1. Il choisit un chapitre de sa classe, colle un texte ou importe un PDF (4 Mo au plus).
   Pour un texte ou un PDF, il confirme avoir le droit d'utiliser le document.
2. Il choisit un style, une voix, une durée (1, 3, 5 ou 10 min), un ou plusieurs
   formats (16:9, 9:16, 1:1) et ce qu'il veut recevoir (vidéo, podcast, quiz, sous-titres).
3. « Générer le script » : Cognix IA (Gemini) écrit un script par scènes. Gratuit.
4. Il relit et modifie le script (titres, narration, contenu affiché, ordre des scènes).
5. « Valider et générer » : les crédits sont réservés, puis la voix (ElevenLabs)
   et le rendu (Remotion Lambda) sont produits. Il peut quitter la page.
6. Il regarde, télécharge, partage ou régénère.

## Choix proposés

| Option | Valeurs |
|---|---|
| Source | chapitre de sa classe, texte collé, PDF (couche texte) |
| Style | Tableau blanc, Minimal moderne, Cartoon éducatif ; Anime éducatif et Corporate « bientôt » |
| Durée | 1, 3, 5, 10 minutes |
| Format | 16:9, 9:16, 1:1 (plusieurs possibles) |
| Voix | 6 voix (table `media_voices`) : 3 féminines, 3 masculines ; pédagogique, énergique, calme, narratif |
| Contenu | vidéo, podcast, quiz, sous-titres |
| Langue | français (extensible : champ `language`, `MEDIA_LIMITS.languages`) |

## Pipeline et statuts

```
création ─► extraction (droits de l'élève, RLS) ─► scripting (Gemini + Zod)
        ─► awaiting_script_approval (l'élève relit) ─► [crédits réservés]
        ─► generating_audio (ElevenLabs, par scène) ─► rendering_video (Remotion Lambda)
        ─► completed  |  failed (crédits rendus)  |  canceled (crédits rendus)
```

`status` : `queued`, `extracting`, `scripting`, `awaiting_script_approval`,
`generating_audio`, `rendering_video`, `completed`, `failed`, `canceled`.
`currentStep` : `extraction`, `script`, `audio`, `animation`, `render`, `upload`.

Pas de worker permanent (Vercel Hobby). Les jobs vivent dans Postgres avec un
verrou (`locked_until`) ; chaque étape tourne dans `after()` après la réponse
HTTP ; un job arrêté en route repart à la lecture suivante de son statut, et le
cron quotidien `/api/cron/media-generations` reprend ou clôt les jobs oubliés.

## Crédits

Type d'usage `media_credits` sur le compteur de quotas existant (migration 057),
période mensuelle, montant variable (`consume_usage_amount`, migration 085).

- Coût = narration selon la durée (1 → 1, 3 → 2, 5 → 3, 10 → 5) + 1 par format vidéo.
  Le podcast réutilise la narration : il ne coûte rien de plus.
- Écrire ou réécrire le script : gratuit (10 réécritures par heure).
- Réservés à la validation du script, rendus automatiquement en cas d'échec ou d'annulation.
- Limites par formule : `MEDIA_CREDITS_MONTHLY` dans `packages/types/src/subscriptions.ts`
  (2 / 8 / 20 / 30). Tant que la migration 080 met tout le monde en Pro Max, chaque élève a 30 crédits par mois.
- Garde-fou global : `MEDIA_GLOBAL_DAILY_CREDITS` (crédits par jour, tous élèves confondus).

## Contrat du script

Types `Scene` et `CourseVideoScript` dans `packages/types/src/media-generation.ts`,
validés par Zod dans `apps/web/src/lib/media/script-schema.ts`. En plus du contrat
d'origine : `summary` (résumé) et `disclaimer` (santé, droit, argent).

Règles vérifiées :

- la narration est lue par une voix de synthèse : ni LaTeX, ni Markdown, ni symboles ;
- les formules vont dans `visualData.formula` (LaTeX, affiché par KaTeX) ;
- `visualData` a une forme précise par `visualType` (`teacher`, `bullet_points`, `code`,
  `diagram`, `quiz`, `definition`, `example`, `recap`) ;
- 2 à 40 scènes, identifiants uniques, bonne réponse du quiz parmi les choix ;
- style, langue et durée visée sont imposés par le serveur ; la durée de chaque
  scène est recalculée (150 mots/min) en attendant la durée réelle de l'audio.

## API

Toutes les routes acceptent la session web (cookies) ou `Authorization: Bearer`
(application mobile) et répondent `{ data }` ou `{ error: { code, message, retryable } }`.

| Route | Rôle |
|---|---|
| `POST /api/generation` | Crée une demande. JSON `{ sourceType: 'chapter'\|'lesson'\|'text'\|'pdf', courseSourceId?, title?, text?, rightsConfirmed?, contentType: 'video'\|'podcast'\|'both', style, voiceId, duration, formats, includeQuiz, includeSubtitles, language }`, ou multipart (`payload` + `file`) pour un PDF. 201 `{ jobId, status, creditsCost, clipped }`. |
| `GET /api/generation` | Les 30 dernières générations de l'élève et ses crédits du mois. |
| `GET /api/generation/:jobId` | `status`, `progress`, `currentStep`, `estimatedTimeRemaining`, `script`, `credits`, `error`, `assets` (liens signés). Relance un job arrêté en route. |
| `POST /api/generation/:jobId/script` | `{ script, scriptVersion, approve }` : enregistre le script modifié (revalidé) ; `approve: true` réserve les crédits et lance la génération. 409 si la version a changé. |
| `POST /api/generation/:jobId/retry` | `{ from: 'script' }` réécrit le script ; `{ from: 'media' }` repasse en relecture pour relancer voix + rendu (nouvelle réservation). |
| `POST /api/generation/:jobId/cancel` | Annule et rend les crédits. |
| `GET /api/voices` | Voix actives et leurs métadonnées (sans l'identifiant fournisseur). |
| `GET /api/generation/:jobId/subtitles` | Sous-titres WebVTT servis par le site (piste `<track>` du lecteur, même origine). |
| `GET /api/cron/media-generations` | Cron quotidien (CRON_SECRET). |
| `POST /api/webhooks/remotion` | Fin de rendu signalée par Remotion Lambda (signature HMAC `X-Remotion-Signature`, secret `REMOTION_WEBHOOK_SECRET`). Relance le job, qui vérifie lui-même l'état du rendu. |

## Données (migration 085)

- `media_voices` : catalogue des voix (modifiable sans toucher au code).
- `media_generation_jobs` : demande, options, texte source, script, statut, crédits, erreurs.
- `media_generation_assets` : fichiers produits par passe (`attempt`).
- `usage_events.amount` + `consume_usage_amount()` ; `refund_usage()` rend le montant consommé.

L'élève ne lit que ses lignes (RLS) ; toutes les écritures passent par l'API.

## Sécurité

- Aucune clé côté client : Gemini, ElevenLabs, AWS restent sur le serveur.
- Entrées validées par Zod ; limites de débit par élève (10 créations/h, 10 réécritures/h).
- PDF : 4 Mo au plus, en-tête `%PDF-` vérifié, 80 pages lues au plus ; texte : 60 000 caractères.
- Un chapitre n'est extrait qu'avec le client Supabase de l'élève (classe verrouillée, contenu réservé).
- Confirmation obligatoire des droits pour un document importé, avant envoi à Gemini.
- Le texte du cours est isolé entre délimiteurs et traité comme une donnée dans la consigne.
- Avertissement (`disclaimer`) pour les contenus de santé, de droit ou d'argent.
- Clonage de voix : hors MVP. Quand il arrivera : case de consentement obligatoire,
  et l'élève certifie posséder la voix ou en avoir l'autorisation.

## Critères d'acceptation

- [x] Générer sans écrire de prompt (options uniquement).
- [x] Le job continue si l'élève ferme la page (verrou + reprise à la lecture + cron).
- [x] Erreurs compréhensibles (codes stables, messages en français, détail technique jamais exposé).
- [x] Crédits débités selon une règle claire (réservés à la validation, rendus en cas d'échec).
- [x] Vidéo synchronisée avec la voix : durée de chaque scène = durée réelle de sa narration, débuts en images entières (`sceneTimeline`, packages/types/src/media-render.ts).
- [x] Sous-titres générés : mots horodatés d'ElevenLabs (`with-timestamps`) → VTT + SRT, et les mêmes incrustés dans la vidéo.
- [x] Podcast MP3 : narrations des scènes mises bout à bout (même format, débit constant).

## Pipeline après validation (lots 2-3)

1. `generating_audio` : une requête ElevenLabs par scène (texte des scènes voisines
   transmis pour une intonation continue). Chaque narration est enregistrée dès
   qu'elle existe (Supabase Storage, `media_generation_assets.kind = scene_audio`,
   état dans `provider_state`) : une reprise ne repaie jamais une scène déjà lue.
   Puis podcast, sous-titres, transcription, résumé (avec le quiz corrigé).
2. `rendering_video` : un rendu Remotion Lambda par format (`renderMediaOnLambda`,
   composition `CourseExplainer`, narrations passées en liens signés de 6 h), puis
   suivi (`getRenderProgress`) jusqu'aux MP4, écrits dans le compartiment S3 de
   Remotion. Fin signalée par webhook si configuré ; sinon la page (lecture du
   statut) ou le cron reprennent le suivi. Rendu abandonné après 30 min.
3. `completed` : l'élève reçoit des liens signés de 3 h (lecture et téléchargement
   avec un nom de fichier propre).

Stockage : Supabase Storage (compartiment privé `media-generations`, créé au premier
envoi) pour tout sauf les MP4, qui restent sur S3 (limite de 50 Mo de Supabase).
Un podcast seul n'a donc besoin que d'ElevenLabs.

## Lots

1. **Fait** : migration 085, types partagés, extraction, script Gemini validé, API, machine à états, page Studio, éditeur de script, tests.
2. **Codé** : ElevenLabs par scène (`with-timestamps`), podcast MP3, sous-titres VTT/SRT, transcription, résumé, script de vérification des voix (`scripts/media/sync-elevenlabs-voices.mjs`). À ouvrir avec une clé ElevenLabs.
3. **Codé** : projet Remotion `apps/video` (composition `CourseExplainer`, 3 styles, 8 types de scène, KaTeX, sous-titres incrustés, formats 16:9 / 9:16 / 1:1), rendu Remotion Lambda, liens signés S3, webhook. Vérifié par des images rendues en local ; à ouvrir avec un compte AWS.
4. **Codé** : Studio dans l'application mobile (`apps/mobile/src/app/studio/*`, carte sur l'accueil). Mêmes routes, jeton Bearer. Création depuis un chapitre ou un texte collé (pas de PDF : il faudrait un module natif de sélection de fichiers), extraits des voix, relecture du script (titre, narration, textes affichés, ordre, suppression ; formules et code sur le site), progression, lecteur vidéo (WebView, sous-titres incrustés), podcast (expo-audio, ±15 s), téléchargements et partage. Aucun nouveau module natif : arrive avec le build 1.0.21 (expo-audio) ou par OTA sur ce build.

## Refonte du 29/11 : podcast à deux voix, plus de relecture du script

- L'élève choisit **soit une vidéo** (1 à 10 min, voix off ElevenLabs, rendu Remotion),
  **soit un podcast** (5 à 20 min) : une discussion entre deux animateurs qui se tutoient
  (A curieux, qui pose les questions de l'élève ; B qui explique), sur le modèle d'un épisode
  de référence de type « Audio Overview » : accroche par une scène de la vie quotidienne,
  ping-pong, chaque notion ressentie puis nommée, objection à mi-parcours, ouverture finale.
  Le podcast explique le cours : pas d'exercices ni de consignes.
- **Le script n'est plus montré** : script → réservation des crédits → voix (→ rendu) s'enchaînent.
  « Régénérer » refait tout (nouvelle passe, nouveaux crédits) ; « Relancer » après un échec
  refait la voix avec le même script.
- Podcast : script en un appel jusqu'à 10 min ; au-delà, plan puis parties écrites en
  parallèle (≈ 1 min au lieu de 6). Voix : Gemini TTS multi-locuteurs (`gemini-3.8-flash-tts`),
  morceaux d'environ 3,5 min gardés en WAV dans le stockage (une reprise ne refait rien),
  puis assemblage et MP3 64 kb/s (`@breezystack/lamejs`), transcription « Prénom : réplique » et résumé.
- Duos (migration 086, table `media_voices`, `kind = 'duo'`) : « Léa & Sam » (Puck|Kore),
  « Awa & Noé » (Charon|Aoede). Crédits : 5 min → 1, 10 → 2, 15 → 3, 20 → 4.
- Ouverture : `MEDIA_PODCAST_ENABLED` = `admins` (essais en production) puis `true`.
  La clé Gemini doit avoir la facturation activée : l'offre gratuite ne permet que
  10 requêtes de voix par jour (un podcast de 20 min en demande environ 6).
- Test local sans base ni stockage : `node --import ./test/register.mjs scripts/studio-podcast-test.ts --minutes 20 [--script-only]` (depuis `apps/web`).

## 30/11 : sélecteurs et durée automatique

- Choix du cours par de vrais sélecteurs : matière → chapitre → partie (facultatif). Les parties
  sont les leçons du chapitre (s'il y en a plusieurs) et leurs intertitres `##` / `###` d'au moins
  300 caractères ; les sections d'exercices et de corrigés ne sont jamais proposées ni envoyées.
  Route : `GET /api/generation/parts?chapterId=` ; création : `part` (clé `<leçon>` ou `<leçon>:<n>`).
- Plus de durée à choisir : `autoDurationMinutes(type, caractères, partie?)` (packages/types).
  Podcast : partie 5 ou 10 min, chapitre 10, 15 ou 20 min. Vidéo : partie 3 ou 5 min, chapitre 5 ou 10 min.
  L'écran affiche une fourchette de crédits (`mediaCreditRange`), le serveur calcule le coût exact.
- Mobile : onglet « Studio » (tuiles Podcast, Vidéo, Flashcards, Cognix IA) ; le tuteur est en `/cognix-ia`.

## 30/11 : bibliothèque partagée et cache de Cognix IA (migration 089)

- **Produire une fois, livrer à tous.** Clé de bibliothèque (`lib/media/library-key.ts`) : type,
  chapitre, partie, voix (+ style, formats, quiz, sous-titres pour une vidéo), langue, empreinte du
  texte du cours et `MEDIA_LIBRARY_VERSION` (packages/types). Si l'entrée existe : la demande de
  l'élève est terminée tout de suite, 0 crédit, fichiers de `library/…`. Si la même production est
  en cours : la demande attend son résultat (`library_meta.followJobId`). Sinon elle produit, puis
  le résultat est copié dans `library/…` et rangé (`publishToLibrary`).
- **Changer de style** (ou de façon d'écrire) : augmenter `MEDIA_LIBRARY_VERSION[type]` ; un cours
  modifié change d'empreinte et sera produit à nouveau. Sinon, plus aucune production.
- **Préproduction** : `lib/media/library-fill.ts`, lancée par `/api/cron/media-generations`
  (podcasts de chaque chapitre et de chacune de ses parties, duo par défaut), limitée par
  `MEDIA_LIBRARY_DAILY_LIMIT`, au nom de `MEDIA_LIBRARY_OWNER_ID`, jamais débitée.
  Pilotage depuis le PC : `node scripts/media/library-fill.mjs`. Vidéos : quand leur rendu sera ouvert.
- **Cognix IA** : table `ai_answer_cache`, première question d'une conversation seulement (sans
  photo, audio ni document), clé classe + question normalisée (`lib/ai/answer-cache.ts`). Resservie
  sans Gemini et sans décompter le quota. L'ancien cache Redis (24 h, servi même au milieu d'une
  conversation) est supprimé.

## Hors périmètre MVP

Avatar parlant, montage avancé, traduction automatique complète, collaboration, clonage de voix.
