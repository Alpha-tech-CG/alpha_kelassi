# Check-list de lancement — Cognix (Play Store)

État au 27/11/2026. ✅ fait · 🟡 en cours / à confirmer · ❌ à faire · ⚠️ risque de conformité

---

## 🚨 Deux alertes de conformité à régler AVANT de soumettre

### A. Paiements in-app (risque de rejet / retrait)

Google Play **impose son propre système de facturation (Google Play Billing)** pour tout achat de contenu numérique consommé dans l'app — ce qui inclut **les abonnements premium de Cognix** (déblocage de cours, corrections, IA).

Or l'app débloque le premium via **FeexPay (Mobile Money) et Stripe**. Vendre ces abonnements **à l'intérieur de l'app Android** avec un autre système que Play Billing **viole la politique Paiements** et peut entraîner un rejet ou un retrait après coup.

**Options :**
1. **Intégrer Google Play Billing** pour les abonnements achetés dans l'app Android (gros chantier technique).
2. **Ne pas vendre l'abonnement dans l'app Android** : l'utilisateur s'abonne sur le **site web** (FeexPay/Stripe y restent autorisés), l'app ne fait que refléter le statut. Pas de bouton d'achat ni de tarif menant au paiement dans l'app. ← **le plus réaliste à court terme.**
3. Vérifier l'éligibilité au **« User Choice Billing »** / aux exemptions régionales (incertain pour le Congo).

👉 **Décision produit requise.** Tant que ce n'est pas tranché, l'app risque le rejet si elle propose l'achat d'abonnement en interne.

### B. Règles Familles (voir §8 de la fiche)

Public cible mineur → Politique Familles. Point sensible = **chat de groupe** (modéré). Documenter la modération. Détail dans `fiche-play-store.md`.

---

## 1. Technique mobile (AAB)

- ✅ Profil `production` = AAB (`app-bundle`)
- ✅ `targetSdkVersion 36` (via `expo-build-properties`)
- ✅ Suppression de compte in-app (exigence Google)
- ✅ Version `1.0.15` / `versionCode 16`
- ❌ **Rebuilder l'AAB** `versionCode 16` (le dernier AAB buildé était en `14`) → `eas build -p android --profile production`
- 🟡 Tester l'AAB sur un **vrai téléphone** avant soumission (aucun branché sur ce PC jusqu'ici)

## 2. Compte & soumission

- 🟡 Compte Google Play Console — **validation d'identité en cours**
- ⚠️ Si compte **personnel** : test fermé 12 testeurs / 14 jours **obligatoire** avant production
- ❌ App « Cognix » à créer dans la Console
- ❌ Compte de service Google Cloud + clé JSON → `apps/mobile/google-play-key.json` (pour `eas submit`)

## 3. Nom de domaine

- 🟡 **`kelassi.app`** — à enregistrer / confirmer la propriété (les e-mails et la marque l'utilisent déjà)
- 🟡 Domaine personnalisé Vercel : aujourd'hui tout est sur `alpha-kelassi-web.vercel.app`. Brancher `kelassi.app` (ou `www`/`app`) sur le projet Vercel pour une URL de marque — **facultatif pour le lancement** (l'URL Vercel suffit pour la Console).
- Si domaine branché : penser à mettre à jour `EXPO_PUBLIC_API_URL` et l'URL de confidentialité.

## 4. E-mails de contact

- ✅ **Contact = `info@alphatechcongo.com`** (boîte réelle existante). Le site (confidentialité, CGU, 404, téléchargement) et la fiche pointent désormais dessus. Resend enverra depuis `no-reply@cognixlearning.com` avec Reply-To `info@alphatechcongo.com`.
- Solution rapide et gratuite une fois `kelassi.app` sur Cloudflare : **Email Routing** → redirige `support@`/`privacy@` vers `foxdev51@gmail.com`. (Alternative : Zoho Mail gratuit, ou Google Workspace payant.)
- Nécessaire : une adresse qui **reçoit vraiment** (Google et les parents peuvent écrire).

## 5. SMS / connexion par téléphone

État réel du code :
- `POST /api/auth/otp/request` appelle `supabase.auth.signInWithOtp({ phone })` → **dépend d'un fournisseur SMS configuré dans Supabase Auth**, aujourd'hui **désactivé**. Donc la **connexion par téléphone ne fonctionne pas** en l'état.
- `lib/sms.ts` = **Africa's Talking**, utilisé seulement en **repli des notifications** (WhatsApp d'abord), neutralisé si `AT_API_KEY` absent.

**À décider : la connexion par téléphone est-elle nécessaire au lancement ?**
- **Si oui** : configurer un fournisseur SMS dans Supabase Auth. Supabase gère nativement **Twilio / MessageBird / Vonage / Textlocal** (pas Africa's Talking directement — possible via un *Send SMS Hook* custom qui appellerait `lib/sms.ts`). Prévoir un **Sender ID** pour le Congo (+242), souvent à faire enregistrer auprès de l'opérateur.
- **Si non au lancement** : garder **la connexion par e-mail** uniquement, et masquer l'option téléphone. Plus simple pour démarrer.

Pour les **notifications** WhatsApp/SMS (rappels), variables à poser si on les active : `AT_API_KEY`, `AT_USERNAME`, `AT_SENDER_ID` (+ les variables WhatsApp Meta).

## 6. Paiements (variables)

- 🟡 **`FEEXPAY_TOKEN` / `FEEXPAY_SHOP` / `FEEXPAY_CALLBACK_URL`** toujours absents de Vercel → paiement « indisponible ». À poser (dépend aussi de la décision §A).
- ✅ `CRON_SECRET` posé (crons abonnements OK)

## 7. Fiche & conformité Console

- ✅ Textes de la fiche prêts (`fiche-play-store.md`)
- ✅ Page de confidentialité en ligne et accessible
- ❌ Image de présentation 1024×500 + captures d'écran
- ❌ Icône exportée en 512×512
- ❌ Formulaire Data Safety (réponses prêtes dans la fiche)
- ❌ Questionnaire de classification du contenu (réponses prêtes dans la fiche)
- ❌ Section « Public cible et contenu » (voir §B / §8)

---

## Ordre conseillé

1. **Décider** §A (paiements) et §5 (SMS oui/non au lancement) — ce sont des décisions produit.
2. Pendant la validation d'identité : enregistrer `kelassi.app`, créer les e-mails de contact, produire les captures + feature graphic.
3. Rebuilder l'AAB `versionCode 16` et le tester sur un téléphone.
4. Compte validé → créer l'app, coller la fiche, remplir Data Safety + classification + public cible.
5. Clé de service → `eas submit`, ou upload manuel de l'AAB.
