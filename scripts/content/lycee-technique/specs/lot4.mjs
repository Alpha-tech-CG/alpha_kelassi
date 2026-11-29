// Lot 4 : mathématiques du lycée technique.
//
// Mathématiques financières (G2, copies liées en G3 et BG) : les 15 leçons sont réécrites à la
// main dans specs/lot4/<id8>.md. Les formules étaient en texte brut, avec des exposants perdus
// (« C0 (1 + i)n »). Le chapitre 2 contenait deux fois le même cours : le doublon devient une
// fiche de révision.
//
// Mathématiques générales (G2/G3/BG/R) : trop abîmées pour une remise en forme automatique
// (limites sans « x → a », racines coupées, systèmes éclatés). Elles sont réécrites chapitre
// par chapitre dans specs/lot4/ ; tant qu'un chapitre n'est pas prêt, il reste ignoré ici.
import { existsSync } from 'fs'

const MATHS_GENERALES = ['6306fc5f', '1f8384eb', 'f3e2afee', '4d8d806f', 'fbe21393', '036e54e8', '188b137c', '5c9fae9d', '6867840f', '396b7b28']
const ready = (k) => existsSync(new URL(`./lot4/${k}.md`, import.meta.url))

export default {
  // un chapitre de maths générales n'est publié qu'une fois réécrit
  __skip: MATHS_GENERALES.filter((k) => !ready(k)),
}

// Titres des leçons et des chapitres après réécriture (appliqués par specs/lot4-titres.mjs).
export const TITLES = {
  lessons: {
    '554ee82d': ['Les intérêts simples', 'cours'],
    '8a7d0da1': ['Les progressions arithmétiques', 'cours'],
    '675f9c65': ['Les progressions géométriques', 'cours'],
    cdafff56: ['Exercices : progressions arithmétiques (1 à 8)', 'cours'],
    '279cbc89': ['Corrigés : progressions arithmétiques', 'cours'],
    fc07a6a8: ['Exercices : progressions géométriques (9 à 15)', 'cours'],
    '99c6f874': ['Corrigés : progressions géométriques', 'cours'],
    '31a3796a': ['Exercices mêlant les deux progressions (16 à 21)', 'cours'],
    c498cde8: ['Corrigés : exercices mêlant les deux progressions', 'cours'],
    c21c7de0: ['Problèmes d’application et exercices de synthèse (22 à 35)', 'cours'],
    '8446d493': ['Corrigés : problèmes d’application et synthèse', 'cours'],
    '9f039b3e': ['Les intérêts composés', 'cours'],
    df8778c3: ['Fiche de révision — Les intérêts composés', 'resume'],
    '3158d346': ['L’escompte à intérêts composés et l’équivalence des effets', 'cours'],
    cee2597e: ['Les annuités', 'cours'],
  },
  chapters: {
    '9ec0ca52-7daf-4ec7-ac8e-25dfd2835fb2': 'Chapitre 1 — Les intérêts simples et les progressions',
    'cf328a6b-ef80-47e8-9f1a-8cd106995fb9': 'Chapitre 2 — Les intérêts composés',
    '28e53182-9cce-4779-8a3d-614c497424b5': 'Chapitre 3 — L’escompte à intérêts composés et l’équivalence des effets',
    '0a7bdf2c-439f-4f73-bbe2-3df1fdb8bb3e': 'Chapitre 4 — Les annuités',
  },
}
