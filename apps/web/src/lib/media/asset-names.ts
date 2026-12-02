/** Noms et clés des fichiers du Studio. Module pur : testé par node --test. */

/* ── Objets S3 (rendus Remotion) : clé stockée sous la forme s3://bucket/key ── */

export function s3StorageKey(bucket: string, key: string): string {
  return `s3://${bucket}/${key}`
}

export function parseS3StorageKey(storageKey: string): { bucket: string; key: string } | null {
  const m = /^s3:\/\/([^/]+)\/(.+)$/.exec(storageKey)
  return m ? { bucket: m[1]!, key: m[2]! } : null
}

/** Nom de fichier proposé au téléchargement. */
export function downloadName(kind: string, format: string | null, title: string): string {
  const base = title.normalize('NFD').replace(/\p{Mn}/gu, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'cognix'
  const ext: Record<string, string> = {
    video: `${format ? `-${format.replace(':', 'x')}` : ''}.mp4`,
    podcast: '-podcast.mp3',
    subtitles_vtt: '.vtt',
    subtitles_srt: '.srt',
    transcript: '-transcription.txt',
    summary: '-resume.txt',
  }
  return `${base}${ext[kind] ?? ''}`
}
