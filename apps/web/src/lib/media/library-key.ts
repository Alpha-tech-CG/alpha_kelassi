import { createHash } from 'node:crypto'
import { MEDIA_LIBRARY_VERSION, type MediaContentType } from '@alpha-kelassi/types'

/**
 * Clé de la bibliothèque partagée (module pur, testé par node --test) : deux
 * demandes ont la même clé si et seulement si elles donneraient le même
 * fichier. Elle contient :
 *   - ce qui est demandé : type, chapitre, partie, voix ; pour une vidéo, le
 *     style, les formats, le quiz et les sous-titres ; la langue ;
 *   - l'empreinte du texte du cours (un cours modifié est produit à nouveau) ;
 *   - la version de bibliothèque du type (changer de style = nouvelle version).
 */

export interface LibraryKeyInput {
  contentType: MediaContentType
  chapterId: string
  partKey: string | null
  voiceId: string
  style: string
  formats: string[]
  includeQuiz: boolean
  includeSubtitles: boolean
  language: string
  sourceText: string
}

export function sourceHash(text: string): string {
  return createHash('sha256').update(text.normalize('NFC').replace(/\s+/g, ' ').trim()).digest('hex')
}

export function libraryCacheKey(input: LibraryKeyInput, version = MEDIA_LIBRARY_VERSION[input.contentType]): string {
  const video = input.contentType === 'video'
  const parts = {
    v: version,
    t: input.contentType,
    c: input.chapterId.toLowerCase(),
    p: input.partKey ?? '*',
    voice: input.voiceId,
    // Le style et les options d'affichage ne changent qu'une vidéo.
    style: video ? input.style : null,
    formats: video ? [...new Set(input.formats)].sort() : [],
    quiz: video ? input.includeQuiz : false,
    subs: video ? input.includeSubtitles : false,
    lang: input.language,
    src: sourceHash(input.sourceText),
  }
  return `${input.contentType}:v${version}:${createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0, 40)}`
}

/** Dossier des fichiers d'une entrée de bibliothèque dans le stockage. */
export function libraryFolder(cacheKey: string): string {
  return `library/${cacheKey.replace(/[^a-z0-9]+/gi, '-')}`
}
