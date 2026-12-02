# Fiche Play Store — Cognix

> À copier-coller dans la Google Play Console. Langue par défaut : **français (France)**.
> URL confidentialité : `https://alpha-kelassi-web.vercel.app/confidentialite`

---

## 1. Nom de l'application (max 30 caractères)

**Cognix : BEPC, BAC & révisions**  *(30 car.)*

Variante plus sobre si tu préfères : **Cognix** (le sous-titre passe alors dans la description courte).

## 2. Description courte (max 80 caractères)

**Cours, annales, QCM et tuteur IA pour réussir BEPC, BAC et CEPE au Congo**  *(72 car.)*

## 3. Description complète (max 4000 caractères)

```
Cognix est l'application de révision pensée pour les élèves congolais, du primaire à la terminale. Tout le programme officiel, des cours clairs et un tuteur intelligent, dans une seule application qui marche même avec une connexion limitée.

📚 TOUT LE PROGRAMME
• Cours structurés par cycle, classe et matière : du CEPE au BAC
• Séries générales (A, C, D) et techniques (G2, G3, BG)
• Leçons mises en forme : définitions, formules, schémas et exemples

📝 S'ENTRAÎNER POUR L'EXAMEN
• Annales d'examens avec corrigés détaillés
• 4 modes d'entraînement : révision, test chronométré, bac blanc et bac rouge
• Prépa examens : sujets réels classés + sujets inédits pour ne jamais tourner en rond
• QCM de fin de chapitre pour vérifier tes acquis

🤖 UN TUTEUR QUI T'EXPLIQUE
• Pose tes questions au tuteur IA et reçois une explication adaptée
• Analyse de tes erreurs et recommandations de révision
• Flashcards à répétition espacée pour mémoriser durablement

👥 RÉVISER ENSEMBLE
• Groupes d'étude avec messagerie modérée
• Classements, badges et défis pour rester motivé

👨‍👩‍👧 POUR LES PARENTS ET ENSEIGNANTS
• Suivi de la progression de l'élève
• Espace enseignant pour accompagner ses classes

Cognix est gratuit pour commencer, avec des formules premium pour débloquer davantage de cours, de corrections et d'outils d'IA. Pensé et testé au Congo, pour la réussite au CEPE, au BEPC et au BAC.
```

## 4. Catégorie et coordonnées

| Champ | Valeur |
|---|---|
| Catégorie d'application | **Éducation** |
| Tags | éducation, examen, révision, lycée, collège |
| E-mail développeur | **info@alphatechcongo.com** (boîte réelle Alpha Tech) |
| Site web | `https://alpha-kelassi-web.vercel.app` |
| Politique de confidentialité | `https://alpha-kelassi-web.vercel.app/confidentialite` |

## 5. Ressources graphiques à fournir

| Élément | Dimensions | État |
|---|---|---|
| Icône de l'app | 512 × 512 px, PNG 32 bits | ✅ a priori OK (`assets/icon.png`, à exporter en 512) |
| Image de présentation (feature graphic) | **1024 × 500 px** | ❌ à créer |
| Captures téléphone | min. 2, 16:9 ou 9:16, 320–3840 px | ❌ à produire (2–8) |
| Captures tablette (7" et 10") | facultatif (app en `supportsTablet: false`) | — |

