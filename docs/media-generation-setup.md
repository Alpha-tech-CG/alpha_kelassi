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
| `MEDIA_SPEECH_ENABLED` | 2 | `true` pour ouvrir la voix (podcast seul : rien d'autre à poser). |
| `MEDIA_AWS_REGION` | 3 | Région de la fonction Lambda et du compartiment Remotion (ex. `eu-west-3`). |
| `REMOTION_AWS_ACCESS_KEY_ID`, `REMOTION_AWS_SECRET_ACCESS_KEY` | 3 | Utilisateur IAM Remotion (rendu + liens signés). |
| `REMOTION_FUNCTION_NAME`, `REMOTION_SERVE_URL` | 3 | Sorties de `functions deploy` et `sites create` (ci-dessous). |
| `MEDIA_VIDEO_ENABLED` | 3 | `true` pour ouvrir le rendu vidéo. |
| `REMOTION_WEBHOOK_SECRET` | 3 | Facultatif : chaîne aléatoire ; active le webhook de fin de rendu (avec `NEXT_PUBLIC_SITE_URL` en https). |
| `REMOTION_LICENSE_KEY` | 3 | Facultatif : licence entreprise Remotion. |

Tant que `MEDIA_SPEECH_ENABLED` n'est pas à `true`, l'élève peut créer et
modifier des scripts, mais « Valider et générer » répond « pas encore ouvert »
sans débiter de crédits. Même chose pour la vidéo avec `MEDIA_VIDEO_ENABLED`
(il faut aussi les variables AWS) : on peut donc ouvrir le podcast d'abord.

## 3. Comptes et mise en service

### Voix (lot 2)

1. Créer un compte ElevenLabs avec un abonnement payant (usage commercial).
   Ordre de grandeur : 1 minute de narration ≈ 1 000 caractères.
2. Mettre `ELEVENLABS_API_KEY` dans `apps/web/.env.local`, puis vérifier les 6 voix
   (rapport, puis écriture des extraits d'écoute) :

```powershell
node scripts/media/sync-elevenlabs-voices.mjs
```

```powershell
node scripts/media/sync-elevenlabs-voices.mjs --apply
```

   Une voix signalée « introuvable » se corrige dans `media_voices.provider_voice_id`
   (ou se désactive : `is_active = false`).
3. Poser les variables du lot 2 sur Vercel, `MEDIA_SPEECH_ENABLED=true`, redéployer.
   Le compartiment Supabase `media-generations` (privé) est créé au premier envoi.

### Vidéo (lot 3)

1. Compte AWS ; un utilisateur IAM avec la politique affichée par :

```powershell
pnpm --filter @alpha-kelassi/video lambda:policy
```

2. Ses clés dans `REMOTION_AWS_ACCESS_KEY_ID` / `REMOTION_AWS_SECRET_ACCESS_KEY`
   (et `REMOTION_AWS_REGION` dans le terminal pour les deux commandes suivantes),
   puis, depuis la racine :

```powershell
pnpm --filter @alpha-kelassi/video lambda:deploy-function
```

```powershell
pnpm --filter @alpha-kelassi/video lambda:deploy-site
```

3. Reporter le nom de la fonction et l'URL du site dans `REMOTION_FUNCTION_NAME` et
   `REMOTION_SERVE_URL`, poser `MEDIA_VIDEO_ENABLED=true`, redéployer le web.
4. **À chaque modification de `apps/video` ou de `packages/types/src/media-render.ts`**,
   relancer `lambda:deploy-site`. La version de `remotion`, `@remotion/lambda` et
   `@remotion/lambda-client` (4.0.543) doit rester la même partout ; en changer impose
   de redéployer la fonction.
5. Licence Remotion : gratuite pour une structure de 3 personnes au plus, licence
   entreprise au-delà (remotion.dev/license).

Aperçu local de la composition (données d'exemple `apps/video/sample-props.json`) :

```powershell
pnpm --filter @alpha-kelassi/video studio
```

```powershell
pnpm --filter @alpha-kelassi/video still
```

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

```powershell
pnpm --filter @alpha-kelassi/video type-check
```

Puis, connecté en élève : `/studio` → choisir un chapitre → « Générer le script »
→ le script apparaît en moins d'une minute → le modifier → « Valider et générer »
→ la voix (≈ 4 s par minute de vidéo) puis le rendu (≈ 1 à 3 min) → lecteur,
téléchargements (MP4, MP3, sous-titres, transcription, résumé).
