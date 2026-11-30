'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { BookOpen, ClipboardPaste, FileUp, Pause, Play, Sparkles, Loader2, Mic, Clapperboard } from 'lucide-react'
import {
  MEDIA_FORMATS, MEDIA_FORMAT_META, MEDIA_LIMITS, MEDIA_STYLES, MEDIA_STYLE_META,
  MEDIA_VOICE_TONE_LABELS, mediaCreditRange,
  type MediaContentType, type MediaFormat, type MediaStyle, type MediaVoice,
} from '@alpha-kelassi/types'
import { StylePreview } from './style-preview'

export interface ChapterOption { id: string; title: string; subjectId: string; subjectName: string }

type SourceTab = 'chapter' | 'text' | 'pdf'

const TABS: { key: SourceTab; label: string; Icon: typeof BookOpen }[] = [
  { key: 'chapter', label: 'Un chapitre', Icon: BookOpen },
  { key: 'text', label: 'Coller un texte', Icon: ClipboardPaste },
  { key: 'pdf', label: 'Importer un PDF', Icon: FileUp },
]

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-base font-bold text-gray-900">{title}</h2>
        {hint && <p className="text-xs text-gray-500">{hint}</p>}
      </div>
      {children}
    </section>
  )
}

function Chip({ active, onClick, children, disabled }: { active: boolean; onClick: () => void; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={`rounded-xl border-2 px-4 py-2 text-sm font-semibold transition disabled:opacity-40 ${
        active ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
      }`}
    >
      {children}
    </button>
  )
}

function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200 bg-white p-3">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-4 w-4 accent-blue-600" />
      <span>
        <span className="block text-sm font-semibold text-gray-900">{label}</span>
        {hint && <span className="block text-xs text-gray-500">{hint}</span>}
      </span>
    </label>
  )
}

