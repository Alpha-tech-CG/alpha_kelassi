// Corrections ciblées du lot 2 (droit, géographie, histoire, philosophie, vie d'entreprise,
// anglais), appliquées avant la remise en forme. Les leçons réécrites à la main (passages
// illisibles de l'original) sont dans specs/lot2/<id8>.md.
const img = (key) => `\n\n{{img:${key}}}\n\n`
const table = (rows) => `| Notion | Définition minimale |\n|---|---|\n${rows.map(([a, b]) => `| ${a} | ${b} |`).join('\n')}\n`

export default {
  // ── Philosophie G2 ──
  // Fiches I à III : le tableau « Notion / Définition » était cassé à l'import (cellules
  // collées, barres et astérisques égarés) ; refait sur le modèle des fiches IV à VI.
  '1efe2203': [
    [/(## Introduction\n\n[^\n]+\n)/, `$1${img('philo-g2-1')}`],
    [/## ★ FICHE DE RÉVISION — CHAPITRE I\n\nÀ retenir absolument\n[\s\S]*?\n\nCitations/, `## ★ Fiche de révision — chapitre I\n\n**À retenir absolument**\n\n${table([
      ['**Philosophie** (étymologie)', '*Philein* (aimer) + *sophia* (sagesse) = amour de la sagesse'],
      ['**Philosophe**', 'Celui qui aime et recherche la sagesse, sans jamais prétendre la posséder (Pythagore)'],
      ['**Passage du *mythos* au *logos***', 'Passage d’une explication du monde par les mythes à une explication rationnelle (VIᵉ siècle av. J.-C., Ionie)'],
      ['**Discours explicite**', 'Qui justifie et définit tout, refuse l’implicite de l’opinion commune'],
      ['**Discours individuel**', 'Porté par un auteur identifié, à l’opposé du mythe anonyme et collectif'],
      ['**Discours rationnel**', 'Fondé sur la raison seule, argumenté et discutable — à l’opposé de la foi (religion)'],
      ['**Discours libre**', 'Ne dépend d’aucune autorité, questionne tout, y compris lui-même ; désintéressé'],
    ])}\nCitations`],
  ],
  c8c1b87f: [
    [/(## Introduction\n\n[^\n]+\n)/, `$1${img('philo-g2-2')}`],
    [/## ★ FICHE DE RÉVISION — CHAPITRE II\n\nÀ retenir absolument\n[\s\S]*?\n\n\nAuteurs et/, `## ★ Fiche de révision — chapitre II\n\n**À retenir absolument**\n\n${table([
      ['**Conscience spontanée**', 'Fait d’être conscient de ce qui se passe en soi et autour de soi'],
      ['**Conscience réfléchie**', 'Capacité de se prendre soi-même pour objet de jugement moral'],
      ['**Cogito** (Descartes)', '« Je pense, donc je suis » — la conscience comme première certitude'],
      ['**Inconscient** (Freud)', 'Partie du psychisme qui échappe à la conscience mais agit sur elle'],
      ['**Passion**', 'État affectif intense et durable, subi plutôt que choisi (*pati* = subir)'],
      ['**Conatus** (Spinoza)', 'Effort par lequel tout être persévère dans son existence, à la source des passions'],
      ['**Ruse de la raison** (Hegel)', 'La raison universelle se réalise à travers les passions particulières des individus'],
    ])}\nAuteurs et`],
  ],
  '3b8f49db': [
    [/(## Introduction\n\n[^\n]+\n)/, `$1${img('philo-g2-3')}`],
    [/## Fiche de révision\n\n\|Notion[\s\S]*?\n\n\n\nFormules à/, `## ★ Fiche de révision — chapitre III\n\n**À retenir absolument**\n\n${table([
      ['**Connaissance**', 'Rapport fondé et justifié entre un sujet et un objet, distinct de l’opinion et de la croyance'],
      ['**Rationalisme**', 'La connaissance vient de la raison (Descartes, Leibniz)'],
      ['**Empirisme**', 'La connaissance vient de l’expérience sensible ; esprit = table rase (Locke, Hume)'],
      ['**Criticisme**', 'Synthèse kantienne : expérience (matière) + catégories de l’entendement (forme)'],
      ['**Falsifiabilité**', 'Une théorie scientifique doit pouvoir être réfutée par l’expérience (Popper)'],
      ['**Vérité**', 'Adéquation entre le jugement et la réalité (Aristote)'],
      ['**Vérités de raison / de fait**', 'Nécessaires et *a priori* / contingentes et *a posteriori* (Leibniz)'],
    ])}\nFormules à`],
  ],

  // ── Géographie G2 (copies liées en G3 et BG) ──
  // Chap. 1 : le capitalisme a fait la puissance de l'Amérique du Nord, pas de l'Afrique du Nord.
  '0a5124c0': [
    ['l’Europe de l’Ouest, l’Afrique du Nord et le Japon ont pu', 'l’Europe de l’Ouest, l’Amérique du Nord et le Japon ont pu'],
    ['l’essor économique de l’Europe de l’Ouest, de l’Afrique du Nord et du Japon', 'l’essor économique de l’Europe de l’Ouest, de l’Amérique du Nord et du Japon'],
    [/(\n## I\. Qu’est-ce que le système capitaliste)/, `${img('geo-guerre-froide')}$1`],
  ],
  // Chap. 2 : ce sont les pays du Sud qui manquent de capitaux.
  '16c3dff7': [
    ['Les pays du Nord manquent de capitaux', 'Les pays du Sud manquent de capitaux'],
    ['Manque de capitaux au Nord', 'Manque de capitaux au Sud'],
    [/(\n## I\. Comment fonctionnent les relations économiques)/, `${img('geo-ligne-brandt')}$1`],
  ],
  // Chap. 3 : le NOEM est proclamé par l'Assemblée générale de l'ONU en 1974 (proposé en 1973).
  bff82ec7: [
    ['repris par l’ONU en 1973', 'repris par l’ONU en 1974'],
  ],
  f3f4abef: [[/(II-3\. Les transports\n)/, `$1${img('geo-porte-conteneurs')}`]],
  '500800f8': [
    [/(### 1\.\s+Une eau abondante[^\n]*\n)/, `$1${img('geo-bassin-congo')}`],
    [/(### 1\.\s+Une population majoritairement jeune[^\n]*\n)/, `$1${img('geo-pyramide-congo')}`],
  ],
  '760e5f96': [[/(1-1\. Qu’est-ce que l’agriculture traditionnelle \?\n)/, `$1${img('geo-manioc')}`]],
  fadd5ff0: [[/(Comment s’organise l’exploitation forestière \?\n)/, `$1${img('cn-bois')}`]],
  '58fc0ede': [
    [/(et du tourisme\. Ces secteurs rencontrent cependant plusieurs difficultés\.\n)/, `$1${img('geo-odzala')}`],
    [/(1\.3\. Comment se présente le réseau ferroviaire \?\n)/, `$1${img('geo-cfco')}`],
  ],

  // ── Histoire G2 : conférences inter-alliées, ONU ──
  '192371a2': [
    ['Pendant et après la deuxième guerre mondiale les alliés ont organisé plusieurs conférences diplomatiques', 'Pendant et après la Seconde Guerre mondiale, les Alliés ont organisé plusieurs conférences diplomatiques.'],
    [/## SECTION 1 — la conférences de L'ATLANTIQUE \(AOÛT 1941\)\n/, `## Section 1 — La conférence de l’Atlantique (août 1941)\n${img('hist-atlantique')}`],
    [/Précisément sur «[^»]*»Participants/, 'Participants'],
    [/(SECTION 5 — LA CONFÉRENCE DE YALTA \(FÉVRIER 1945\)\n)/, `$1${img('hist-yalta')}`],
  ],
  f73ef40c: [[/(### B\. La naissance officielle de l’ONU\n)/, `$1${img('hist-assemblee')}`]],
  bf6e896e: [[/(### B\. Le Conseil de sécurité\n)/, `$1${img('hist-conseil')}`]],
  '1d9b6442': [
    [/^Chapitre 4: Les œuvres de l’ONU\s*\n/, ''],
    [/(A\. Les réussites sur le plan politique[^\n]*\n)/, `$1${img('hist-casques-bleus')}`],
  ],

  // ── Histoire Tle A/C/D, reprise en G2/G3/BG (mêmes textes) ──
  ef254fe0: [[/(## I- Définition de la guerre froide\n)/, `$1${img('geo-guerre-froide')}`]],
  '326fcf7b': [[/(Le problème de Berlin ou blocus de Berlin\n)/, `$1${img('hist-pont-aerien')}`]],
  // Coexistence pacifique : la crise de Cuba était recopiée deux fois (avec un bout du
  // paragraphe sur Berlin entre les deux) ; Khrouchtchev arrive au pouvoir après la mort de Staline.
  '8b56884a': [
    [/\n\n### 3\) La crise de Cuba \(1962\)\n\nLa crise de Cuba, en octobre 1962 est la plus grave de la co-existence pacifique\.\nElle[\s\S]*?\n\nBerlin et entraîne ainsi la séparation de nombreuses familles\. Les occidentaux condamne cette entreprise qu'il qualifie de mur de la honte\./, ''],
    ["Les occidentaux condamne cette entreprise qu'il qualifie de mur de la honte.", 'Les Occidentaux condamnent cette entreprise, qu’ils qualifient de « mur de la honte ».'],
    ['♠︎ Aux USA', '**Aux États-Unis**'],
    ['♠︎ En URSS', '**En URSS**'],
    ['le général EISENHOWER, arrive au pouvoir', 'le général Eisenhower arrive au pouvoir'],
    ['Il met fin au Maccarthysme', 'Il met fin au maccarthysme'],
    ['En mars 1953, KHROUCHTCHEV arrive au pouvoir, il entreprend', 'Après la mort de Staline (mars 1953), Khrouchtchev arrive au pouvoir. Il entreprend'],
    ["2/- La course aux armements : L'équilibre de la terreur", "### 2) La course aux armements : l'équilibre de la terreur"],
    [/(1- Les changements politiques aux USA et URSS\n)/, `$1${img('hist-vienne-1961')}`],
  ],
  '1253378b': [[/(## I- La décolonisation pacifique\n)/, `$1${img('hist-decolonisation')}`]],
  '4389f6d0': [[/(2- Le conseil de sécurité\n)/, `$1${img('hist-conseil')}`]],
  '1be989f8': [[/(1- Au plan politique\n)/, `$1${img('hist-casques-bleus')}`]],

  // ── Philosophie G2 : planche des penseurs du chapitre après l'introduction ──
  dd5ed521: [[/^(Introduction\n\n[^\n]+\n)/, `$1${img('philo-g2-4')}`]],
  a92635c1: [[/^(Introduction\n\n[^\n]+\n)/, `$1${img('philo-g2-5')}`]],
  '6f573f96': [[/^(Introduction\n\n[^\n]+\n)/, `$1${img('philo-g2-6')}`]],

  // ── Anglais G2 : chap. 2, une lettre « U » égarée sous le titre ──
  '51e4d184': [[/^U\n/, '']],

  // ── Vie d'entreprise ──
  '2fbc0558': [[/(#### 2\. L'équilibre de courte période\n)/, `$1${img('ve-offre-demande')}`]],

  // ── Droit commercial G2 (copies liées en G3 et BG) ──
  // Introduction, chap. 1, 2 et 3 réécrits à la main : specs/lot2/<id8>.md.
  // Chap. 4 et 5 : les articles de l'AUDCG cités en encadré.
  '57d1db54': [
    [/INTRODUCTION\s*\n+### Qu’est-ce que le commerce \?/, '## Introduction : qu’est-ce que le commerce ?'],
    [/^(Article \d+ AUDCG)\s*:\s*(«[^\n]+)$/gm, '\n> **🏛️ $1**\n>\n> $2\n'],
  ],
  '3ec739a6': [
    [/^(Article \d+ AUDCG)\s*:\s*(«[^\n]+)$/gm, '\n> **🏛️ $1**\n>\n> $2\n'],
  ],
}
