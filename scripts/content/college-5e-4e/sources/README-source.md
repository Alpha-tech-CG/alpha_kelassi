# Cours de la 6e en 4e — Mode d'emploi pour un autre Claude

Ce dossier contient les cours complets du collège (6e, 5e, 4e) écrits pour le Congo-Brazzaville, d'après les programmes de l'INRAP. Ce fichier explique **comment ils ont été produits**, pour qu'un autre Claude puisse continuer le travail (4e, puis Seconde et Première) avec la même méthode et le même format.

Les cours sont destinés à être importés dans une application d'apprentissage (Kelassi).

---

## 1. Organisation du dossier

```
cours de la 6e en 4e/
├── README.md                ← ce fichier
├── 6e/
│   ├── Français/francais-6e.md
│   ├── Mathématiques/mathematiques-6e.md
│   ├── SVT/svt-6e.md
│   ├── Physique-Chimie/physique-chimie-6e.md
│   ├── Anglais/anglais-6e.md
│   └── Histoire-Géographie/histoire-geographie-6e.md
├── 5e/   (même découpage, fichiers *-5e.md)
└── 4e/   (même découpage, fichiers *-4e.md)
```

Règles :
- **Un dossier par classe**, puis **un dossier par matière**, puis **un seul fichier Markdown (.md) par matière** contenant les 3 trimestres.
- Nom de fichier : matière en minuscules, sans accents, mots séparés par des tirets, suivi de la classe (`histoire-geographie-5e.md`).
- Encodage UTF-8. Les accents, « guillemets », ², ³, π, ≤ sont écrits en caractères réels.

## 2. Sources

- Programmes officiels INRAP (Institut national de recherche et d'action pédagogiques, Brazzaville), approche par les situations (APS) : maths 5e (2022), maths 4e et SVT 4e (2023), français.
- Quand le programme officiel d'une matière ou d'une classe est **introuvable en entier**, le cours suit le contenu habituel de la classe et l'introduction du fichier porte un encadré **« À vérifier »** qui le dit clairement. Ne jamais présenter un plan reconstitué comme le programme officiel.
- Contexte local systématique : villes (Brazzaville, Pointe-Noire, Dolisie, Ouesso), prix en francs CFA (F), marchés, fleuve Congo, forêt du Mayombe, auteurs africains, vie du collège.

## 3. Méthode de travail

1. **Rechercher le programme** de la matière et de la classe (recherche web approfondie).
2. **Proposer une structure** (liste des leçons par trimestre) et la faire valider par l'utilisateur avant d'écrire.
3. **Rédiger matière par matière**, un trimestre après l'autre. Ordre suivi pour chaque classe : Français → Mathématiques → SVT → Physique-Chimie → Anglais → Histoire-Géographie (l'ECM n'a pas été demandée).
4. Chaque matière est d'abord rédigée dans un **doc Claude** (outil Docs), un doc par matière et par classe, puis **exportée en Markdown** dans ce dossier. (5e et 4e de décembre 2026 : rédigées directement en Markdown, un trimestre par fichier temporaire, puis assemblées et copiées dans ce dossier.)
5. **Relire** : calculs refaits, corrigés cohérents avec les énoncés (ex. : pas de monnaie rendue négative), coquilles corrigées, aucune notion utilisée avant d'avoir été enseignée.

## 4. Format d'un fichier de matière

```markdown
# <Matière> <classe> — Cours complet (3 trimestres)

**Classe :** … · **Référence :** programme … (INRAP).

> **À vérifier :** (seulement si le programme n'a pas été trouvé en entier)

# Trimestre 1

## Leçon 1 — <Titre> (code de compétence si connu, ex. MF5.1)

*Durée : 3 h*

### Situation de départ
Un court problème tiré de la vie au Congo, qui pose la question de la leçon.

### Objectifs
- 2 à 4 objectifs formulés avec un verbe d'action.

### Je retiens
Les règles, définitions, propriétés, tableaux, exemples en italique.

### Je m'exerce
3 ou 4 exercices numérotés, du plus simple au plus difficile.

### Situation d'évaluation
Une tâche complète, puis : *Barème (10 pts) :* critère (n) · critère (n) …

### Corrigés
Réponses aux exercices, puis **Évaluation :** … et **Situation de départ :** …

## Devoir de fin de trimestre 1
*Durée : 2 h — 20 points*
**Exercice 1 (n pts)** …
**Corrigé :** …

# Trimestre 2
…
# Trimestre 3
…
## Examen de fin d'année
```

Selon la matière, on ajoute « Je découvre » ou « J'observe » (SVT, physique) avant « Je retiens ». En anglais, les leçons s'appellent *Unit* et les devoirs *Test*.

Volume habituel par matière : 12 à 33 leçons sur l'année, un devoir corrigé par trimestre (le dernier peut être un examen de fin d'année).

## 5. Détails techniques (outils Claude)

- Création d'un doc : `create_from_type` avec le type Docs (`c8f0b311-af6a-4d22-a07b-61eb818fc35d`), puis `batch` avec `container.create` (nom, URL de l'artifact, markdown complet du trimestre 1).
- Ajout des trimestres 2 et 3 : `update`, opération `insert` à la fin de la racine (`target {"kind":"root"}`, `side "end"`), source markdown en ligne.
- Export : outil `export` du doc au format `markdown`.
- Écriture sur le disque : l'utilisateur doit autoriser l'accès au disque `D:\` dans l'app Claude de bureau ; ensuite les fichiers sont écrits dans ce dossier.
- Écrire de façon compacte : chaque appel renvoie beaucoup de texte, donc un trimestre par appel.

## 6. Avancement

| Classe | Français | Maths | SVT | Physique-Chimie | Anglais | Histoire-Géo |
|---|---|---|---|---|---|---|
| 6e | à refaire* | à refaire* | à refaire* | à refaire* | à refaire* | à refaire* |
| 5e | fait | fait | fait | fait | fait | fait |
| 4e | fait | fait | fait | fait | fait | fait |

Mettre ce tableau à jour à chaque matière terminée.

\* Le 1er décembre 2026, le dossier ne contenait aucun fichier .md : les cours de 6e marqués « fait » auparavant n'ont pas été retrouvés (ni sur le disque, ni dans les docs Claude). La 5e (y compris Français et Maths) et la 4e ont été entièrement réécrites ce jour-là, à raison de 12 leçons et 3 devoirs corrigés par matière, chaque fichier portant un encadré « À vérifier » car les programmes INRAP complets n'étaient pas consultables en ligne.

## 7. Points de vigilance

- Une leçon n'utilise que des notions déjà vues (ex. : pas de multiplication de nombres relatifs avant la 4e).
- Les corrigés donnent le calcul, pas seulement le résultat.
- Ne pas reproduire de textes d'auteurs protégés : écrire des textes originaux ou citer seulement le titre de l'œuvre.
- Langue : français soutenu mais accessible pour des élèves de 11 à 14 ans.
