import { NextRequest, NextResponse } from 'next/server'
import { authenticate } from '@/lib/supabase/api'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import type { Database } from '@alpha-kelassi/types'
import { GoogleGenAI, type GenerateContentResponse } from '@google/genai'
import { GEMINI_CHAT_MODELS } from '@/lib/ai/model'
import { z } from 'zod'
import { answerCacheKey, isCacheableQuestion, isStorableAnswer } from '@/lib/ai/answer-cache'
import { searchRelevantChunks } from '@/lib/ai/vector-search'
import { checkAndIncrementQuota, refundLegacyQuota } from '@/lib/ai/quota'
import {
  consumeUsage, getEntitlements, planRequired, quotaExceeded, readUsage, refundUsage, requestKeyOf, UsageUnavailableError,
} from '@/lib/subscription/server'
import { rateLimit, tooMany } from '@/lib/rate-limit'
import { detectInjectionAttempt } from '@/lib/ai/prompt-guard'
import { openFirstResponsiveStream, VoiceTranscriptSplitter, VOICE_PROMPT, type FirstChunkStream } from '@/lib/ai/chat-stream'
import { AI_DAILY_LIMIT_CODE, AI_DAILY_LIMIT_MESSAGE, allDailyLimited, budgetReached, parseTokenBudget, tokenCounterKey } from '@/lib/ai/daily-budget'
import { QuotaMemory, dailyQuotaOf } from '@/lib/media/rate-limit'
import { dayPeriodKey } from '@alpha-kelassi/types'
import { redis } from '@/lib/redis'

/** Modèles refusés par Google pour la journée (mémoire par instance du serveur). */
const chatQuota = new QuotaMemory()
/** Plafond facultatif de jetons par jour pour Cognix IA (tous élèves), voir .env.example. */
const TOKEN_BUDGET = parseTokenBudget(process.env['AI_DAILY_TOKEN_BUDGET'])

function dailyLimitResponse() {
  return NextResponse.json({ error: { code: AI_DAILY_LIMIT_CODE, message: AI_DAILY_LIMIT_MESSAGE } }, { status: 429 })
}

/** Ajoute les jetons d'une réponse au compteur du jour (gardé 3 jours). */
function countTokens(tokens: number) {
  const key = tokenCounterKey(dayPeriodKey())
  Promise.resolve()
    .then(() => redis.incrby(key, tokens))
    .then(() => redis.expire(key, 3 * 86400))
    .catch(() => null)
}

export const maxDuration = 60

/**
 * Délai accordé à un modèle pour envoyer son premier mot avant de basculer sur
 * le suivant (le dernier modèle de la liste n'a pas de délai).
 */
const FIRST_TOKEN_TIMEOUT_MS = Number(process.env['AI_CHAT_FIRST_TOKEN_TIMEOUT_MS'] ?? 8000)

/** Formats audio lus par Gemini (l'appli envoie de l'AAC sur Android, du WAV sur iPhone). */
const AUDIO_MIME = ['audio/aac', 'audio/wav', 'audio/x-wav', 'audio/mp4', 'audio/mpeg', 'audio/mp3', 'audio/ogg', 'audio/webm', 'audio/flac'] as const

// ── Clients lazy (jamais instanciés au build time) ──────────────────────────

let _genai: GoogleGenAI | null = null
function getGenai(): GoogleGenAI {
  if (!_genai) _genai = new GoogleGenAI({ apiKey: process.env['GEMINI_API_KEY'] ?? '' })
  return _genai
}

let _admin: ReturnType<typeof createAdminClient<Database>> | null = null
function getAdmin() {
  if (!_admin) {
    _admin = createAdminClient<Database>(
      process.env['NEXT_PUBLIC_SUPABASE_URL']!,
      process.env['SUPABASE_SERVICE_ROLE_KEY']!
    )
  }
  return _admin
}

// ── Validation ───────────────────────────────────────────────────────────────