export function StudioCreateForm({ chapters }: { chapters: ChapterOption[] }) {
  const router = useRouter()

  const subjects = useMemo(() => {
    const map = new Map<string, string>()
    for (const c of chapters) map.set(c.subjectId, c.subjectName)
    return [...map.entries()].map(([id, name]) => ({ id, name }))
  }, [chapters])

  const [tab, setTab] = useState<SourceTab>(chapters.length ? 'chapter' : 'text')
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? '')
  const [chapterId, setChapterId] = useState('')
  // Partie du chapitre (intertitre) : pour cibler ce que l'élève ne comprend pas.
  const [parts, setParts] = useState<{ key: string; title: string; level: number }[] | null>(null)
  const [partKey, setPartKey] = useState('')
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [rights, setRights] = useState(false)

  const [style, setStyle] = useState<MediaStyle>('tableau_blanc')
  const [voices, setVoices] = useState<MediaVoice[] | null>(null)
  const [voiceId, setVoiceId] = useState('')
  const [playing, setPlaying] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const [kind, setKind] = useState<MediaContentType>('podcast')
  const [formats, setFormats] = useState<MediaFormat[]>(['16:9'])
  const wantVideo = kind === 'video'
  const wantPodcast = kind === 'podcast'
  const [includeQuiz, setIncludeQuiz] = useState(true)
  const [includeSubtitles, setIncludeSubtitles] = useState(true)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/voices', { credentials: 'include' })
      .then((r) => r.json())
      .then((j: { data?: MediaVoice[] }) => {
        setVoices(j.data ?? [])
      })
      .catch(() => setVoices([]))
  }, [])

  const subjectChapters = chapters.filter((c) => c.subjectId === subjectId)
  // Podcast : un duo d'animateurs ; vidéo : une voix off.
  const kindVoices = (voices ?? []).filter((v) => (v.kind ?? 'narrator') === (kind === 'podcast' ? 'duo' : 'narrator'))

  function chooseKind(next: MediaContentType) {
    setKind(next)
    setVoiceId('')
  }

  useEffect(() => {
    if (!voiceId && kindVoices[0]) setVoiceId(kindVoices[0].id)
  }, [voiceId, kindVoices])
  // La durée est choisie par le serveur d'après la longueur de ce qui est sélectionné.
  const [minCost, maxCost] = mediaCreditRange(kind, Boolean(partKey) || tab !== 'chapter', Math.max(1, formats.length))

  useEffect(() => {
    setPartKey('')
    setParts(null)
    if (!chapterId) return
    let alive = true
    fetch(`/api/generation/parts?chapterId=${encodeURIComponent(chapterId)}`, { credentials: 'include' })
      .then((r) => r.json())
      .then((j: { data?: { parts: { key: string; title: string; level: number }[] } }) => { if (alive) setParts(j.data?.parts ?? []) })
      .catch(() => { if (alive) setParts([]) })
    return () => { alive = false }
  }, [chapterId])

  function toggleFormat(f: MediaFormat) {
    setFormats((cur) => (cur.includes(f) ? cur.filter((x) => x !== f) : [...cur, f]))
  }

  function preview(v: MediaVoice) {
    if (!v.sample_url) return
    const audio = audioRef.current ?? new Audio()
    audioRef.current = audio
    if (playing === v.id) {
      audio.pause()
      setPlaying(null)
      return
    }
    audio.src = v.sample_url
    audio.onended = () => setPlaying(null)
    void audio.play().then(() => setPlaying(v.id)).catch(() => setPlaying(null))
  }

  const sourceReady =
    (tab === 'chapter' && chapterId) ||
    (tab === 'text' && title.trim() && text.trim().length >= MEDIA_LIMITS.sourceMinChars && rights) ||
    (tab === 'pdf' && file && rights)
  const outputReady = wantPodcast || formats.length > 0
  const canSubmit = Boolean(sourceReady && outputReady && voiceId && !submitting)

  async function submit() {
    setError(null)
    setSubmitting(true)
    const options = { style, voiceId, contentType: kind, formats: wantVideo ? formats : [], includeQuiz: wantVideo && includeQuiz, includeSubtitles: wantVideo && includeSubtitles, language: 'fr' }
    try {
      let res: Response
      if (tab === 'pdf' && file) {
        const form = new FormData()
        form.set('payload', JSON.stringify({ sourceType: 'pdf', title: title.trim() || undefined, rightsConfirmed: true, ...options }))
        form.set('file', file)
        res = await fetch('/api/generation', { method: 'POST', body: form, credentials: 'include' })
      } else {
        const body = tab === 'chapter'
          ? { sourceType: 'chapter', courseSourceId: chapterId, ...(partKey ? { part: partKey } : {}), ...options }
          : { sourceType: 'text', title: title.trim(), text, rightsConfirmed: true, ...options }
        res = await fetch('/api/generation', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          credentials: 'include',
        })
      }
      const json = await res.json().catch(() => null) as { data?: { jobId: string }; error?: { message?: string } } | null
      if (!res.ok || !json?.data?.jobId) {
        setError(json?.error?.message ?? 'La création a échoué. Réessaie dans un instant.')
        setSubmitting(false)
        return
      }
      router.push(`/studio/${json.data.jobId}`)
    } catch {
      setError('Connexion impossible. Vérifie ta connexion internet et réessaie.')
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-8 rounded-2xl border bg-white p-4 sm:p-6">
      {/* 1. Ce que l'élève veut créer */}
      <Section title="1. Que veux-tu créer ?">
        <div className="grid gap-3 sm:grid-cols-2">
          {([
            { key: 'podcast', Icon: Mic, label: 'Un podcast', hint: 'Deux animateurs discutent et t’expliquent le cours, avec des exemples concrets. 5 à 20 minutes, à écouter partout.' },
            { key: 'video', Icon: Clapperboard, label: 'Une vidéo', hint: 'Le cours expliqué en animation avec une voix off. 1 à 10 minutes.' },
          ] as const).map(({ key, Icon, label, hint }) => (
            <button key={key} type="button" onClick={() => chooseKind(key)} aria-pressed={kind === key}
              className={`flex items-start gap-3 rounded-2xl border-2 p-4 text-left transition ${kind === key ? 'border-blue-600 bg-blue-50' : 'border-gray-200 bg-white hover:border-gray-300'}`}>
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${kind === key ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'}`}><Icon className="h-5 w-5" aria-hidden /></span>
              <span>
                <span className="block text-sm font-bold text-gray-900">{label}</span>
                <span className="block text-xs text-gray-500">{hint}</span>
              </span>
            </button>
          ))}
        </div>
      </Section>

      {/* 2. Le cours */}
      <Section title="2. Le cours" hint="Choisis un chapitre de ta classe, ou utilise ton propre cours.">
        <div className="flex flex-wrap gap-2" role="tablist">
          {TABS.map(({ key, label, Icon }) => (
            <Chip key={key} active={tab === key} onClick={() => setTab(key)} disabled={key === 'chapter' && chapters.length === 0}>
              <span className="inline-flex items-center gap-1.5"><Icon className="h-4 w-4" />{label}</span>
            </Chip>
          ))}
        </div>

        {tab === 'chapter' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-gray-700">Matière</span>
              <select value={subjectId} onChange={(e) => { setSubjectId(e.target.value); setChapterId('') }} className="w-full rounded-xl border px-3 py-2">
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-gray-700">Chapitre</span>
              <select value={chapterId} onChange={(e) => setChapterId(e.target.value)} className="w-full rounded-xl border px-3 py-2">
                <option value="">— Choisis un chapitre —</option>
                {subjectChapters.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </label>
            {chapterId && (
              <label className="block text-sm sm:col-span-2">
                <span className="mb-1 block font-medium text-gray-700">Partie <span className="text-gray-400">(facultatif : la partie que tu ne comprends pas)</span></span>
                <select value={partKey} onChange={(e) => setPartKey(e.target.value)} disabled={parts === null} className="w-full rounded-xl border px-3 py-2 disabled:opacity-60">
                  <option value="">{parts === null ? 'Chargement des parties…' : 'Tout le chapitre'}</option>
                  {(parts ?? []).map((p) => <option key={p.key} value={p.key}>{'\u00A0\u00A0'.repeat(Math.max(0, p.level - 1))}{p.title}</option>)}
                </select>
              </label>
            )}
          </div>
        )}

        {(tab === 'text' || tab === 'pdf') && (
          <div className="space-y-3">
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-gray-700">Titre {tab === 'pdf' && <span className="text-gray-400">(facultatif)</span>}</span>
              <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={MEDIA_LIMITS.titleMaxChars} className="w-full rounded-xl border px-3 py-2" placeholder="Ex. : Les fonctions logarithmes" />
            </label>
            {tab === 'text' ? (
              <label className="block text-sm">
                <span className="mb-1 block font-medium text-gray-700">Texte du cours</span>
                <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} className="w-full rounded-xl border px-3 py-2 font-mono text-xs" placeholder="Colle ici le contenu de ton cours (200 caractères au moins)." />
                <span className="text-xs text-gray-400">{text.length.toLocaleString('fr-FR')} caractères</span>
              </label>
            ) : (
              <label className="block text-sm">
                <span className="mb-1 block font-medium text-gray-700">Fichier PDF (4 Mo au plus)</span>
                <input type="file" accept="application/pdf,.pdf" onChange={(e) => {
                  const f = e.target.files?.[0] ?? null
                  if (f && f.size > MEDIA_LIMITS.pdfMaxBytes) { setError('Le PDF dépasse 4 Mo. Envoie un fichier plus léger ou colle le texte.'); setFile(null); return }
                  setError(null); setFile(f)
                }} className="block w-full text-sm" />
                <span className="text-xs text-gray-400">Un PDF scanné (photo) ne contient pas de texte lisible : colle plutôt le texte.</span>
              </label>
            )}
            <label className="flex items-start gap-2 text-sm text-gray-700">
              <input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} className="mt-0.5 h-4 w-4 accent-blue-600" required />
              <span>J’ai le droit d’utiliser ce document (mon cours, mes notes, ou un document libre de droits). Il sera envoyé à Cognix IA pour écrire le script.</span>
            </label>
          </div>
        )}
      </Section>

      {/* Style visuel (vidéo seulement) */}
      {wantVideo && (
      <Section title="3. Le style visuel">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {MEDIA_STYLES.map((s) => {
            const meta = MEDIA_STYLE_META[s]
            const active = style === s
            return (
              <button
                key={s}
                type="button"
                disabled={!meta.available}
                aria-pressed={active}
                onClick={() => setStyle(s)}
                className={`overflow-hidden rounded-2xl border-2 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${active ? 'border-blue-600 ring-2 ring-blue-100' : 'border-gray-200 hover:border-gray-300'}`}
              >
                <StylePreview style={s} />
                <div className="p-2.5">
                  <p className="text-sm font-bold text-gray-900">{meta.label}</p>
                  <p className="text-[11px] leading-snug text-gray-500">{meta.available ? meta.description : 'Bientôt disponible'}</p>
                </div>
              </button>
            )
          })}
        </div>
      </Section>
      )}

      {/* La voix (ou les animateurs) */}
      <Section title={wantVideo ? '4. La voix' : '3. Les animateurs'} hint={wantPodcast ? 'Le premier pose les questions que tu te poses, le second explique.' : undefined}>
        {voices === null ? (
          <p className="text-sm text-gray-400">Chargement des voix…</p>
        ) : kindVoices.length === 0 ? (
          <p className="text-sm text-red-600">Les voix ne sont pas disponibles pour le moment.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {kindVoices.map((v) => (
              <div key={v.id} className={`flex items-center gap-3 rounded-xl border-2 p-3 ${voiceId === v.id ? 'border-blue-600 bg-blue-50' : 'border-gray-200 bg-white'}`}>
                <button type="button" onClick={() => setVoiceId(v.id)} aria-pressed={voiceId === v.id} className="flex-1 text-left">
                  <p className="text-sm font-bold text-gray-900">{v.label} {v.kind !== 'duo' && <span className="font-normal text-gray-500">· {v.gender === 'female' ? 'féminine' : 'masculine'}</span>}</p>
                  <p className="text-xs text-gray-500">{MEDIA_VOICE_TONE_LABELS[v.tone]} — {v.description}</p>
                </button>
                <button
                  type="button"
                  onClick={() => preview(v)}
                  disabled={!v.sample_url}
                  aria-label={playing === v.id ? `Arrêter l’extrait de ${v.label}` : `Écouter ${v.label}`}
                  title={v.sample_url ? 'Écouter un extrait' : 'Extrait bientôt disponible'}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-900 text-white disabled:bg-gray-200 disabled:text-gray-400"
                >
                  {playing === v.id ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </button>
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* Formats (vidéo) : la durée est choisie automatiquement */}
      {wantVideo && (
      <Section title="5. Formats">
        {wantVideo && (
          <div className="flex flex-wrap gap-2">
            {MEDIA_FORMATS.map((f) => (
              <Chip key={f} active={formats.includes(f)} onClick={() => toggleFormat(f)}>
                <span className="block">{MEDIA_FORMAT_META[f].label}</span>
                <span className="block text-[11px] font-normal text-gray-500">{MEDIA_FORMAT_META[f].usage}</span>
              </Chip>
            ))}
          </div>
        )}
      </Section>
      )}

      {wantVideo && (
        <Section title="6. Options">
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle checked={includeQuiz} onChange={setIncludeQuiz} label="Quiz de révision" hint="Quelques questions à la fin" />
            <Toggle checked={includeSubtitles} onChange={setIncludeSubtitles} label="Sous-titres" hint="Affichés dans la vidéo et téléchargeables" />
          </div>
          {formats.length === 0 && <p className="text-sm text-red-600">Choisis au moins un format vidéo.</p>}
        </Section>
      )}

      <div className="flex flex-col gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-gray-600">
          Coût : <strong>{minCost === maxCost ? minCost : `${minCost} à ${maxCost}`} {maxCost > 1 ? 'crédits' : 'crédit'}</strong> selon la longueur de ce que tu as choisi (la durée s’adapte toute seule), rendus si la génération échoue.
          Tout se fait tout seul : tu peux fermer la page.
        </p>
        <button
          type="button"
          onClick={submit}
          disabled={!canSubmit}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:bg-gray-300"
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {submitting ? 'Analyse du cours…' : wantPodcast ? 'Créer le podcast' : 'Créer la vidéo'}
        </button>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    </div>
  )
}
