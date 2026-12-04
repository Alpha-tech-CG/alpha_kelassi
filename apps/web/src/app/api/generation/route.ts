import { NextResponse, after } from 'next/server'
import { MEDIA_LIBRARY_VERSION, MEDIA_LIMITS, MEDIA_PROGRESS_FLOOR, MEDIA_STYLE_META, autoDurationMinutes, mediaCreditCost } from '@alpha-kelassi/types'
import { authenticate } from '@/lib/supabase/api'
import { supabaseAdmin } from '@/lib/admin-guard'
import { rateLimit, tooMany } from '@/lib/rate-limit'
import { getEntitlements, readUsage } from '@/lib/subscription/server'
import { CreateGenerationSchema, effectiveFormats, firstIssue } from '@/lib/media/requests'
import { extractChapter, extractLesson, extractPastedText, extractPdf, type ExtractedSource } from '@/lib/media/extract'
import { advanceJob } from '@/lib/media/jobs'
import { completeFromLibrary, findActiveProducer, findLibraryEntry } from '@/lib/media/library'
import { libraryCacheKey, sourceHash } from '@/lib/media/library-key'
import { missingCapability } from '@/lib/media/pipeline'
import { isStudioEnabled } from '@/lib/media/credits'
import { isLlmConfigured } from '@/lib/media/llm'
import { toJobView, type LibraryMeta, type MediaJobRow } from '@/lib/media/job-view'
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
      .select('id, languages, kind').eq('id', body.voiceId).eq('is_active', true).maybeSingle()
    // Un podcast se fait avec un duo d'animateurs, une vidéo avec une voix off.
    if (!voice || (voice.kind === 'duo') !== (body.contentType === 'podcast')) throw new MediaError('VOICE_UNAVAILABLE')

    const wantVideo = body.contentType === 'video'
    const wantPodcast = body.contentType === 'podcast'
    const formats = effectiveFormats(body)

    // ── Extraction du texte (chapitre entier, ou la partie choisie) ────────
    let source: ExtractedSource
    let isPart = false
    if (body.sourceType === 'chapter') {
      const chapter = await extractChapter(supabase, body.courseSourceId, body.part)
      source = chapter
      isPart = chapter.isPart
    } else if (body.sourceType === 'lesson') {
      source = await extractLesson(supabase, body.courseSourceId)
      isPart = true
    } else if (body.sourceType === 'text') source = extractPastedText(body.title, body.text)
    else {
      if (!file) throw new MediaError('PDF_INVALID', 'fichier absent')
      if (file.size > MEDIA_LIMITS.pdfMaxBytes) throw new MediaError('PDF_TOO_LARGE')
      const title = body.title || file.name.replace(/\.pdf$/i, '')
      source = await extractPdf(title, Buffer.from(await file.arrayBuffer()))
    }

    // Durée : celle demandée (anciens écrans), sinon choisie d'après la longueur du texte.
    const duration = body.duration ?? autoDurationMinutes(body.contentType, source.text.length, isPart)

    const baseRow = {
      user_id: user.id,
      source_type: body.sourceType,
      source_id: body.sourceType === 'chapter' || body.sourceType === 'lesson' ? body.courseSourceId : null,
      source_title: source.title,
      source_text: source.text,
      source_rights_confirmed: body.sourceType === 'text' || body.sourceType === 'pdf',
      language: body.language,
      style: body.style,
      voice_id: body.voiceId,
      duration_minutes: duration,
      formats,
      want_video: wantVideo,
      want_podcast: wantPodcast,
      include_quiz: body.includeQuiz,
      include_subtitles: body.includeSubtitles,
    }

    // ── Bibliothèque partagée : un cours du programme déjà produit est livré tel quel ──
    let cacheKey: string | null = null
    let libraryMeta: LibraryMeta = {}
    if (body.sourceType === 'chapter') {
      const partKey = body.part ?? null
      cacheKey = libraryCacheKey({
        contentType: body.contentType, chapterId: body.courseSourceId, partKey, voiceId: body.voiceId,
        style: body.style, formats, includeQuiz: body.includeQuiz, includeSubtitles: body.includeSubtitles,
        language: body.language, sourceText: source.text,
      })
      libraryMeta = { partKey, sourceHash: sourceHash(source.text), libraryVersion: MEDIA_LIBRARY_VERSION[body.contentType] }
      const entry = await findLibraryEntry(cacheKey)
      if (entry) {
        // Déjà produit : prêt tout de suite, 0 crédit, aucun appel à l'IA.
        const { data: row, error: insertError } = await supabaseAdmin.from('media_generation_jobs').insert({
          ...baseRow, cache_key: cacheKey, library_meta: libraryMeta,
          status: 'queued', current_step: 'upload', progress: 95, credits_cost: 0,
        }).select('*').single()
        if (insertError || !row) throw new MediaError('INTERNAL', insertError?.message ?? 'insertion impossible')
        const done = await completeFromLibrary(row as MediaJobRow, entry)
        logMedia('job_created', { jobId: (row as { id: string }).id, userId: user.id, fromLibrary: true, contentType: body.contentType })
        return NextResponse.json({
          data: { jobId: (row as { id: string }).id, status: done?.status ?? 'completed', creditsCost: 0, duration: entry.duration_minutes, clipped: source.clipped, fromLibrary: true },
        }, { status: 201 })
      }
    }

    // Vérifié AVANT d'écrire le script : rien ne sert de le faire si la voix
    // n'est pas ouverte ou si l'élève n'a plus assez de crédits.
    const ent = await getEntitlements(user.id)
    const missing = missingCapability({ want_video: wantVideo, want_podcast: wantPodcast }, { isAdmin: ent.isAdmin })
    if (missing) throw new MediaError(missing)
    const creditsCost = mediaCreditCost({ durationMinutes: duration, wantVideo, wantPodcast, formats })
    if (!creditsCost) throw new MediaError('DURATION_INVALID')
    const usage = await readUsage(ent, 'media_credits').catch(() => null)
    if (usage && usage.remaining !== null && usage.remaining < creditsCost) throw new MediaError('QUOTA_EXCEEDED', `${usage.remaining} < ${creditsCost}`)

    // Même production déjà en cours (un autre élève, à l'instant) : on attend son résultat.
    const producer = cacheKey ? await findActiveProducer(cacheKey) : null
    const { data: job, error } = await supabaseAdmin.from('media_generation_jobs').insert({
      ...baseRow,
      cache_key: cacheKey,
      library_meta: producer ? { ...libraryMeta, followJobId: producer } : libraryMeta,
      status: producer ? 'queued' : 'scripting',
      current_step: 'script',
      progress: producer ? MEDIA_PROGRESS_FLOOR.extracting : MEDIA_PROGRESS_FLOOR.scripting,
      credits_cost: creditsCost,
    }).select('id, status').single()
    if (error || !job) throw new MediaError('INTERNAL', error?.message ?? 'insertion impossible')

    const jobId = (job as { id: string }).id
    logMedia('job_created', { jobId, userId: user.id, follows: producer, sourceType: body.sourceType, part: body.sourceType === 'chapter' ? body.part ?? null : null, duration, contentType: body.contentType, chars: source.text.length })
    after(() => advanceJob(jobId))

    return NextResponse.json({
      data: { jobId, status: (job as { status: string }).status, creditsCost, duration, clipped: source.clipped },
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
      .select('*').eq('user_id', user.id).neq('origin', 'library').order('created_at', { ascending: false }).limit(30),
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
      // Ce que cet élève peut lancer maintenant (les écrans grisent le reste).
      available: {
        podcast: isStudioEnabled() && !missingCapability({ want_video: false, want_podcast: true }, { isAdmin: ent.isAdmin }),
        video: isStudioEnabled() && !missingCapability({ want_video: true, want_podcast: false }, { isAdmin: ent.isAdmin }),
      },
    },
  })
}