Captures recommandées (depuis l'app réelle) : écran d'accueil, un cours avec formules, le mode annales, le tuteur IA, les flashcards.

---

## 6. Sécurité des données (Data Safety)

> Section **« Sécurité des données »** de la Console. Doit coller à `/confidentialite`.

**Données COLLECTÉES :**

| Catégorie | Type | Collectée | Partagée | Obligatoire | Finalité |
|---|---|---|---|---|---|
| Infos personnelles | E-mail | Oui | Non | Oui* | Compte, connexion |
| Infos personnelles | N° de téléphone | Oui | Non | Oui* | Compte, connexion |
| Infos personnelles | Nom | Oui | Non | Non | Profil |
| Activité dans l'app | Interactions (cours vus, quiz) | Oui | Non | Oui | Fonctionnement, progression |
| Activité dans l'app | Contenu généré (questions au tuteur) | Oui | Oui† | Non | Réponses du tuteur IA |
| Infos financières | Historique d'achats | Oui | Non | Non | Abonnements |
| ID appareil/autres | Adresse IP | Oui | Non | Oui | Sécurité / anti-abus |
| Journaux | Rapports de plantage / diagnostics | Oui | Non | Non | Stabilité |
| Photos et vidéos | Photos (profil, couverture, photo de groupe, photos envoyées dans les groupes) | Oui | Oui‡ | Non | Profil, messagerie de groupe |
| Fichiers audio | Enregistrements vocaux (messages vocaux de groupe, questions posées à voix haute à Cognix) | Oui | Oui† | Non | Messagerie de groupe, tuteur IA vocal |
| Messages | Messages des groupes de révision | Oui | Oui‡ | Non | Messagerie de groupe |
| ID appareil/autres | Jeton de notifications (push) | Oui | Non | Non | Notifications (messages de groupe, corrections prêtes) |
| Activité dans l'app | Emploi du temps de l'élève | Oui | Non | Non | Rappels de cours et de révision |

*\* soit e-mail soit téléphone (une méthode de connexion).*
*† les questions (texte ou voix) sont envoyées à l'API Google Gemini pour générer la réponse ; les questions vocales ne sont pas conservées.*
*‡ visibles des membres du groupe ; photos et messages vérifiés par l'IA (Google Gemini) pour la modération.*

> **Ajouté pour la 1.0.21 (30/11/2026)** : photos de profil / couverture / groupe, conversation vocale
> avec Cognix, emploi du temps, notifications push. Mettre à jour la section « Sécurité des données »
> de la Console AVANT de publier la 1.0.21 en production (pas nécessaire pour le test interne).

**Pratiques de sécurité à cocher :**
- ✅ Données chiffrées en transit (TLS)
- ✅ L'utilisateur peut demander la suppression de ses données (suppression de compte in-app)
- ✅ Mécanisme de demande de suppression des données disponible

**Données financières de paiement (carte / Mobile Money) :** NON collectées par l'app — gérées par Stripe / FeexPay. Ne pas déclarer de collecte de numéros de carte.

---

## 7. Classification du contenu (questionnaire IARC)

- Type d'app : **Application** (pas un jeu)
- Catégorie : Référence, actualités ou éducation
- Violence / sang / sexe / grossièretés / drogues / jeux d'argent : **Non** à tout
- **Les utilisateurs peuvent-ils interagir / communiquer ?** → **OUI** (groupes d'étude avec messagerie). Préciser : messagerie **modérée**, pas de partage de position, pas de contenu public.
- Achats numériques : **Oui** (abonnements)
- Résultat attendu : **Tout public / PEGI 3**.

---

## 8. ⚠️ Public cible & Règles Familles (décision importante)

L'app est utilisée **principalement par des élèves mineurs**. Dans « Public cible et contenu » de la Console, si tu déclares des tranches d'âge **sous 18 ans**, l'app entre dans le champ de la **Politique Familles** de Google Play, qui impose :

- une politique de confidentialité conforme (✅ en place) ;
- **aucune publicité** (✅ l'app n'en a pas) ;
- des fonctionnalités sociales encadrées pour les mineurs → **le chat de groupe** est le point sensible. Il est modéré (filtre + IA), ce qui aide, mais Google peut demander des précisions.

**Deux options :**
1. **Déclarer « 13-17 ans et adultes »** : conforme aux Règles Familles, chat modéré accepté en général si bien documenté.
2. **Déclarer « adultes uniquement »** : évite les Règles Familles, mais contredit la réalité de l'app et la politique de confidentialité (qui parle de mineurs) → **non recommandé**.

👉 Recommandation : **option 1**, et documenter la modération du chat si Google le demande.
