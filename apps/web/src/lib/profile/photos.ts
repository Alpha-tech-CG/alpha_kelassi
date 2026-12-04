/**
 * Photos de profil et de couverture (migr 087).
 *
 * L'appli dépose le fichier dans le bucket privé `profile-media`, sous
 * `<user_id>/<avatar|cover>-<suffixe>.<ext>`, puis appelle POST /api/profile/photo.
 * Ce module ne contient que la logique pure (testée) : validation du chemin.
 */

export const PROFILE_MEDIA_BUCKET = 'profile-media'

export type ProfilePhotoKind = 'avatar' | 'cover'

export const PHOTO_COLUMN: Record<ProfilePhotoKind, 'avatar_path' | 'cover_path'> = {
  avatar: 'avatar_path',
  cover: 'cover_path',
}

/** Date du dernier refus de modération, par type de photo (migr 091). */
export const PHOTO_REJECTED_COLUMN: Record<ProfilePhotoKind, 'avatar_rejected_at' | 'cover_rejected_at'> = {
  avatar: 'avatar_rejected_at',
  cover: 'cover_rejected_at',
}

const MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
}

/**
 * Vérifie qu'un chemin appartient bien à l'élève et au bon type de photo.
 * Renvoie le type MIME attendu, ou null si le chemin est refusé.
 * Même motif que la politique de dépôt du bucket (migr 087).
 */
export function validateProfilePhotoPath(path: string, userId: string, kind: ProfilePhotoKind): string | null {
  const m = /^([0-9a-f-]{36})\/(avatar|cover)-([A-Za-z0-9_-]{6,64})\.(jpg|jpeg|png|webp)$/.exec(path)
  if (!m) return null
  if (m[1] !== userId.toLowerCase() || m[2] !== kind) return null
  return MIME_BY_EXT[m[4]!] ?? null
}
