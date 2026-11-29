import { NextResponse, after } from 'next/server'
import { MEDIA_PROGRESS_FLOOR, isMediaJobActive, type CourseVideoScript } from '@alpha-kelassi/types'
import { authenticate } from '@/lib/supabase/api'
import { assertTrustedOrigin } from '@/lib/origin-check'
import { getEntitlements, quotaExceeded } from '@/lib/subscription/server'
import { ScriptUpdateSchema, firstIssue } from '@/lib/media/requests'
import { canonicalJson, normalizeScript, parseCourseScript } from '@/lib/media/script-schema'
import { advanceJob, loadUserJob, updateJob } from '@/lib/media/jobs'
import { isStudioEnabled, refundCredits, reserveCredits } from '@/lib/media/credits'
import { missingCapability } from '@/lib/media/pipeline'
import { toJobView } from '@/lib/media/job-view'
import { MediaError, logMedia, mediaErrorBody, toMediaError } from '@/lib/media/errors'

export const maxDuration = 300

/** Statuts où l'élève peut encore modifier le script. */
const EDITABLE = ['awaiting_script_approval', 'failed', 'completed']

/**
 * POST /api/generation/:jobId/script — enregistre le script modifié par
 * l'élève et, avec `approve: true`, lance la génération finale.
 *
 * Corps : { script, scriptVersion, approve }
 *  - le script est revalidé entièrement (Zod) ; style, langue et durée visée
 *    restent ceux de la demande ;
 *  - `scriptVersion` doit être la version lue (sinon 409, pas d'écrasement) ;
 *  - la validation réserve les crédits de la passe, puis passe à la voix.
 *    Si la voix ou le rendu ne sont pas encore ouverts, le script est quand
 *    même enregistré et rien n'est débité (503 SPEECH/VIDEO_NOT_CONFIGURED).
 */
export async function POST(req: Request, { params }: { params: Promise<{ jobId: string }> }) {
  if (!assertTrustedOrigin(req)) {
    return NextResponse.json({ error: { code: 'FORBIDDEN_ORIGIN', message: 'Origine non autorisée.' } }, { status: 403 })
  }
  const { user } = await authenticate(req)
  if (!user) return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Connecte-toi pour continuer.' } }, { status: 401 })
  const { jobId } = await params

  try {
    const parsedBody = ScriptUpdateSchema.safeParse(await req.json().catch(() => null))
    if (!parsedBody.success) {
      return NextResponse.json({ error: { code: 'INVALID_BODY', message: firstIssue(parsedBody.error) } }, { status: 400 })
    }
    const body = parsedBody.data

    let job = await loadUserJob(jobId, user.id)
    if (!EDITABLE.includes(job.status) || isMediaJobActive(job.status)) throw new MediaError('SCRIPT_NOT_EDITABLE')
    if (body.scriptVersion !== job.script_version) {
      return NextResponse.json({
        error: { code: 'SCRIPT_CONFLICT', message: 'Le script a changé entre-temps. Recharge la page pour voir la dernière version.' },
      }, { status: 409 })
    }

    const parsed = parseCourseScript(body.script)
    if (!parsed.ok) throw new MediaError('SCRIPT_INVALID', parsed.issues.join(' | '), parsed.issues)
    const script: CourseVideoScript = normalizeScript(parsed.script, {
      style: job.style,
      language: job.language,
      targetDurationSeconds: job.duration_minutes * 60,
      includeQuiz: job.include_quiz,
    })
    // Postgres (jsonb) réordonne les clés : comparaison indépendante de l'ordre.
    const changed = canonicalJson(script) !== canonicalJson(job.script)

    // Enregistrement du script (même si la validation échoue ensuite).
    if (changed) {
      const saved = await updateJob(job.id, {
        script,
        script_version: job.script_version + 1,
        script_edited: true,
      }, [job.status])
      if (!saved) throw new MediaError('JOB_BUSY')
      job = saved
    }

    if (!body.approve) {
      return NextResponse.json({ data: toJobView(job) })
    }

    // ── Validation : lancement de la génération finale ────────────────────
    if (!isStudioEnabled()) throw new MediaError('STUDIO_DISABLED')
    const missing = missingCapability(job)
    if (missing) throw new MediaError(missing)

    const ent = await getEntitlements(user.id)
    // Une nouvelle passe (relance après un rendu terminé ou échoué) a sa propre clé.
    const attempt = job.status === 'awaiting_script_approval' && !job.script_approved_at ? job.attempt : job.attempt + 1
    const cost = job.credits_cost ?? 1
    const reservation = await reserveCredits(ent, job.id, attempt, cost)
    if (!reservation.allowed) {
      return quotaExceeded('media_credits', {
        allowed: false, duplicate: false, used: reservation.used, bonus: 0,
        limit: reservation.limit, remaining: 0, period: '', message: reservation.message,
      })
    }

    const started = await updateJob(job.id, {
      status: 'generating_audio',
      current_step: 'audio',
      progress: MEDIA_PROGRESS_FLOOR.generating_audio,
      script_approved_at: new Date().toISOString(),
      attempt,
      credits_status: 'reserved',
      credit_request_key: reservation.requestKey,
      step_attempts: 0,
      error_code: null,
      error_message: null,
      completed_at: null,
      locked_until: null,
    }, [job.status])
    if (!started) {
      // Un autre appel a changé le job entre-temps. Si CETTE requête a débité
      // (pas un doublon de la même passe), on rend les crédits.
      if (!reservation.duplicate) await refundCredits(user.id, reservation.requestKey, cost)
      throw new MediaError('JOB_BUSY')
    }

    logMedia('script_approved', { jobId: job.id, userId: user.id, attempt, cost, edited: started.script_edited })
    after(() => advanceJob(job.id))
    return NextResponse.json({ data: toJobView(started) })
  } catch (raw) {
    const err = toMediaError(raw)
    if (err.code === 'INTERNAL') logMedia('script_update_failed', { jobId, detail: err.detail })
    return NextResponse.json(mediaErrorBody(err), { status: err.status })
  }
}
