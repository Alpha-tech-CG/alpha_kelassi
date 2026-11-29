import { NextResponse, after } from 'next/server'
import { MEDIA_LIMITS, MEDIA_PROGRESS_FLOOR, MEDIA_STYLE_META, mediaCreditCost } from '@alpha-kelassi/types'
import { authenticate } from '@/lib/supabase/api'
import { supabaseAdmin } from '@/lib/admin-guard'
import { rateLimit, tooMany } from '@/lib/rate-limit'
import { getEntitlements, readUsage } from '@/lib/subscription/server'
import { CreateGenerationSchema, effectiveFormats, firstIssue } from '@/lib/media/requests'
import { extractChapter, extractLesson, extractPastedText, extractPdf, type ExtractedSource } from '@/lib/media/extract'
import { advanceJob } from '@/lib/media/jobs'
import { isStudioEnabled } from '@/lib/media/credits'
import { isLlmConfigured } from '@/lib/media/llm'
import { toJobView, type MediaJobRow } from '@/lib/media/job-view'
import { MediaError, logMedia, mediaErrorBody, toMediaError } from '@/lib/media/errors'

export const maxDuration = 300

const unauthorized = () => NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Connecte-toi pour continuer.' } }, { status: 401 })

/**
 * POST /api/generation — crée une demande de génération (vidéo, podcast ou les deux).
 *
 * Corps JSON, ou multipart/form-data pour un PDF (champ `file` + champ
 * `payload` contenant le JSON). Le texte du cours est extrait tout de suite,
 * avec les droits de l'élève ; l'écriture du script part en arrière-plan.
 * Rien n'est débité ici : les crédits sont réservés à la validation du script.
 *
 * Réponse 201 : { data: { jobId, status, creditsCost, clipped } }
 */
export async function POST(req: Request) {
  const { user, supabase } = await authenticate(req)
  if (!user) return unauthorized()

  try {
    if (!isStudioEnabled()) throw new MediaError('STUDIO_DISABLED')
    if (!isLlmConfigured()) throw new MediaError('LLM_NOT_CONFIGURED')
    if (!(await rateLimit(`media:create:${user.id}`, 10, 3600))) return tooMany()

    // ── Lecture du corps (JSON ou multipart) ──────────────────────────────
    let payload: unknown
    let file: File | null = null
    const contentType = req.headers.get('content-type') ?? ''
    if (contentType.startsWith('multipart/form-data')) {
      const declared = Number(req.headers.get('content-length') ?? 0)
      if (declared > MEDIA_LIMITS.pdfMaxBytes + 64 * 1024) throw new MediaError('PDF_TOO_LARGE')
      const form = await req.formData()
      const raw = form.get('payload')
      payload = typeof raw === 'string' ? JSON.parse(raw) : null
      const f = form.get('file')
      file = f instanceof File ? f : null
    } else {
      payload = await req.json().catch(() => null)
    }

    const parsed = CreateGenerationSchema.safeParse(payload)
    if (!parsed.success) {
      return NextResponse.json({ error: { code: 'INVALID_BODY', message: firstIssue(parsed.error) } }, { status: 400 })
    }
    const body = parsed.data

    if (!MEDIA_STYLE_META[body.style].available) throw new MediaError('STYLE_UNAVAILABLE')
    const { data: voice } = await supabaseAdmin.from('media_voices')
      .select('id, languages').eq('id', body.voiceId).eq('is_active', true).maybeSingle()
    if (!voice) throw new MediaError('VOICE_UNAVAILABLE')

    // ── Extraction du texte ────────────────────────────────────────────────
    let source: ExtractedSource
    if (body.sourceType === 'chapter') source = await extractChapter(supabase, body.courseSourceId)
    else if (body.sourceType === 'lesson') source = await extractLesson(supabase, body.courseSourceId)
    else if (body.sourceType === 'text') source = extractPastedText(body.title, body.text)
    else {
      if (!file) throw new MediaError('PDF_INVALID', 'fichier absent')
      if (file.size > MEDIA_LIMITS.pdfMaxBytes) throw new MediaError('PDF_TOO_LARGE')
      const title = body.title || file.name.replace(/\.pdf$/i, '')
      source = await extractPdf(title, Buffer.from(await file.arrayBuffer()))
    }

    const formats = effectiveFormats(body)
    const wantVideo = body.contentType !== 'podcast'
    const wantPodcast = body.contentType !== 'video'
    const creditsCost = mediaCreditCost({ durationMinutes: body.duration, wantVideo, wantPodcast, formats })

    const { data: job, error } = await supabaseAdmin.from('media_generation_jobs').insert({
      user_id: user.id,
      source_type: body.sourceType,
      source_id: body.sourceType === 'chapter' || body.sourceType === 'lesson' ? body.courseSourceId : null,
      source_title: source.title,
      source_text: source.text,
      source_rights_confirmed: body.sourceType === 'text' || body.sourceType === 'pdf',
      language: body.language,
      style: body.style,
      voice_id: body.voiceId,
      duration_minutes: body.duration,
      formats,
      want_video: wantVideo,
      want_podcast: wantPodcast,
      include_quiz: body.includeQuiz,
      include_subtitles: body.includeSubtitles,
      status: 'scripting',
      current_step: 'script',
      progress: MEDIA_PROGRESS_FLOOR.scripting,
      credits_cost: creditsCost,
    }).select('id, status').single()
    if (error || !job) throw new MediaError('INTERNAL', error?.message ?? 'insertion impossible')

    const jobId = (job as { id: string }).id
    logMedia('job_created', { jobId, userId: user.id, sourceType: body.sourceType, duration: body.duration, contentType: body.contentType, chars: source.text.length })
    after(() => advanceJob(jobId))

    return NextResponse.json({
      data: { jobId, status: (job as { status: string }).status, creditsCost, clipped: source.clipped },
    }, { status: 201 })
  } catch (raw) {
    if (raw instanceof SyntaxError) {
      return NextResponse.json({ error: { code: 'INVALID_BODY', message: 'requête : JSON invalide' } }, { status: 400 })
    }
    const err = toMediaError(raw)
    logMedia('job_create_failed', { userId: user.id, code: err.code, detail: err.detail })
    return NextResponse.json(mediaErrorBody(err), { status: err.status })
  }
}

/**
 * GET /api/generation — les dernières générations de l'élève et ses crédits.
 * Réponse : { data: { jobs: MediaJobView[] (sans script), credits } }
 */
export async function GET(req: Request) {
  const { user } = await authenticate(req)
  if (!user) return unauthorized()

  const ent = await getEntitlements(user.id)
  const [{ data }, usage] = await Promise.all([
    supabaseAdmin.from('media_generation_jobs')
      .select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(30),
    readUsage(ent, 'media_credits').catch(() => null),
  ])

  return NextResponse.json({
    data: {
      jobs: ((data ?? []) as MediaJobRow[]).map((j) => toJobView(j, [], { includeScript: false })),
      credits: usage && {
        used: usage.used,
        limit: usage.limit === null ? null : usage.limit + usage.bonus,
        remaining: usage.remaining,
        period: usage.period,
        message: usage.message,
      },
      studioEnabled: isStudioEnabled(),
    },
  })
}
