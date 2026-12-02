import { NextResponse } from 'next/server'
import { z } from 'zod'
import { authenticate } from '@/lib/supabase/api'
import { chapterParts } from '@/lib/media/extract'
import { mediaErrorBody, toMediaError } from '@/lib/media/errors'

/**
 * GET /api/generation/parts?chapterId=<uuid> — parties d'un chapitre que
 * l'élève peut choisir pour un podcast ou une vidéo ciblés (leçons et
 * intertitres). Lu avec les droits de l'élève (RLS).
 *
 * Réponse : { data: { title, parts: [{ key, title, level, chars }] } }
 */
export async function GET(req: Request) {
  const { user, supabase } = await authenticate(req)
  if (!user) return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Connecte-toi pour continuer.' } }, { status: 401 })
  const chapterId = new URL(req.url).searchParams.get('chapterId') ?? ''
  if (!z.string().uuid().safeParse(chapterId).success) {
    return NextResponse.json({ error: { code: 'INVALID_BODY', message: 'chapitre invalide' } }, { status: 400 })
  }
  try {
    const data = await chapterParts(supabase, chapterId)
    return NextResponse.json({ data }, { headers: { 'Cache-Control': 'private, max-age=300' } })
  } catch (raw) {
    const err = toMediaError(raw)
    return NextResponse.json(mediaErrorBody(err), { status: err.status })
  }
}
