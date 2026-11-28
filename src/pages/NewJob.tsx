import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { CLIPS, PRICING } from '../data'
import { Icon, MarketingNav } from '../components/ui'
import { QUOTA_LIMIT, readQuotaUsed } from '../lib/quota'
import { createJob } from '../lib/jobs'
import { usePageMeta } from '../lib/meta'

const PLATFORMS = ['TikTok', 'Reels', 'Shorts']
const RESOLUTIONS = [
  { key: '480p', mult: 0.5, note: '×0,5', locked: 'paket Coba · belum aktif' },
  { key: '720p', mult: 0.75, note: '×0,75', locked: 'butuh paket Kreator' },
  { key: '1080p', mult: 1, note: '×1', locked: null },
  { key: '1440p', mult: 1.75, note: '×1,75 · 2K', locked: 'butuh render Pro' },
]
const SOURCE_MINUTES = 62

export default function NewJob() {
  usePageMeta(
    'Job baru · Viralab',
    'Tempel tautan video, pilih platform dan resolusi, lihat biaya kuota sebelum membuat klip.',
    '/new',
  )

  const [params] = useSearchParams()
  const plan = params.get('plan')
  const planName = PRICING.find((p) => p.name.toLowerCase() === plan)?.name ?? 'Pro'

  const [url, setUrl] = useState(params.get('url') ?? '')
  const [platform, setPlatform] = useState('TikTok')
  const [resolution, setResolution] = useState('1080p')
  const [notify, setNotify] = useState(true)
  const [touched, setTouched] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const valid = /^https?:\/\/.+\..+/.test(url.trim())
  const selected = RESOLUTIONS.find((r) => r.key === resolution) ?? RESOLUTIONS[2]
  const quota = Math.round(SOURCE_MINUTES * selected.mult)
  const remaining = Math.max(0, QUOTA_LIMIT - readQuotaUsed())

  const estimate = useMemo(() => {
    const base = resolution === '1440p' ? 12.5 : resolution === '480p' ? 8.4 : 10.2
    return `${Math.floor(base)}:${String(Math.round((base % 1) * 60)).padStart(2, '0')}`
  }, [resolution])

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setTouched(true)
    setError('')
    if (!valid) return
    if (remaining < quota) {
      setError(
        `Sisa kuota ${remaining} menit, job ini butuh ${quota} menit. Lakukan top-up atau reset kuota demo di Billing.`,
      )
      return
    }
    // Job baru dan pemotongan kuota masuk ke store yang sama dalam satu langkah.
    const job = createJob({ project: 'Podcast #214', platform, resolution: selected.key, minutes: quota })
    const query = new URLSearchParams({
      platform,
      resolution: selected.key,
      cost: String(quota),
      clip: '0',
    })
    navigate(`/job/${job.id}?${query.toString()}`)
  }

  return (
    <>
      <MarketingNav cta="Buat klip" />
      <main className="wrap" id="main">
        <div className="page-head">
          <div>
            <span className="eyebrow">Job baru · paket {planName}</span>
            <h1 className="h2" style={{ marginTop: 10 }}>
              Satu tautan, tiga klip.
            </h1>
            <p className="muted tiny" style={{ marginTop: 6 }}>
              Parameter di bawah hanya dua keputusan: resolusi dan platform. Sisanya default yang masuk akal.
            </p>
          </div>
          <div className="seg" style={{ alignItems: 'center', gap: 14 }}>
            <span className="tiny muted">
              <strong style={{ color: 'var(--ink)' }}>1</strong> Tautan
            </span>
            <span className="tiny muted">2 Parameter</span>
            <span className="tiny muted">3 Proses</span>
          </div>
        </div>

        <form className="wizard" onSubmit={submit} noValidate>
          <div className="card" style={{ padding: 22 }}>
            <div className="field">
              <label htmlFor="source">Tautan video panjang</label>
              <input
                id="source"
                className="input"
                placeholder="https://youtube.com/watch?v=…"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                aria-invalid={touched && !valid}
                aria-describedby="source-hint"
              />
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 12,
                  marginTop: 7,
                  flexWrap: 'wrap',
                }}
              >
                <span className="tiny muted" id="source-hint">
                  {touched && !valid ? (
                    <span style={{ color: 'var(--signal)' }}>Tautan belum valid. Contoh: youtube.com/watch?v=…</span>
                  ) : (
                    'YouTube, Google Drive, atau unggah file hingga 10 GB.'
                  )}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setUrl('https://youtube.com/watch?v=podcast214')}
                >
                  Pakai tautan contoh
                </button>
              </div>
            </div>

            <fieldset className="field fieldset">
              <legend>Platform target</legend>
              <div className="seg">
                {PLATFORMS.map((p) => (
                  <button
                    type="button"
                    key={p}
                    className={platform === p ? 'on' : ''}
                    aria-pressed={platform === p}
                    onClick={() => setPlatform(p)}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <p className="tiny muted" style={{ marginTop: 7 }}>
                Safe area caption menyesuaikan: TikTok 420 px, Reels 380 px, Shorts 320 px dari bawah.
              </p>
            </fieldset>

            <fieldset className="field fieldset">
              <legend>Resolusi</legend>
              <div className="seg">
                {RESOLUTIONS.map((r) => {
                  const active = resolution === r.key
                  return (
                    <button
                      type="button"
                      key={r.key}
                      className={`${active ? 'on' : ''}${r.locked ? ' locked' : ''}`}
                      aria-pressed={active}
                      aria-disabled={Boolean(r.locked)}
                      disabled={Boolean(r.locked)}
                      title={r.locked ?? `Render ${r.key} tersedia`}
                      onClick={() => setResolution(r.key)}
                    >
                      {r.key}
                      <small>{r.locked ?? r.note}</small>
                    </button>
                  )
                })}
              </div>
              <p className="tiny muted" style={{ marginTop: 7 }}>
                Prototipe ini hanya merender <strong>1080p (1080×1920)</strong>; pilihan lain butuh paket dan render
                ulang, jadi dikunci agar tidak menjanjikan file yang tidak ada.
              </p>
            </fieldset>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={notify}
                onChange={(e) => setNotify(e.target.checked)}
                style={{ marginTop: 3, accentColor: '#0e5c52' }}
              />
              <span>
                Kirim email saat klip siap — saya menutup tab ini.
                <span className="tiny muted" style={{ display: 'block' }}>
                  Pengiriman email belum aktif di prototipe; status job tetap tersimpan di peramban ini.
                </span>
              </span>
            </label>

            {error && (
              <p className="tiny" role="alert" style={{ color: 'var(--signal)', marginTop: 14 }}>
                {error}{' '}
                <Link to="/app/billing" className="tiny" style={{ textDecoration: 'underline' }}>
                  Buka Billing
                </Link>
              </p>
            )}

            <div style={{ display: 'flex', gap: 10, marginTop: 22, flexWrap: 'wrap' }}>
              <button className="btn btn-primary btn-lg" type="submit">
                Buat klip <Icon name="arrow" size={15} />
              </button>
              <Link to="/" className="btn btn-lg">
                Batal
              </Link>
            </div>
          </div>

          <aside className="summary">
            <div className="card">
              <div className="panel-head">
                <span className="panel-title">Pratinjau sumber</span>
                <span className="chip mono" style={{ fontSize: 10.5 }}>
                  {valid ? 'siap' : 'menunggu tautan'}
                </span>
              </div>
              <div className="summary-body">
                <div className="thumb16">
                  <img src={CLIPS[0].poster} alt="Pratinjau video sumber" />
                  <span className="dur">1:02:14</span>
                </div>
                <div className="summary-row">
                  <span>Judul terdeteksi</span>
                  <strong>Podcast #214 — Retensi &amp; Hook</strong>
                </div>
                <p className="tiny muted" style={{ margin: 0 }}>
                  Metadata contoh: apa pun tautan yang ditempel, prototipe memakai video demo yang sama.
                </p>
                <div className="summary-row">
                  <span>Metadata</span>
                  <strong>1080p · 30 fps · 1 pembicara</strong>
                </div>
                <hr className="divider" />
                <div className="summary-row">
                  <span>Klip yang dihasilkan</span>
                  <strong>1–3 klip</strong>
                </div>
                <div className="summary-row">
                  <span>Biaya kuota</span>
                  <strong>{quota} menit</strong>
                </div>
                <div className="summary-row">
                  <span>Sisa setelah job</span>
                  <strong style={{ color: remaining < quota ? 'var(--signal)' : 'var(--ink)' }}>
                    {Math.max(0, remaining - quota)} menit
                  </strong>
                </div>
                <div className="summary-row">
                  <span>Estimasi proses</span>
                  <strong>{estimate} menit</strong>
                </div>
                <div className="summary-row">
                  <span>Resolusi output</span>
                  <strong>1080×1920 · {selected.key}</strong>
                </div>

                <div className="notice" style={{ marginTop: 2 }}>
                  <Icon name="clock" size={15} />
                  <span>
                    Antrean saat ini <strong>kosong</strong>. Lane{' '}
                    <strong>{planName === 'Studio' ? 'studio' : 'standard'}</strong> — estimasi ini perkiraan, bukan
                    janji SLA.
                  </span>
                </div>

                <p className="tiny muted">
                  Kuota dipotong saat job dimulai (di prototipe: saat tombol “Buat klip” ditekan) dan dikembalikan
                  penuh bila render gagal.
                </p>
              </div>
            </div>
          </aside>
        </form>
      </main>
    </>
  )
}
