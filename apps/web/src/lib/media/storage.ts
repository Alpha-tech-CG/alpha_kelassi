/**
 * Stockage des fichiers générés (MP4, MP3, sous-titres).
 *
 * Lot 1 : aucun fichier n'est encore produit ; les liens valent null.
 * Lot 3 : S3 (le compartiment de Remotion Lambda), liens signés de courte
 * durée — l'élève ne voit jamais une URL publique permanente.
 */

export function isStorageConfigured(): boolean {
  return Boolean(process.env['MEDIA_S3_BUCKET'] && process.env['MEDIA_AWS_REGION'])
}

/** Lien de téléchargement temporaire, ou null si le stockage n'est pas branché. */
export async function signAssetUrl(_storageKey: string): Promise<string | null> {
  if (!isStorageConfigured()) return null
  return null
}
