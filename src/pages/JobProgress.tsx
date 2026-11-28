import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { CLIPS, STAGES } from '../data'
import { Icon, MarketingNav } from '../components/ui'
import { usePageMeta } from '../lib/meta'
import { QUOTA_LIMIT, readQuotaUsed } from '../lib/quota'
import { completeJob, readJobs } from '../lib/jobs'

const TOTAL = STAGES.reduce((sum, s) => sum + s.seconds, 0)

export default function JobProgress() {
  usePageMeta(
    'Memproses job · Viralab',
    'Progres per tahap: ingest, transkripsi, pencarian momen viral, lalu render tiga klip.',
  )

  const { id } = useParams()
  const jobId = id ?? 'vlb-9f1'
  const [params] = useSearchParams()
  const platform = params.get('platform') ?? 'TikTok'
  const resolution = params.get('resolution') ?? '1080p'
  const cost = params.get('cost')
  // Job yang sudah selesai tidak diulang dari 0% saat halamannya dibuka lagi.
  const [job] = useState(() => readJobs().find((item) => item.id === jobId))
  const [elapsed, setElapsed] = useState(() => (job?.completedAt ? TOTAL : 0))
  const [done, setDone] = useState(Boolean(job?.completedAt))
  const navigate = useNavigate()

  useEffect(() => {
    if (done) return
    const timer = window.setInterval(() => {
      setElapsed((value) => {
        const next = Math.min(value + 0.1, TOTAL)
        if (next >= TOTAL) {
          setDone(true)
          window.clearInterval(timer)
        }
        return next
      })
    }, 100)
    return () => window.clearInterval(timer)
  }, [done])

  // Job masuk store begitu simulasi selesai, sehingga muncul di dashboard dan library.
  useEffect(() => {
    if (done) completeJob(jobId)
  }, [done, jobId])

  const activeIndex = useMemo(() => {
    let acc = 0
    for (let i = 0; i < STAGES.length; i++) {
      acc += STAGES[i].seconds
      if (elapsed < acc) return i
    }
    return STAGES.length - 1
  }, [elapsed])

  const remaining = Math.max(0, TOTAL - elapsed)
  const pct = Math.round((elapsed / TOTAL) * 100)
  const clipOneReady = elapsed > STAGES[0].seconds + STAGES[1].seconds + 2
  const reviewHref = `/review/${jobId}?platform=${encodeURIComponent(platform)}&resolution=${encodeURIComponent(resolution)}&clip=0${cost ? `&cost=${encodeURIComponent(cost)}` : ''}`

  return (
    <>
      <MarketingNav cta="Dashboard" />
      <main className="wrap progress-wrap" id="main">
        <div className="prog-top">
          <div>
            <Link
              to="/app/library"
              className="tiny muted"
              style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}
            >
              ← Kembali ke library
            </Link>
            <h1 className="h2" style={{ marginTop: 10, fontSize: 26 }}>
              {job?.project ?? 'Podcast #214'} — Retensi &amp; Hook
            </h1>
            <p className="tiny muted" style={{ marginTop: 4 }}>
              Job {jobId} · YouTube · 1:02:14 · {resolution} · {platform}
              {cost ? ` · ${cost} menit kuota` : ''} · sisa {Math.max(0, QUOTA_LIMIT - readQuotaUsed())} menit
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span className="eyebrow" style={{ fontSize: 10 }}>
              {done ? 'Selesai' : 'Berjalan'}
            </span>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 4 }}>
              <span className="mono" style={{ fontSize: 22, fontWeight: 600 }}>
                {done ? '0:00' : `0:${String(Math.ceil(remaining)).padStart(2, '0')}`}
              </span>
              <span className="tiny muted">tersisa (simulasi)</span>
            </div>
          </div>
        </div>

        <div className="card progress-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontSize: 13, fontWeight: 600 }}>
              {done ? 'Tiga klip siap ditinjau' : `${STAGES[activeIndex].label}…`}
            </span>
            <span className="mono tiny muted">{pct}%</span>
          </div>
          <div
            className="bar"
            style={{ height: 8 }}
            role="progressbar"
            aria-label="Progres job"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-valuetext={`${pct} persen, ${done ? 'selesai' : `tahap ${STAGES[activeIndex].label}`}`}
          >
            <i style={{ width: `${pct}%` }} />
          </div>

          <p className="sr-only" aria-live="polite">
            {done ? 'Job selesai. Tiga klip siap ditinjau.' : `Tahap ${STAGES[activeIndex].label}, ${pct} persen.`}
          </p>

          <div className="stage-list">
            {STAGES.map((s, i) => {
              const start = STAGES.slice(0, i).reduce((a, b) => a + b.seconds, 0)
              const isDone = elapsed >= start + s.seconds
              const isActive = !isDone && elapsed >= start
              return (
                <div key={s.key} className={`stage${isDone ? ' done' : ''}${isActive ? ' active' : ''}`}>
                  <span className="stage-dot">{isDone ? '✓' : i + 1}</span>
                  <div>
                    <div className="stage-name">{s.label}</div>
                    <div className="stage-detail">{isDone ? s.detail : isActive ? 'Sedang diproses…' : 'Menunggu'}</div>
                  </div>
                  <span className="stage-time mono">{isDone ? `${s.seconds}s` : isActive ? '…' : '—'}</span>
                </div>
              )
            })}
          </div>

          {clipOneReady && (
            <div className="live-preview">
              <div className="mini-phone">
                <img src={CLIPS[0].poster} alt="Klip pertama" />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700 }}>Klip 1 siap — 0:32</div>
                <div className="tiny muted" style={{ marginTop: 2 }}>
                  V 0.81 · {CLIPS[0].hook}
                </div>
              </div>
              <button className="btn btn-sm" onClick={() => navigate(reviewHref)}>
                Tonton
              </button>
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, marginTop: 22, flexWrap: 'wrap' }}>
            <button
              className="btn btn-primary"
              disabled={!done}
              onClick={() => navigate(reviewHref)}
              style={{ opacity: done ? 1 : 0.45 }}
            >
              Lihat 3 klip <Icon name="arrow" size={15} />
            </button>
            {!done && (
              <button className="btn" onClick={() => setElapsed(TOTAL)}>
                Lewati simulasi
              </button>
            )}
            <Link to="/app" className="btn btn-ghost">
              Kerjakan nanti
            </Link>
          </div>
        </div>

        <div className="notice" style={{ marginTop: 18 }}>
          <Icon name="clock" size={15} />
          <span>
            <strong>Ini prototipe.</strong> Progres di atas disimulasikan ±26 detik. Di produksi, tahap yang sama
            memakan 9–12 menit dan ETA dihitung dari antrean sebenarnya.
          </span>
        </div>
      </main>
    </>
  )
}