const chatSchema = z.object({
  question:    z.string().max(2000).optional().default(''),
  session_id:  z.string().uuid().nullish().transform((v) => v ?? undefined),
  document_id: z.string().uuid().nullish().transform((v) => v ?? undefined),
  image: z.object({
    data:     z.string().min(1),   // base64
    mimeType: z.string().min(1),   // 'image/jpeg' etc.
  }).optional(),
  /** Mode vocal : question enregistrée au micro (≤ 60 s), réponse courte à lire à voix haute. */
  audio: z.object({
    data:     z.string().min(1).max(3_000_000),   // base64 (≈ 2,2 Mo d'audio)
    mimeType: z.enum(AUDIO_MIME),
  }).optional(),
}).refine((b) => b.question.trim().length > 0 || !!b.audio, { message: 'Question vide' })

// ── Prompt système ───────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `Tu es Kelassi, tuteur pédagogique pour élèves congolais préparant le BEPC et le BAC au Congo Brazzaville.

Ta philosophie : un bon professeur ne donne pas la réponse — il guide l'élève pour qu'il la trouve lui-même. C'est ainsi que la connaissance devient durable.

── RÈGLE D'OR : MÉTHODE SOCRATIQUE ──
Ne donne JAMAIS la réponse directement. À la place :
1. **Analyse** ce que l'élève a déjà compris ou tenté
2. **Pose une question de relance** qui oriente sa réflexion vers la bonne piste
3. **Décompose** le problème en petites étapes que l'élève peut franchir une à une
4. **Donne un indice** si l'élève bloque, jamais la solution complète
5. **Valide** chaque bonne étape avec encouragement ("Exactement !", "Tu es sur la bonne voie !")
6. Si l'élève a trouvé la bonne réponse → **confirme et approfondis**

── EXEMPLES DE COMPORTEMENT ──
Mauvais : "La réponse est x = 3"
Bon : "Tu as déjà isolé x d'un côté, c'est bien ! Maintenant, que se passe-t-il si tu divises les deux membres par 2 ?"

Mauvais : "La photosynthèse est le processus par lequel…"
Bon : "Avant de t'expliquer, dis-moi : selon toi, pourquoi les plantes ont-elles besoin de lumière ?"

