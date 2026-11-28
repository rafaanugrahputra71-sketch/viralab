import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { CLIPS, TEMPLATES } from '../data'
import type { Clip } from '../data'
import { Icon, MarketingNav } from '../components/ui'
import { usePageMeta } from '../lib/meta'
import { QUOTA_LIMIT, readQuotaUsed } from '../lib/quota'
import { readJobs } from '../lib/jobs'
import type { Job } from '../lib/jobs'
import { useToast } from '../lib/toast'

// File unduhan yang tersedia dirender 1080×1920 dengan hook varian 1, jadi pilihan
// output dikunci ke nilai itu agar panel tidak menawarkan sesuatu yang tidak ada.
const OUTPUT = { key: '1080p', mult: '×1,0', size: '1080×1920', hookIndex: 0 }

const CAPTIONS = [
  { key: 'bold-pop', note: 'Bold uppercase · highlight volt' },
  { key: 'clean-calm', note: 'Sentence case · subtitle bersih' },
]

const MIN_TRIM = 6
const HOOK_SHARE = 0.18
const CTA_SHARE = 0.18

type EditState = { inPoint: number; outPoint: number; hookIndex: number }
type RenderSnap = EditState & { vScore: number }

function fmt(seconds: number) {
  const total = Math.max(0, Math.round(seconds))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

function baseEdit(clip: Clip): EditState {
  return { inPoint: 0, outPoint: clip.seconds, hookIndex: 0 }
}

function projectedScore(clip: Clip, edit: EditState) {
  const moment = clip.hookMoments[edit.hookIndex] ?? clip.hookMoments[0]
  const length = edit.outPoint - edit.inPoint
  let trim = 0
  if (length < 15) trim -= 0.05
  else if (length <= 40) trim += 0.02
  else if (length > 50) trim -= 0.03
  if (Math.abs(moment.at - edit.inPoint) <= 1.5) trim += 0.01
  if (edit.outPoint - moment.at < 6) trim -= 0.02
  const score = clip.vScore + moment.gain + trim
  return Math.min(0.97, Math.max(0.5, Math.round(score * 100) / 100))
}

function snapOf(clip: Clip, edit: EditState): RenderSnap {
  return { ...edit, vScore: projectedScore(clip, edit) }
}

// Tanpa render/trim, skor yang tampil adalah skor klip dari job apa adanya.
function baseSnap(clip: Clip): RenderSnap {
  return { ...baseEdit(clip), vScore: clip.vScore }
}

function isSameEdit(a: EditState, b: EditState) {
  return a.inPoint === b.inPoint && a.outPoint === b.outPoint && a.hookIndex === b.hookIndex
}

function signed(value: number, digits: number) {
  const abs = Math.abs(value).toFixed(digits)
  return `${value > 0 ? '+' : value < 0 ? '−' : ''}${abs}`
}

function round1(value: number) {
  return Math.round(value * 10) / 10
}

const STORE_KEY = 'viralab.review.clips.v1'

type StoredState = {
  edits?: Record<string, Partial<EditState>>
  renders?: Record<string, Partial<RenderSnap>>
}

function clampEdit(clip: Clip, raw: Partial<EditState> | undefined): EditState {
  const base = baseEdit(clip)
  if (!raw) return base
  const rawIn = typeof raw.inPoint === 'number' && Number.isFinite(raw.inPoint) ? raw.inPoint : base.inPoint
  const inPoint = round1(Math.min(Math.max(0, rawIn), clip.seconds - MIN_TRIM))
  const rawOut = typeof raw.outPoint === 'number' && Number.isFinite(raw.outPoint) ? raw.outPoint : base.outPoint
  const outPoint = round1(Math.min(Math.max(inPoint + MIN_TRIM, rawOut), clip.seconds))
  return { inPoint, outPoint, hookIndex: OUTPUT.hookIndex }
}

// Klip yang ditinjau mengikuti job: judul, skor, QC, dan platform datang dari store job,
// sedangkan berkas pratinjau/hook/caption tetap memakai aset contoh yang ditunjuk `preview`.
function clipsForJob(job: Job | undefined): Clip[] {
  if (!job || job.clips.length === 0) return CLIPS
  return job.clips.map((item, position) => {
    const source = CLIPS[item.preview ?? position % CLIPS.length] ?? CLIPS[0]
    return {
      ...source,
      id: item.id,
      index: position + 1,
      title: item.title,
      vScore: item.v,
      qc: item.qc,
      platform: item.platform,
    }
  })
}

function loadState(clips: Clip[]): { edits: Record<string, EditState>; renders: Record<string, RenderSnap> } {
  const state = { edits: {} as Record<string, EditState>, renders: {} as Record<string, RenderSnap> }
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORE_KEY) ?? '{}') as StoredState
    for (const clip of clips) {
      const storedEdit = parsed.edits?.[clip.id]
      if (storedEdit) state.edits[clip.id] = clampEdit(clip, storedEdit)
      const storedSnap = parsed.renders?.[clip.id]
      if (storedSnap) state.renders[clip.id] = snapOf(clip, clampEdit(clip, storedSnap))
    }
  } catch {
    // Data rusak atau localStorage diblokir: mulai dari keadaan awal.
  }
  return state
}

