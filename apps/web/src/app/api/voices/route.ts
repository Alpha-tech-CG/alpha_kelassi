import { NextResponse } from 'next/server'
import type { MediaVoice } from '@alpha-kelassi/types'
import { authenticate } from '@/lib/supabase/api'

/**
 * GET /api/voices — voix proposées dans le Studio, avec leurs métadonnées
 * (genre, ton, langues, extrait à écouter quand il existe). L'identifiant du
 * fournisseur reste côté serveur.
 */
export async function GET(req: Request) {
  const { user, supabase } = await authenticate(req)
  if (!user) return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Connecte-toi pour continuer.' } }, { status: 401 })

  const { data, error } = await supabase
    .from('media_voices' as never)
    .select('id, kind, label, gender, tone, description, languages, sample_url')
    .eq('is_active', true)
    .order('order_index')
  if (error) {
    return NextResponse.json({ error: { code: 'VOICES_UNAVAILABLE', message: 'Les voix ne sont pas disponibles pour le moment.' } }, { status: 503 })
  }
  return NextResponse.json(
    { data: (data ?? []) as unknown as MediaVoice[] },
    { headers: { 'Cache-Control': 'private, max-age=300' } },
  )
}
