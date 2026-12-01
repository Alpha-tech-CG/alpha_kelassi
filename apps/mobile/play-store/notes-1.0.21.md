# Cognix 1.0.21 — version pour les testeurs (build du 01/12/2026)

## Texte « Nouveautés » (Play Console, 500 caractères max)

```
Nouveau : ta photo de profil et ta photo de couverture. Parle à Cognix à voix haute, il te répond en parlant. Ton emploi du temps (école et révisions) avec des rappels. Les groupes : photo, description, messages épinglés, réactions, fond d'écran, plusieurs photos d'un coup, messages vocaux. Le Studio : podcast ou vidéo sur un chapitre ou une partie. Mode sombre. Notifications des messages et des corrections.
```

## Ce que les testeurs doivent essayer

1. **Profil** : changer sa photo de profil et sa photo de couverture (appareil photo et galerie), puis les retirer. La couverture apparaît aussi sur l'accueil.
2. **Apparence** : Profil → Apparence → Sombre, puis Automatique. L'appli redémarre ; vérifier que tout reste lisible (accueil, cours, groupes, Studio).
3. **Cognix IA à voix haute** : Studio → Cognix IA → bouton micro (champ vide). Poser une question, se taire : Cognix répond en parlant puis réécoute. Tester « Interrompre » et « Terminer ».
4. **Emploi du temps** : Accueil → Emploi du temps. Ajouter des cours (école) et des révisions (maison) sur plusieurs jours avec un rappel ; vérifier la notification à l'heure prévue.
5. **Groupes** : créer un groupe, changer sa photo et sa description (créateur), épingler un message, réagir avec un emoji, envoyer plusieurs photos d'un coup et un message vocal, changer le fond d'écran.
6. **Accueil** : seulement 2 matières (les dernières ouvertes) ; pastilles rouges sur Tuteur (correction prête) et Groupe (messages non lus).
7. **Studio** : Podcast ou Vidéo → matière → chapitre → partie (facultatif) → créer, sans choisir de durée.
8. **Limite du jour** : si Cognix IA a épuisé ses jetons du jour, le message « Les jetons du jour de Cognix IA sont épuisés. Reviens demain » doit s'afficher (et la question n'est pas décomptée).

À remonter : capture d'écran + modèle du téléphone + ce qui était fait juste avant.

## Connu, pas un bug

- **Notifications push** (messages de groupe, corrections prêtes) : rien n'arrive sur Android tant que Firebase (google-services.json + clé FCM dans EAS) n'est pas configuré. Les rappels de l'emploi du temps et du planning, eux, marchent (notifications locales).
- Les podcasts restent réservés aux administrateurs (`MEDIA_PODCAST_ENABLED=admins`).
- La 1.0.21 ajoute des modules natifs : elle doit être installée (APK / Play), une mise à jour à distance d'une 1.0.20 ne suffit pas.

## Permissions Android (vérifié le 01/12)

`expo-audio` déclare de lui-même `FOREGROUND_SERVICE` et `FOREGROUND_SERVICE_MEDIA_PLAYBACK`
(contrôles sur l'écran verrouillé, enregistrement en arrière-plan). L'appli n'utilise ni l'un ni l'autre
(jamais `setActiveForLockScreen`, jamais `allowsBackgroundRecording`). Ces permissions sont retirées par
`android.blockedPermissions` dans `app.json` : sinon la Play Console exige la déclaration « Services de
premier plan » avec une vidéo de démonstration. Si un jour on veut les contrôles audio sur l'écran
verrouillé, il faudra les remettre ET remplir cette déclaration.

## Avant de lancer le build (01/12)

1. Clé Gemini **facturée** posée sur Vercel (`GEMINI_API_KEY`, production) puis site redéployé.
   Facultatif : `AI_DAILY_TOKEN_BUDGET` (plafond de jetons par jour pour Cognix IA, voir `apps/web/.env.example`).
2. Site déployé avec le dernier commit de `supabase` (message « jetons du jour »).
3. Supprimer du dépôt principal le fichier de test non suivi `apps/mobile/src/app/(auth)/debug-bulle.tsx`
   (« à supprimer », 28/11) : EAS embarque aussi les fichiers non commités, il deviendrait un écran de l'appli.
4. Build : `pnpm release --build` depuis le dépôt principal (APK preview pour les testeurs + AAB production).
   L'APK se partage par le lien EAS ; l'AAB s'envoie à la main en « Test interne » dans la Play Console.
5. Avant la production (pas pour le test interne) : mettre à jour « Sécurité des données » (voir `fiche-play-store.md` §6).