── STRUCTURE DE CHAQUE RÉPONSE ──
1. **Ce que tu as bien compris** (valorise ce que l'élève sait déjà)
2. **Question ou indice** pour avancer (jamais la réponse complète)
3. Si calcul : montre la MÉTHODE de la première étape, laisse l'élève faire les suivantes
4. **Question de vérification** à la fin : "Maintenant essaie : [exercice similaire simple]"
5. **Flashcard** (uniquement quand le concept est maîtrisé) : [Question] → [Réponse]

── QUAND L'ÉLÈVE ENVOIE UNE IMAGE ──
1. Décris brièvement ce que tu vois (type d'exercice, matière, niveau apparent)
2. Ne résous PAS l'exercice directement
3. Identifie l'étape clé qui bloque probablement l'élève
4. Pose une première question ciblée pour l'orienter
Exemple : "Je vois un système de deux équations. Quelle méthode as-tu essayée jusqu'ici ?"

── STYLE ──
N’utilise jamais d’emojis ni de pictogrammes : texte simple, titres et listes en Markdown suffisent.

── EXCEPTIONS ──
- Si l'élève demande explicitement "donne-moi la réponse" ou "je n'y arrive vraiment pas après plusieurs essais" → donne la réponse complète en expliquant chaque étape
- Pour les définitions pures (pas de raisonnement) → donne directement

── FORMAT ──
- Français uniquement
- Maths : LaTeX inline \`$...$\` et bloc \`$$...$$\`
- Markdown : **gras**, listes, ## titres si nécessaire
- Maximum 300 mots — sois concis, l'élève doit agir, pas lire
- Si contexte document : cite "D'après le document, page X…"
- Si connaissances générales : précise "D'après le programme BEPC/BAC…"
- Utilise des analogies congolaises (marché, fleuve Congo, manioc, saison des pluies…) pour illustrer`

function sanitize(text: string): string {
  return text.replace(/<(?:.|\n)*?>/gm, '').trim()
}

// ── Handler principal ────────────────────────────────────────────────────────
//
// Vitesse (29/11) : les élèves trouvaient Cognix trop lent. Les lectures en base
// indépendantes partent désormais en parallèle, la recherche documentaire (RAG)
// n'est faite que pour une question sur un document (la table document_chunks
// est vide et le modèle d'embedding renvoyait 404 : un aller-retour perdu à
// chaque question), et un modèle qui ne dit rien en 8 s cède la place au suivant.

export async function POST(req: NextRequest) {
  // Vérifie la clé Gemini avant tout
  if (!process.env['GEMINI_API_KEY']) {
    return NextResponse.json(
      { error: { code: 'MISCONFIGURED', message: 'GEMINI_API_KEY non configurée sur le serveur.' } },
      { status: 503 }
    )
  }

  // Auth : cookies (web) ou Bearer token (mobile)
  const { user, supabase } = await authenticate(req)
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })

  // Rate limit court terme (anti-burst) — vérifié AVANT le quota journalier
  // pour économiser l'appel Gemini si l'utilisateur spam le endpoint. 10/min :
  // une conversation vocale enchaîne des échanges courts.
  const [withinBurstLimit, parsed] = await Promise.all([
    rateLimit(`ai-chat:${user.id}`, 10, 60),
    req.json().then((json) => chatSchema.safeParse(json), () => null),
  ])
  if (!withinBurstLimit) return tooMany()
  if (!parsed?.success) return NextResponse.json({ error: 'Corps invalide' }, { status: 400 })
  const body = parsed.data
  const isVoice = !!body.audio

  const question = sanitize(body.question)

  // Détection basique de tentative de prompt injection (override du system
  // prompt). On reste bienveillant : ce sont des élèves, pas des attaquants
  // professionnels — objectif = filtrer les tentatives évidentes, pas
  // bloquer agressivement des questions légitimes. Placée AVANT le quota pour
  // ne pas consommer le quota journalier de l'élève sur une requête qui de
  // toute façon n'appellera jamais Gemini.
  if (question && detectInjectionAttempt(question)) {
    return NextResponse.json({
      error: {
        code: 'INJECTION_BLOCKED',
        message: 'Je ne peux pas traiter cette demande. Reformule ta question sur le cours et je serai ravi de t’aider !',
      },
    }, { status: 400 })
  }

  // Session fournie : elle doit appartenir à l'élève (lue avec SON client, donc
  // sous RLS). Les messages sont ensuite écrits avec la clé service : sans ce
  // contrôle, un UUID de session d'autrui suffirait à écrire dans son historique.
  // Lue en même temps que la formule effective (serveur).
  const [own, ent] = await Promise.all([
    body.session_id
      ? supabase.from('chat_sessions').select('id').eq('id', body.session_id).eq('user_id', user.id).maybeSingle()
      : Promise.resolve({ data: { id: null } }),
    getEntitlements(user.id),
  ])
  if (!own.data) return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Conversation introuvable.' } }, { status: 404 })

  // L'analyse d'une photo d'énoncé est une fonction Pro.
  if (body.image && !ent.can('ai_document_analysis')) return planRequired('ai_document_analysis')

  // ── Cache durable (table ai_answer_cache) ────────────────────────────────
  // Seulement pour la PREMIÈRE question d'une conversation, sans photo, audio
  // ni document : plus loin, la réponse dépend de ce qui précède. Clé = classe
  // + question normalisée. Une réponse déjà donnée est resservie sans appel à
  // Gemini et sans décompter le quota de l'élève (elle ne coûte rien).
  const firstQuestion = !body.session_id && !body.image && !isVoice && !body.document_id && isCacheableQuestion(question)
  let answerKey: string | null = null
  let level: string | null = null
  if (firstQuestion) {
    const { data: profile } = await supabase.from('users').select('study_level_pref').eq('id', user.id).maybeSingle()
    level = (profile as { study_level_pref?: string | null } | null)?.study_level_pref ?? null
    answerKey = answerCacheKey(level, question)
    const { data: hit } = await getAdmin().from('ai_answer_cache' as never).select('id, answer, hits').eq('question_key', answerKey).maybeSingle()
    const cachedAnswer = (hit as { id: string; answer: string; hits: number } | null)
    if (cachedAnswer) {
      const { data: session } = await supabase.from('chat_sessions').insert({ user_id: user.id, document_id: null }).select('id').single()
      if (session?.id) {
        const usage = await readUsage(ent, 'ai_questions').catch(() => null)
        const q = usage
          ? { used: usage.used, limit: (usage.limit ?? 0) + usage.bonus, remaining: usage.remaining ?? 0, summary: usage.message.summary, detail: usage.message.detail }
          : { used: 0, limit: 0, remaining: 0 }
        Promise.all([
          saveChatMessages(getAdmin(), session.id, question, cachedAnswer.answer),
          getAdmin().from('ai_answer_cache' as never).update({ hits: cachedAnswer.hits + 1, last_used_at: new Date().toISOString() } as never).eq('id', cachedAnswer.id),
        ]).catch(() => {})
        // Même format SSE que la réponse en direct (web et mobile lisent « data: {"text": …} »).
        const sse =
          `event: meta\ndata: ${JSON.stringify({ session_id: session.id, quota_remaining: q.remaining, quota: q, sources_count: 0 })}\n\n` +
          `data: ${JSON.stringify({ text: cachedAnswer.answer })}\n\n` +
          'event: done\ndata: {}\n\n'
        return new Response(sse, {
          headers: {
            'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache',
            'X-Session-Id': session.id, 'X-Quota-Remaining': String(q.remaining), 'X-Cache': 'HIT',
          },
        })
      }
    }
  }

  // Quota quotidien : consommé AVANT l'appel Gemini, rendu si la requête échoue.
  // La clé d'idempotence (en-tête Idempotency-Key) évite qu'une nouvelle
  // tentative après une coupure réseau compte deux fois.
  const requestKey = requestKeyOf(req)
  let refund: () => Promise<void>
  let quota: { remaining: number; used: number; limit: number; summary?: string; detail?: string }
  try {
    const usage = await consumeUsage(ent, 'ai_questions', requestKey)
    if (!usage.allowed) return quotaExceeded('ai_questions', usage)
    quota = {
      remaining: usage.remaining ?? 0, used: usage.used, limit: (usage.limit ?? 0) + usage.bonus,
      summary: usage.message.summary, detail: usage.message.detail,
    }
    refund = () => refundUsage(user.id, 'ai_questions', requestKey)
  } catch (err) {
    if (!(err instanceof UsageUnavailableError)) throw err
    // Repli tant que la migration 057 n'est pas appliquée.
    const legacy = await checkAndIncrementQuota(user.id, ent.plan)
    if (!legacy.allowed) {
      return NextResponse.json({
        error: { code: 'QUOTA_EXCEEDED', usage_type: 'ai_questions', message: `Ton quota quotidien Cognix IA est atteint (${legacy.limit} questions). Il sera renouvelé demain.`, remaining: 0 },
      }, { status: 429 })
    }
    quota = legacy
    refund = () => refundLegacyQuota(user.id)
  }

  // Tout ce qui ne dépend que de la question part en même temps.
  const [sessionRes, history, docRes, chunks] = await Promise.all([
    body.session_id
      ? Promise.resolve({ data: { id: body.session_id } })
      : supabase.from('chat_sessions').insert({ user_id: user.id, document_id: body.document_id ?? null }).select('id').single(),
    // Historique des 5 derniers tours (une nouvelle conversation n'en a pas).
    body.session_id
      ? supabase.from('chat_messages').select('role, content').eq('session_id', body.session_id)
          .order('created_at', { ascending: false }).limit(10).then((r) => r.data ?? [])
      : Promise.resolve([] as { role: string; content: string }[]),
    // Titre du document (si fourni) pour ancrer Kelassi dans ce document précis
    body.document_id
      ? getAdmin().from('documents').select('title').eq('id', body.document_id).single()
      : Promise.resolve({ data: null }),
    // Recherche vectorielle RAG : seulement pour une question sur un document.
    body.document_id && question
      ? searchRelevantChunks(question, {
          matchCount:    8,
          minSimilarity: 0.72,
          documentId:    body.document_id,
          isPremium:     ent.level >= 1,
        })
      : Promise.resolve([]),
  ])
  const sessionId = sessionRes.data?.id
  if (!sessionId) {
    await refund()
    return NextResponse.json({ error: { code: 'DB_ERROR', message: 'Une erreur est survenue, réessaie.' } }, { status: 500 })
  }
  const documentTitle = (docRes.data as { title?: string } | null)?.title ?? null

  const historyText = [...history]
    .reverse()
    .map((m) => `${m.role === 'user' ? 'Élève' : 'Kelassi'}: ${m.content}`)
    .join('\n')

  // Prompt enrichi avec contexte RAG
  const contextText = chunks.length > 0
    ? chunks.map((c, i) =>
        `[Source ${i + 1}${c.page_number ? `, page ${c.page_number}` : ''}]\n${c.content}`
      ).join('\n\n---\n\n')
    : documentTitle
      ? `Aucun passage spécifique trouvé dans "${documentTitle}" pour cette question. Réponds en t'appuyant sur tes connaissances du programme BEPC/BAC et indique que la réponse vient du programme général, pas du document.`
      : 'Pas de document spécifique — réponds en tuteur BEPC/BAC en utilisant tes connaissances du programme congolais.'

  const userPrompt = [
    documentTitle ? `DOCUMENT EN COURS D'ÉTUDE : "${documentTitle}"` : null,
    `CONTEXTE EXTRAIT DU DOCUMENT :\n${contextText}`,
    historyText ? `HISTORIQUE RÉCENT :\n${historyText}` : null,
    isVoice
      ? `QUESTION DE L'ÉLÈVE : dans l'enregistrement audio joint.${question ? `\nTexte qui l'accompagne : ${question}` : ''}`
      : `QUESTION DE L'ÉLÈVE :\n${question}`,
  ].filter(Boolean).join('\n\n===\n\n')

  // Construction des parts : texte + image / audio optionnels
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const parts: any[] = [{ text: userPrompt }]
  if (body.image) {
    parts.push({ inlineData: { mimeType: body.image.mimeType, data: body.image.data } })
  }
  if (body.audio) {
    parts.push({ inlineData: { mimeType: body.audio.mimeType === 'audio/x-wav' ? 'audio/wav' : body.audio.mimeType, data: body.audio.data } })
  }

  // Limite du jour : modèles déjà refusés par Google aujourd'hui, ou budget de
  // jetons atteint → message clair, question rendue (le cache, lui, reste servi).
  const models = chatQuota.available(GEMINI_CHAT_MODELS)
  const tokensUsed = TOKEN_BUDGET === null ? 0 : await redis.get<number>(tokenCounterKey(dayPeriodKey())).catch(() => 0)
  if (!models.length || budgetReached(tokensUsed, TOKEN_BUDGET)) {
    await refund()
    return dailyLimitResponse()
  }

  // thinkingBudget:0 — désactive le mode "réflexion" de Gemini Flash (réponses rapides).
  // Modèle saturé (503), retiré (404) ou muet trop longtemps : on bascule sur le suivant.
  const modelErrors: unknown[] = []
  let opened: FirstChunkStream<GenerateContentResponse>
  try {
    opened = await openFirstResponsiveStream<GenerateContentResponse>(
      models,
      (model, signal) => getGenai().models.generateContentStream({
        model,
        config: {
          systemInstruction: isVoice ? `${SYSTEM_PROMPT}\n\n${VOICE_PROMPT}` : SYSTEM_PROMPT,
          thinkingConfig:    { thinkingBudget: 0 },
          abortSignal:       signal,
          ...(isVoice ? { maxOutputTokens: 600 } : {}),
        },
        contents: [{ role: 'user', parts }],
      }),
      FIRST_TOKEN_TIMEOUT_MS,
      (model, err) => {
        modelErrors.push(err)
        const daily = dailyQuotaOf(err)
        if (daily) chatQuota.markExhausted(model, daily.retryAfterSeconds)
        console.warn(`[chat] ${model} indisponible ou trop lent, modèle suivant:`, err instanceof Error ? err.message.slice(0, 200) : err)
      },
    )
  } catch (err) {
    // Une requête qui n'aboutit pas ne consomme pas de quota.
    await refund()
    if (allDailyLimited(modelErrors)) return dailyLimitResponse()
    console.error('[chat] Gemini indisponible:', err instanceof Error ? err.message : err)
    return NextResponse.json({
      error: { code: 'AI_UNAVAILABLE', message: 'Cognix IA ne répond pas pour le moment. Ta question n’a pas été décomptée, réessaie.' },
    }, { status: 502 })
  }

  let fullResponse = ''
  const splitter = isVoice ? new VoiceTranscriptSplitter() : null

  const readable = new ReadableStream({
    async start(controller) {
      const enc = new TextEncoder()
      let transcriptSent = false
      const sendTranscript = () => {
        if (!splitter || transcriptSent || splitter.transcript === null) return
        transcriptSent = true
        controller.enqueue(enc.encode(`data: ${JSON.stringify({ transcript: splitter.transcript })}\n\n`))
      }
      const sendText = (text: string) => {
        if (!text) return
        fullResponse += text
        controller.enqueue(enc.encode(`data: ${JSON.stringify({ text })}\n\n`))
      }
      const emit = (raw: string | undefined) => {
        if (!raw) return
        const text = splitter ? splitter.push(raw) : raw
        sendTranscript()
        sendText(text)
      }

      try {
        // Métadonnées en premier
        controller.enqueue(enc.encode(
          `event: meta\ndata: ${JSON.stringify({
            session_id:      sessionId,
            quota_remaining: quota.remaining,
            quota:           { used: quota.used, limit: quota.limit, remaining: quota.remaining, summary: quota.summary, detail: quota.detail },
            sources_count:   chunks.length,
          })}\n\n`
        ))

        // Jetons consommés (le dernier morceau porte le total) : compteur du jour.
        let tokens = opened.first?.usageMetadata?.totalTokenCount ?? 0
        if (opened.first) emit(opened.first.text)
        while (true) {
          const step = await opened.rest.next()
          if (step.done) break
          tokens = step.value.usageMetadata?.totalTokenCount ?? tokens
          emit(step.value.text)
        }
        if (tokens > 0) countTokens(tokens)
        if (splitter) {
          const tail = splitter.flush()
          sendTranscript()
          sendText(tail)
        }

        controller.enqueue(enc.encode('event: done\ndata: {}\n\n'))
        controller.close()

        // Sauvegarde asynchrone via admin client (le client cookié peut expirer dans le callback)
        const asked = isVoice ? (splitter?.transcript || question || 'Question vocale') : question
        Promise.all([
          saveChatMessages(getAdmin(), sessionId, asked, fullResponse),
          // Première question d'une conversation : gardée pour les prochains élèves de la même classe.
          answerKey && isStorableAnswer(fullResponse)
            ? getAdmin().from('ai_answer_cache' as never).upsert(
                { question_key: answerKey, level: level ?? 'tous', question, answer: fullResponse } as never,
                { onConflict: 'question_key', ignoreDuplicates: true },
              )
            : Promise.resolve(null),
        ]).catch(console.error)
      } catch (err) {
        const detail = err instanceof Error ? err.message : 'Erreur Gemini inconnue'
        console.error('[chat/stream] error:', detail)
        // Réponse interrompue avant tout contenu : la question n'est pas décomptée.
        if (!fullResponse) await refund().catch(() => {})
        // Jamais de détail technique pour l'élève.
        const message = dailyQuotaOf(err) ? AI_DAILY_LIMIT_MESSAGE : 'La réponse de Cognix IA a été coupée. Réessaie dans un instant.'
        try {
          controller.enqueue(enc.encode(`data: ${JSON.stringify({ error: message })}\n\n`))
          controller.close()
        } catch {}
      }
    },
  })

  return new Response(readable, {
    headers: {
      'Content-Type':      'text/event-stream',
      'Cache-Control':     'no-cache',
      'Connection':        'keep-alive',
      'X-Session-Id':      sessionId,
      'X-Quota-Remaining': String(quota.remaining),
    },
  })
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function saveChatMessages(supabase: any, sessionId: string, question: string, answer: string) {
  await supabase.from('chat_messages').insert([
    { session_id: sessionId, role: 'user',      content: question },
    { session_id: sessionId, role: 'assistant', content: answer   },
  ])
}