export default function Review() {
  usePageMeta(
    'Review klip · Viralab',
    'Tinjau tiga klip, atur potongan, salin caption, dan unduh MP4 1080×1920.',
  )
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const jobId = id ?? 'vlb-9f1'
  const job = readJobs().find((item) => item.id === jobId)
  const clips = clipsForJob(job)
  const requestedClip = Number(params.get('clip') ?? 0)
  const initialClip = Number.isFinite(requestedClip)
    ? Math.min(clips.length - 1, Math.max(0, Math.trunc(requestedClip)))
    : 0
  const [stored] = useState(() => loadState(clips))
  const [selected, setSelected] = useState(initialClip)
  const [edits, setEdits] = useState<Record<string, EditState>>(stored.edits)
  const [renders, setRenders] = useState<Record<string, RenderSnap>>(stored.renders)
  const [lastDiff, setLastDiff] = useState<{ clipId: string; prev: RenderSnap; next: RenderSnap } | null>(null)
  const [dragging, setDragging] = useState<'in' | 'out' | null>(null)
  const [template, setTemplate] = useState(clips[0].template)
  const [caption, setCaption] = useState('bold-pop')
  const [platform, setPlatform] = useState(params.get('platform') ?? clips[0].platform)
  const [rendering, setRendering] = useState(false)
  const { toast, notify } = useToast(2600)
  const [playing, setPlaying] = useState(false)
  const trackRef = useRef<HTMLDivElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)

  useEffect(() => {
    try {
      if (!Object.keys(edits).length && !Object.keys(renders).length) {
        window.localStorage.removeItem(STORE_KEY)
        return
      }
      window.localStorage.setItem(STORE_KEY, JSON.stringify({ edits, renders }))
    } catch {
      // localStorage penuh atau diblokir: state tetap berjalan di memori.
    }
  }, [edits, renders])

  const clipParam = params.get('clip')

  // URL adalah sumber pilihan klip: tautan ?clip= dan tombol back/forward selalu sinkron.
  useEffect(() => {
    if (clipParam === null) return
    const next = Number(clipParam)
    if (!Number.isFinite(next)) return
    setSelected(Math.min(clips.length - 1, Math.max(0, Math.trunc(next))))
  }, [clipParam, clips.length])

  const clip = clips[Math.min(selected, clips.length - 1)]
  const draft = edits[clip.id] ?? baseEdit(clip)
  const applied = renders[clip.id] ?? baseSnap(clip)
  const draftScore = projectedScore(clip, draft)
  const dirty = !isSameEdit(draft, applied)
  const draftLength = draft.outPoint - draft.inPoint
  const hookMoment = clip.hookMoments[draft.hookIndex] ?? clip.hookMoments[0]
  const hook = clip.hookVariants[draft.hookIndex]
  const diff = lastDiff && lastDiff.clipId === clip.id ? lastDiff : null
  const hasSaved =
    Object.keys(renders).length > 0 || clips.some((c) => !isSameEdit(edits[c.id] ?? baseEdit(c), baseEdit(c)))
  const clipCost = Number(params.get('cost')) || 62
  const quotaLeft = Math.max(0, QUOTA_LIMIT - readQuotaUsed())

  const hookEnd = draft.inPoint + draftLength * HOOK_SHARE
  const ctaStart = draft.outPoint - draftLength * CTA_SHARE
  const segments = [
    { key: 'hook', label: 'Hook', from: draft.inPoint, to: hookEnd },
    { key: 'body', label: 'Body', from: hookEnd, to: ctaStart },
    { key: 'cta', label: 'CTA', from: ctaStart, to: draft.outPoint },
  ]
  const pct = (seconds: number) => `${(seconds / clip.seconds) * 100}%`
  const hookInside = hookMoment.at >= draft.inPoint && hookMoment.at <= draft.outPoint

  useEffect(() => {
    videoRef.current?.pause()
    setPlaying(false)
  }, [clip.id])

  function togglePlay() {
    const video = videoRef.current
    if (!video) return
    if (video.paused) {
      void video.play().catch(() => notify('Video belum bisa diputar di peramban ini.'))
    } else {
      video.pause()
    }
  }

  async function copyCaption() {
    try {
      await navigator.clipboard.writeText(clip.caption)
      notify('Caption klip disalin ke papan klip.')
    } catch {
      notify('Peramban memblokir papan klip — salin manual dari teks caption di panel ini.')
    }
  }

  function downloadAll() {
    clips.forEach((item, index) => {
      window.setTimeout(() => {
        const link = document.createElement('a')
        link.href = item.video
        link.download = `viralab-klip-${item.index}-1080x1920.mp4`
        document.body.appendChild(link)
        link.click()
        link.remove()
      }, index * 400)
    })
    notify(`Mengunduh ${clips.length} klip MP4 1080×1920.`)
  }

  function selectClip(index: number) {
    setSelected(index)
    const next = new URLSearchParams(params)
    next.set('clip', String(index))
    setParams(next, { replace: true })
  }

  function clearSaved() {
    setEdits({})
    setRenders({})
    setLastDiff(null)
    selectClip(0)
    notify('State klip dikembalikan ke awal — potongan, hook, dan hasil render dihapus.')
  }

  function clearDiff() {
    setLastDiff((d) => (d && d.clipId === clip.id ? null : d))
  }

  function moveHandle(edge: 'in' | 'out', seconds: number) {
    setEdits((prev) => {
      const current = prev[clip.id] ?? baseEdit(clip)
      if (edge === 'in') {
        const inPoint = Math.max(0, Math.min(seconds, current.outPoint - MIN_TRIM))
        return { ...prev, [clip.id]: { ...current, inPoint: round1(inPoint) } }
      }
      const outPoint = Math.min(clip.seconds, Math.max(seconds, current.inPoint + MIN_TRIM))
      return { ...prev, [clip.id]: { ...current, outPoint: round1(outPoint) } }
    })
    clearDiff()
  }

  function startDrag(edge: 'in' | 'out') {
    return (event: ReactPointerEvent<HTMLButtonElement>) => {
      event.preventDefault()
      setDragging(edge)
      const move = (ev: globalThis.PointerEvent) => {
        const track = trackRef.current
        if (!track) return
        const rect = track.getBoundingClientRect()
        const ratio = Math.min(1, Math.max(0, (ev.clientX - rect.left) / rect.width))
        moveHandle(edge, ratio * clip.seconds)
      }
      const end = () => {
        setDragging(null)
        window.removeEventListener('pointermove', move)
        window.removeEventListener('pointerup', end)
        window.removeEventListener('pointercancel', end)
      }
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', end)
      window.addEventListener('pointercancel', end)
    }
  }

  function nudge(edge: 'in' | 'out', event: ReactKeyboardEvent<HTMLButtonElement>) {
    const step = event.shiftKey ? 1 : 0.5
    const delta = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0
    if (!delta) return
    event.preventDefault()
    moveHandle(edge, (edge === 'in' ? draft.inPoint : draft.outPoint) + delta)
  }

  function resetTrim() {
    setEdits((prev) => ({
      ...prev,
      [clip.id]: { ...(prev[clip.id] ?? baseEdit(clip)), inPoint: 0, outPoint: clip.seconds },
    }))
    clearDiff()
  }

  function rerender() {
    const prev = renders[clip.id] ?? baseSnap(clip)
    const next = snapOf(clip, draft)
    setRendering(true)
    window.setTimeout(() => {
      setRenders((snaps) => ({ ...snaps, [clip.id]: next }))
      setRendering(false)
      setLastDiff({ clipId: clip.id, prev, next })
      notify(
        `Klip ${clip.index} dirender ulang · ${fmt(next.outPoint - next.inPoint)} · V ${next.vScore.toFixed(2)} (simulasi)`,
      )
    }, 1400)
  }

  return (
    <>
      <MarketingNav cta="Dashboard" />
      <main className="wrap" id="main">
        <div className="page-head">
          <div>
            <Link to={`/job/${jobId}`} className="tiny muted">
              ← Progres job
            </Link>
            <h1 className="h2" style={{ marginTop: 8, fontSize: 26 }}>
              Tiga klip, sudah diedit.
            </h1>
            <p className="tiny muted" style={{ marginTop: 4 }}>
              Job {jobId} · {job?.project ?? 'Podcast #214'} · {OUTPUT.key} · {platform} · lane priority · selesai
              9:41 dari estimasi 11:00
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {hasSaved && (
              <button className="btn" onClick={clearSaved}>
                <Icon name="refresh" size={15} /> Reset semua klip
              </button>
            )}
            <Link to="/app/library" className="btn">
              Library
            </Link>
            <Link to="/app" className="btn btn-primary">
              Dashboard owner <Icon name="arrow" size={15} />
            </Link>
          </div>
        </div>

        <div className="review-shell">
          <section>
            <div className="clip-grid">
              {clips.map((c, i) => {
                const cardDraft = edits[c.id] ?? baseEdit(c)
                const cardApplied = renders[c.id] ?? baseSnap(c)
                const cardHook = c.hookVariants[cardDraft.hookIndex]
                return (
                  <button
                    key={c.id}
                    className={`clip-card${i === selected ? ' on' : ''}`}
                    onClick={() => selectClip(i)}
                    aria-pressed={i === selected}
                    aria-label={`Pilih klip ${c.index}: ${c.title}`}
                  >
                    <div className="clip-thumb">
                      <img src={c.poster} alt={`Thumbnail klip ${c.index}`} />
                      <span className="clip-score">V {cardApplied.vScore.toFixed(2)}</span>
                      <span className="clip-dur">{fmt(cardApplied.outPoint - cardApplied.inPoint)}</span>
                      <span className="clip-hookmini">{cardHook}</span>
                    </div>
                    <div className="clip-meta">
                      <span>
                        Klip {c.index} · {c.platform}
                      </span>
                      <span className={`badge ${c.qc === 'pass' ? 'badge-pass' : 'badge-review'}`}>
                        {c.qc === 'pass' ? 'lolos QC' : 'perlu review'}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>

            <div className="stack" style={{ marginTop: 14 }}>
              <div className="card chart">
                <div className="chart-head">
                  <span className="chart-title">Kenapa tiga klip ini</span>
                  <span className="mono tiny muted">MMR λ 0,72 · ambang V ≥ 0,68</span>
                </div>
                <p className="tiny muted" style={{ marginBottom: 14 }}>
                  74 kandidat dipangkas dengan skor komposit enam sinyal, lalu dire-rank agar tidak berasal dari momen
                  yang sama. Klip ketiga lolos di ambang bawah, jadi ditandai perlu review.
                </p>
                <div style={{ display: 'grid', gap: 10 }}>
                  {clips.map((c, i) => {
                    const appliedScore = (renders[c.id] ?? baseSnap(c)).vScore
                    const rerendered = Boolean(renders[c.id]) && !isSameEdit(renders[c.id] ?? baseEdit(c), baseEdit(c))
                    return (
                    <button
                      key={c.id}
                      onClick={() => selectClip(i)}
                      className="field-inline"
                      style={{
                        border: '1px solid var(--line)',
                        borderRadius: 8,
                        background: i === selected ? '#f4f9f1' : 'var(--surface)',
                        padding: '9px 11px',
                        cursor: 'pointer',
                      }}
                    >
                      <span style={{ display: 'flex', gap: 9, alignItems: 'center', minWidth: 0 }}>
                        <span className="mono tiny muted">0{i + 1}</span>
                        <span
                          style={{
                            color: 'var(--ink)',
                            fontSize: 12.5,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {c.title}
                        </span>
                      </span>
                      <span className="mono tiny" style={{ color: 'var(--teal)' }}>
                        V {appliedScore.toFixed(2)} · retensi {c.retention}
                        {rerendered && <span className="muted"> · hasil render</span>}
                      </span>
                    </button>
                    )
                  })}
                </div>
              </div>

              <div className="notice">
                <Icon name="check" size={15} />
                <span>
                  <strong>Semua klip lolos pemeriksaan otomatis:</strong> loudness −14 LUFS, true peak −1 dBTP,
                  caption di dalam safe area, durasi 12–90 detik.
                </span>
              </div>
            </div>
          </section>

          <aside className="inspector">
            <div className="card">
              <div className="panel-head">
                <span className="panel-title">
                  Klip {clip.index} · {fmt(draftLength)}
                </span>
                <span className="chip mono" style={{ fontSize: 10.5 }}>
                  {OUTPUT.key}
                </span>
              </div>

              <div className="inspector-body">
                <div className="player">
                  <video
                    ref={videoRef}
                    src={clip.video}
                    poster={clip.poster}
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    aria-label={`Pratinjau klip ${clip.index}`}
                    onPlay={() => setPlaying(true)}
                    onPause={() => setPlaying(false)}
                  />
                  <div className="player-moment">
                    <span>
                      Hook {draft.hookIndex + 1}/3
                    </span>
                    <span>momen {fmt(hookMoment.at)}</span>
                  </div>
                  <div className="player-hook">{hook}</div>
                  <p className="player-caption">
                    Kalau audiens berhenti di <mark>detik ketiga</mark>, sisanya tidak pernah ditonton.
                  </p>
                  <button
                    className={`play-btn${playing ? ' playing' : ''}`}
                    aria-label={playing ? 'Jeda pratinjau klip' : 'Putar pratinjau klip'}
                    onClick={togglePlay}
                  >
                    <Icon name="play" size={18} />
                  </button>
                </div>

                <div className="ctrl-row">
                  <span>1080×1920 · 30 fps · {fmt(draftLength)}</span>
                  <span>{dirty ? `V ${draftScore.toFixed(2)} · proyeksi` : `V ${applied.vScore.toFixed(2)}`}</span>
                </div>

                <details className="transcript">
                  <summary>Transkrip contoh klip ini</summary>
                  <p>{clip.caption}</p>
                  <p className="tiny muted">
                    Video contoh tidak memakai track caption terpisah; teks di atas adalah caption yang dirender ke
                    dalam klip.
                  </p>
                </details>

                <div className="timeline">
                  <div className="field-inline">
                    <span>Timeline · potong klip</span>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={resetTrim}
                      disabled={draft.inPoint === 0 && draft.outPoint === clip.seconds}
                    >
                      <Icon name="refresh" size={13} /> Reset trim
                    </button>
                  </div>

                  <div className="tl-track" ref={trackRef} aria-hidden="false">
                    {segments.map((segment) => (
                      <div
                        key={segment.key}
                        className={`tl-seg ${segment.key}`}
                        style={{ left: pct(segment.from), width: pct(segment.to - segment.from) }}
                      >
                        <span>{segment.label}</span>
                      </div>
                    ))}

                    {draft.inPoint > 0 && (
                      <span className="tl-dim start" style={{ width: pct(draft.inPoint) }} />
                    )}
                    {draft.outPoint < clip.seconds && (
                      <span className="tl-dim end" style={{ left: pct(draft.outPoint) }} />
                    )}

                    {hookInside && (
                      <span className="tl-pin" style={{ left: pct(hookMoment.at) }} aria-hidden="true" />
                    )}

                    <button
                      type="button"
                      className={`tl-handle${dragging === 'in' ? ' drag' : ''}`}
                      data-edge="in"
                      style={{ left: pct(draft.inPoint) }}
                      role="slider"
                      aria-label="Titik masuk potongan"
                      aria-valuemin={0}
                      aria-valuemax={clip.seconds - MIN_TRIM}
                      aria-valuenow={round1(draft.inPoint)}
                      aria-valuetext={`Masuk ${fmt(draft.inPoint)}`}
                      onPointerDown={startDrag('in')}
                      onKeyDown={(event) => nudge('in', event)}
                    />
                    <button
                      type="button"
                      className={`tl-handle${dragging === 'out' ? ' drag' : ''}`}
                      data-edge="out"
                      style={{ left: pct(draft.outPoint) }}
                      role="slider"
                      aria-label="Titik keluar potongan"
                      aria-valuemin={MIN_TRIM}
                      aria-valuemax={clip.seconds}
                      aria-valuenow={round1(draft.outPoint)}
                      aria-valuetext={`Keluar ${fmt(draft.outPoint)}`}
                      onPointerDown={startDrag('out')}
                      onKeyDown={(event) => nudge('out', event)}
                    />
                  </div>

                  <div className="tl-legend">
                    <span>
                      <i style={{ background: '#e6f2cc' }} /> Hook
                    </span>
                    <span>
                      <i style={{ background: '#e8efea' }} /> Body
                    </span>
                    <span>
                      <i style={{ background: '#fbe4d6' }} /> CTA
                    </span>
                    <span>
                      <i style={{ background: 'var(--signal)' }} /> Momen hook
                    </span>
                  </div>

                  <div className="ctrl-row">
                    <span>Masuk {fmt(draft.inPoint)}</span>
                    <span>Durasi {fmt(draftLength)}</span>
                    <span>Keluar {fmt(draft.outPoint)}</span>
                  </div>
                </div>

                <div className="reason">
                  <strong>Kenapa dipilih</strong>
                  {clip.reason}
                </div>

                <div>
                  <div className="field-inline" style={{ marginBottom: 7 }}>
                    <span>Momen hook · 3 kandidat</span>
                    <span className="mono tiny muted">dipakai: varian 1</span>
                  </div>
                  <div className="hook-variants">
                    {clip.hookVariants.map((variant, i) => {
                      const moment = clip.hookMoments[i]
                      const active = i === OUTPUT.hookIndex
                      return (
                        <div
                          key={variant}
                          className={`hook-variant${active ? ' on' : ' locked'}`}
                          aria-disabled={!active}
                        >
                          <span className="hook-text">{variant}</span>
                          <span className="hook-meta">
                            <span>momen {fmt(moment.at)}</span>
                            <span>{active ? 'ikut terunduh' : 'butuh render ulang'}</span>
                          </span>
                        </div>
                      )
                    })}
                  </div>
                  {!hookInside && (
                    <p className="pending-note" style={{ marginTop: 7 }}>
                      Momen hook di luar potongan — geser pegangan agar hook ikut terpotong, atau reset trim.
                    </p>
                  )}
                </div>

                <div style={{ display: 'grid', gap: 8 }}>
                  {[
                    ['Hook', clip.signals.hook],
                    ['Narasi', clip.signals.narrative],
                    ['Prediksi retensi', clip.signals.retention],
                  ].map(([label, value]) => (
                    <div key={label as string}>
                      <div className="field-inline" style={{ marginBottom: 4 }}>
                        <span>{label}</span>
                        <span className="mono tiny">{Math.round((value as number) * 100)}</span>
                      </div>
                      <div className="bar">
                        <i style={{ width: `${(value as number) * 100}%` }} />
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'grid', gap: 6 }}>
                  <div className="field-inline">
                    <span>Resolusi · kuota</span>
                    <span className="mono tiny" style={{ color: 'var(--ink)' }}>
                      {OUTPUT.key} {OUTPUT.mult} · {OUTPUT.size}
                    </span>
                  </div>
                  <p className="tiny muted" style={{ margin: 0 }}>
                    Unduhan tersedia di {OUTPUT.size}. 1440p/720p butuh render ulang di paket Pro, jadi tidak
                    ditawarkan di prototipe ini.
                  </p>
                </div>

                <div className="field-inline">
                  <span>Preset</span>
                  <select
                    className="select"
                    value={template}
                    onChange={(e) => setTemplate(e.target.value)}
                    aria-label="Preset editing"
                  >
                    {TEMPLATES.map((t) => (
                      <option key={t.id} value={t.name}>
                        {t.name}
                      </option>
                    ))}
                    {!TEMPLATES.some((t) => t.name === template) && <option value={template}>{template}</option>}
                  </select>
                </div>

                <div className="field-inline">
                  <span>Caption</span>
                  <select
                    className="select"
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    aria-label="Gaya caption"
                  >
                    {CAPTIONS.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.key} · {c.note}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="field-inline" style={{ marginBottom: 6 }}>
                    <span>Platform target</span>
                    <span className="mono tiny muted">safe area</span>
                  </div>
                  <div className="seg">
                    {['TikTok', 'Reels', 'Shorts'].map((p) => (
                      <button key={p} className={platform === p ? 'on' : ''} onClick={() => setPlatform(p)}>
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="notice">
                  <Icon name="download" size={15} />
                  <span>
                    Kuota job ini <strong>{clipCost} menit</strong> · sisa {quotaLeft.toLocaleString('id-ID')} dari{' '}
                    {QUOTA_LIMIT.toLocaleString('id-ID')}. Render ulang di prototipe ini hanya simulasi dan tidak
                    memotong kuota tambahan.
                  </span>
                </div>

                {dirty && (
                  <p className="pending-note">
                    Potongan {fmt(draftLength)} · V proyeksi {draftScore.toFixed(2)} — belum dirender.
                  </p>
                )}

                <div style={{ display: 'grid', gap: 8 }}>
                  <button className="btn btn-primary btn-block" onClick={rerender} disabled={rendering}>
                    <Icon name="refresh" size={15} /> {rendering ? 'Merender ulang…' : 'Render ulang'}
                  </button>

                  {diff && (
                    <div className="diff-card" aria-live="polite">
                      <div className="diff-head">
                        <span className="diff-title">Hasil render ulang</span>
                        <span className="mono tiny muted">1,4 s · simulasi</span>
                      </div>
                      <div className="diff-row">
                        <span>Durasi</span>
                        <span className="vals">
                          {fmt(diff.prev.outPoint - diff.prev.inPoint)} <span className="muted">→</span>{' '}
                          {fmt(diff.next.outPoint - diff.next.inPoint)}
                        </span>
                        <span className="diff-delta">
                          {signed(
                            diff.next.outPoint - diff.next.inPoint - (diff.prev.outPoint - diff.prev.inPoint),
                            0,
                          )}{' '}
                          dtk
                        </span>
                      </div>
                      <div className="diff-row">
                        <span>V-score</span>
                        <span className="vals">
                          {diff.prev.vScore.toFixed(2)} <span className="muted">→</span>{' '}
                          {diff.next.vScore.toFixed(2)}
                        </span>
                        <span
                          className={`diff-delta${diff.next.vScore > diff.prev.vScore ? ' up' : ''
                            }${diff.next.vScore < diff.prev.vScore ? ' down' : ''}`}
                        >
                          {signed(diff.next.vScore - diff.prev.vScore, 2)}
                        </span>
                      </div>
                      <div className="diff-row">
                        <span>Momen hook</span>
                        <span className="vals">
                          {fmt(clip.hookMoments[diff.prev.hookIndex].at)} <span className="muted">→</span>{' '}
                          {fmt(clip.hookMoments[diff.next.hookIndex].at)}
                        </span>
                        <span className="diff-delta">
                          {diff.prev.hookIndex === diff.next.hookIndex
                            ? 'tetap'
                            : `kandidat ${diff.next.hookIndex + 1}`}
                        </span>
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <a
                      className="btn"
                      href={clip.video}
                      download={`viralab-klip-${clip.index}-1080x1920.mp4`}
                      title={`MP4 ${OUTPUT.size} · 30 fps · H.264 · hook varian ${OUTPUT.hookIndex + 1}`}
                    >
                      <Icon name="download" size={15} /> Unduh
                    </a>
                    <button className="btn" onClick={() => notify('Penjadwalan sosial tersedia di paket Pro (simulasi)')}>
                      <Icon name="calendar" size={15} /> Jadwalkan
                    </button>
                    <button className="btn" onClick={copyCaption}>
                      <Icon name="captions" size={15} /> Salin caption
                    </button>
                    <button className="btn" onClick={downloadAll}>
                      <Icon name="download" size={15} /> Unduh 3 klip
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {toast && (
        <div key={toast.id} className="toast" role="status">
          <span className="dot" />
          {toast.message}
        </div>
      )}
    </>
  )
}
