# QCM de fin de chapitre (hors CEPE)

Rédigés à la main le 30/11/2026 à partir du texte des leçons (jamais des exercices protégés),
10 questions par chapitre, 4 propositions, une bonne réponse, une explication.

- Fiches : `lots/*.md` (format décrit en tête de `scripts/seed-qcm-chapitres.mjs`).
- Seed idempotent : `node scripts/seed-qcm-chapitres.mjs [--dry-run] [--lot=<fichier>] [--print]`.
  Un chapitre qui a déjà un QCM est laissé intact ; les copies liées sont synchronisées (`sync_chapter_copies`).
- État avant : `sauvegarde-avant-2026-11-30.json` (aucun QCM sur ces chapitres) ; `chapitres-sans-qcm.md`.
- Export lecture seule des textes : `node scripts/content/qcm-chapitres/export.mjs <dossier>`.

## Bilan au 30/11/2026 (chapitres de cours des classes ouvertes)

| Classe | Chapitres de cours | ≥ 10 questions | Sans leçon (ignorés) |
|---|---|---|---|
| CEPE | 152 | 152 | 3 |
| BEPC | 135 | 135 | 0 |
| Tle A | 40 | 40 | 3 |
| Tle C | 64 | 64 | 5 |
| Tle D | 74 | 74 | 9 |
| BG | 83 | 83 | 2 |
| G2 | 105 | 105 | 7 |
| G3 | 101 | 101 | 6 |
| R | 20 | 20 | 0 |
| F3 | 4 | 4 | 0 |

614 QCM créés (6 140 questions), dont une partie posée par synchronisation des copies liées.
Les formules sont en LaTeX `$…$` (converties en texte sur mobile par `latexToText`).
