# Studio : installation et déploiement

Guide pour mettre en service le Studio (vidéos et podcasts générés). La
spécification fonctionnelle est dans [course-video-feature.md](course-video-feature.md).

## 1. Base de données (lot 1)

Appliquer `supabase/migrations/085_media_generations.sql` (éditeur SQL Supabase
ou MCP Supabase, comme les autres migrations). Elle :

- crée `media_voices` (6 voix), `media_generation_jobs`, `media_generation_assets` ;
- ajoute le type d'usage `media_credits` et la colonne `usage_events.amount` ;
- crée `consume_usage_amount()` et fait rendre à `refund_usage()` le montant consommé
  (toujours 1 pour les usages existants : comportement inchangé).

Vérification rapide après application :

```sql
select id, label, provider_voice_id from public.media_voices order by order_index;
select pg_get_constraintdef(oid) from pg_constraint where conname = 'usage_counters_usage_type_check';
```

Retour arrière : `supabase/rollback/085_media_generations_rollback.sql`.

## 2. Variables d'environnement (Vercel, Production)

| Variable | Lot | Rôle |
|---|---|---|
| `GEMINI_API_KEY` | 1 | Déjà en place : écriture du script. |
| `MEDIA_STUDIO_ENABLED` | 1 | `false` ferme le Studio. Défaut : ouvert. |
| `MEDIA_GLOBAL_DAILY_CREDITS` | 1 | Plafond de crédits par jour, tous élèves confondus (Upstash). |
| `CRON_SECRET` | 1 | Déjà en place : cron `/api/cron/media-generations` (03 h 30). |
| `ELEVENLABS_API_KEY` | 2 | Clé ElevenLabs, serveur uniquement. |
| `ELEVENLABS_MODEL_ID` | 2 | `eleven_multilingual_v2` (parle français). |
| `MEDIA_SPEECH_ENABLED` | 2 | `true` pour ouvrir la génération de la voix. |
| `MEDIA_AWS_REGION`, `MEDIA_S3_BUCKET` | 3 | Stockage des fichiers (compartiment Remotion). |
| `REMOTION_AWS_ACCESS_KEY_ID`, `REMOTION_AWS_SECRET_ACCESS_KEY` | 3 | Utilisateur IAM Remotion. |
| `REMOTION_FUNCTION_NAME`, `REMOTION_SERVE_URL` | 3 | Fonction Lambda et site Remotion déployés. |
| `MEDIA_VIDEO_ENABLED` | 3 | `true` pour ouvrir le rendu vidéo. |

Tant que `MEDIA_SPEECH_ENABLED` n'est pas à `true`, l'élève peut créer et
modifier des scripts, mais « Valider et générer » répond « pas encore ouvert »
sans débiter de crédits. Même chose pour la vidéo avec `MEDIA_VIDEO_ENABLED`.

## 3. Comptes à créer

- **ElevenLabs** (lot 2) : un abonnement payant est nécessaire pour un usage
  commercial. Ordre de grandeur : 1 minute de narration ≈ 1 000 caractères.
  Vérifier les identifiants des voix (`GET https://api.elevenlabs.io/v1/voices`)
  et corriger `media_voices.provider_voice_id` si besoin ; y renseigner
  `sample_url` (champ `preview_url` de l'API) pour le bouton d'écoute.
- **AWS** (lot 3) : un compte, un utilisateur IAM avec la politique fournie par
  `npx remotion lambda policies user`, puis `npx remotion lambda functions deploy`
  et `npx remotion lambda sites create` depuis `apps/video`.
- **Licence Remotion** : gratuite pour une structure de 3 personnes au plus,
  licence entreprise au-delà (remotion.dev/license).

## 4. Déploiement web

Méthode habituelle du projet (export propre du commit + `vercel --prod --yes --archive=tgz`).
Le cron `/api/cron/media-generations` est déclaré dans `apps/web/vercel.json` (quotidien,
compatible avec le plan Hobby).

## 5. Vérifier

```powershell
pnpm --filter @alpha-kelassi/types test
```

```powershell
pnpm --filter @alpha-kelassi/web test
```

```powershell
pnpm --filter @alpha-kelassi/web type-check
```

Puis, connecté en élève : `/studio` → choisir un chapitre → « Générer le script »
→ le script apparaît en moins d'une minute → le modifier → « Enregistrer ».
