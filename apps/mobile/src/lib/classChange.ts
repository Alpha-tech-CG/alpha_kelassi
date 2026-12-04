/**
 * Changement de classe par l'élève — cas particulier.
 *
 * La classe est verrouillée après l'inscription pour tous les élèves (anti-triche,
 * migrations 081/090) : normalement, seule l'équipe Cognix peut la changer. Ces
 * comptes-là ont, à leur demande, le droit de la changer eux-mêmes dans l'app.
 *
 * Cette liste ne sert qu'à afficher le bouton : le serveur revérifie l'adresse
 * (`PATCH /api/account/class`). Tenir les deux listes identiques.
 */
const SELF_CLASS_CHANGE_EMAILS = new Set([
  'blanchemouniet@gmail.com',
  'fresneilm139@gmail.com',
  'ndialysa7@gmail.com',
])

export function canChangeOwnClass(email: string | null | undefined): boolean {
  return SELF_CLASS_CHANGE_EMAILS.has((email ?? '').trim().toLowerCase())
}
