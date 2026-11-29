import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AI_QUALITY, CLIPS, INVOICES, PRICING, STAGE_LATENCY, TEAM, TEMPLATES } from '../data'
import { Brand, Icon } from '../components/ui'
import type { IconName } from '../components/ui'
import { buildKpis, jobsByDay, listClips, readJobs, subscribeJobs } from '../lib/jobs'
import type { Job } from '../lib/jobs'
import { QUOTA_LIMIT, quotaPct as quotaPercent, readQuotaUsed, resetQuota, subscribeQuota, writeQuotaUsed } from '../lib/quota'
import { usePageMeta } from '../lib/meta'
import { useToast } from '../lib/toast'

type TabKey = 'overview' | 'library' | 'analytics' | 'templates' | 'aiops' | 'team' | 'billing'

const NAV: { key: TabKey; label: string; icon: IconName; tag?: string }[] = [
  { key: 'overview', label: 'Overview', icon: 'grid' },
  { key: 'library', label: 'Library', icon: 'film' },
  { key: 'analytics', label: 'Analytics', icon: 'chart' },
  { key: 'templates', label: 'Templates', icon: 'layers' },
  { key: 'aiops', label: 'AI Ops', icon: 'spark', tag: 'owner' },
  { key: 'team', label: 'Team', icon: 'users' },
  { key: 'billing', label: 'Billing', icon: 'card' },
]

const TAB_META: Record<TabKey, { title: string; sub: string }> = {
  overview: { title: 'Overview', sub: 'Produksi, kualitas, dan antrean dalam satu layar.' },
  library: { title: 'Library', sub: 'Semua klip yang dihasilkan workspace ini.' },
  analytics: { title: 'Analytics', sub: 'Dari job sampai dampak — dipisah agar tidak saling mengaburkan.' },
  templates: { title: 'Templates', sub: 'Parameter editing sebagai data, bukan kode.' },
  aiops: { title: 'AI Ops', sub: 'Apakah masalahnya di produk atau di model?' },
  team: { title: 'Team', sub: 'Empat seat aktif dari paket Pro.' },
  billing: { title: 'Billing', sub: 'Paket, kuota Kilat Menit, dan riwayat invoice.' },
}

const MAX_STAGE = Math.max(...STAGE_LATENCY.map((s) => s.value))
const TOAST_MS = 3400

export default function Dashboard() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const segment = pathname.split('/')[2] as TabKey | undefined
  const tab: TabKey = NAV.some((n) => n.key === segment) ? (segment as TabKey) : 'overview'
  const meta = TAB_META[tab]
  usePageMeta(`${meta.title} · Viralab`, meta.sub, window.location.pathname, true)
  const [period, setPeriod] = useState<'7' | '30'>('7')
  const [quotaUsed, setQuotaUsedState] = useState(readQuotaUsed)
  const [jobs, setJobs] = useState(readJobs)
  const { toast, notify } = useToast(TOAST_MS)
  const quotaPct = quotaPercent(quotaUsed)

  function setQuotaUsed(value: number) {
    setQuotaUsedState(writeQuotaUsed(value))
  }

  // Job baru memotong kuota dari modul yang sama; dashboard ikut menyegarkan.
  useEffect(() => subscribeQuota(setQuotaUsedState), [])
  // Daftar job adalah sumber library dan KPI, jadi perubahan job ikut tersegarkan.
  useEffect(() => subscribeJobs(setJobs), [])

  function resetDemoQuota() {
    setQuotaUsedState(resetQuota())
    notify('Kuota demo dikembalikan ke 1.240 menit dan tersimpan di peramban ini.')
  }

  function topUp() {
    const next = Math.min(QUOTA_LIMIT, quotaUsed + 100)
    const added = next - quotaUsed
    setQuotaUsed(next)
    notify(
      added > 0
        ? `Top-up ditambahkan · ${added} menit. Kuota sekarang ${next.toLocaleString('id-ID')} / ${QUOTA_LIMIT.toLocaleString('id-ID')} menit.`
        : 'Kuota sudah penuh — top-up tidak menambah menit.',
    )
  }

  return (
    <div className="app-shell">
      <aside className="rail">
        <Brand />
        <span className="rail-label">Workspace</span>
        {NAV.map((item) => (
          <button
            key={item.key}
            className={`rail-link${tab === item.key ? ' on' : ''}`}
            onClick={() => navigate(item.key === 'overview' ? '/app' : `/app/${item.key}`)}
            aria-current={tab === item.key ? 'page' : undefined}
          >
            <span className="ico">
              <Icon name={item.icon} size={16} />
            </span>
            {item.label}
            {item.tag && <span className="rail-tag">{item.tag}</span>}
          </button>
        ))}

        <span className="rail-label">Akun</span>
        <Link to="/new" className="rail-link">
          <span className="ico">
            <Icon name="arrow" size={16} />
          </span>
          Job baru
        </Link>
        <Link to="/" className="rail-link">
          <span className="ico">
            <Icon name="clock" size={16} />
          </span>
          Kembali ke situs
        </Link>

        <div className="rail-quota">
          <div className="ctrl-row">
            <span>Kuota</span>
            <span>
              {quotaUsed.toLocaleString('id-ID')} / {QUOTA_LIMIT.toLocaleString('id-ID')} mnt
            </span>
          </div>
          <div className="bar">
            <i style={{ width: `${quotaPct}%` }} />
          </div>
          <p className="tiny muted">{quotaPct}% terpakai · reset 1 Des 2026</p>
        </div>
      </aside>

      <main className="app-main" id="main">
        <div className="demo-banner" role="note">
          <span className="mono tiny">mode demo</span>
          <span>
            Tanpa login dan tanpa backend: seluruh angka, invoice, dan anggota tim adalah data contoh yang tersimpan
            di peramban ini.{' '}
            <Link to="/ketentuan" className="tiny">
              Ketentuan
            </Link>
          </span>
        </div>
        <div className="app-head">
          <div>
            <h1>{meta.title}</h1>
            <div className="sub">{meta.sub}</div>
          </div>
          <div className="app-actions">
            <div className="toggle" role="group" aria-label="Rentang data">
              <button
                className={period === '7' ? 'on' : ''}
                aria-pressed={period === '7'}
                onClick={() => setPeriod('7')}
              >
                7 hari
              </button>
              <button
                className={period === '30' ? 'on' : ''}
                aria-pressed={period === '30'}
                onClick={() => setPeriod('30')}
              >
                30 hari
              </button>
            </div>
            <Link to="/new" className="btn btn-primary btn-sm">
              <Icon name="arrow" size={14} /> Job baru
            </Link>
            <span className="avatar" aria-label="Aisyah Rahman">
              AR
            </span>
          </div>
        </div>

        {tab === 'overview' && <Overview period={period} quotaUsed={quotaUsed} jobs={jobs} />}
        {tab === 'library' && <Library jobs={jobs} />}
        {tab === 'analytics' && <Analytics notify={notify} jobs={jobs} />}
        {tab === 'templates' && <Templates notify={notify} />}
        {tab === 'aiops' && <AiOps jobs={jobs} />}
        {tab === 'team' && <Team notify={notify} />}
        {tab === 'billing' && (
          <Billing notify={notify} quotaUsed={quotaUsed} onTopUp={topUp} onResetQuota={resetDemoQuota} />
        )}
      </main>

      {toast && (
        <div key={toast.id} className="toast" role="status">
          <span className="dot" />
          {toast.message}
        </div>
      )}
    </div>
  )
}

function Overview({ period, quotaUsed, jobs }: { period: '7' | '30'; quotaUsed: number; jobs: Job[] }) {
  // KPI, seri harian, dan daftar klip dibaca dari store job yang sama.
  const kpis = buildKpis(jobs, quotaUsed)
  const recentClips = listClips(jobs).slice(0, 5)
  const series = jobsByDay(jobs, period === '7' ? 7 : 30)
  const seriesMax = Math.max(1, ...series)
  const seriesTotal = series.reduce((sum, value) => sum + value, 0)
  const axis =
    period === '7' ? ['6 hari lalu', '3 hari lalu', 'Hari ini'] : ['1 Nov', '15 Nov', 'Hari ini']

  return (
    <>
      <div className="kpi-grid">
        {kpis.map((k) => (
          <div className="card kpi" key={k.label}>
            <div className="k">{k.label}</div>
            <div className="v">{k.value}</div>
            <div className="d">
              <b className={k.delta.startsWith('−') ? 'down' : ''}>{k.delta}</b>
              <span>{k.note}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="dash-grid">
        <div className="stack">
          <div className="card chart">
            <div className="chart-head">
              <span className="chart-title">Job per hari</span>
              <span className="mono tiny muted">
                {period} hari · {seriesTotal} job
              </span>
            </div>
            <div className="bars">
              {series.map((v, i) => (
                <div className="col" key={i} title={`${v} job`}>
                  <i style={{ height: `${(v / seriesMax) * 100}%` }} />
                </div>
              ))}
            </div>
            <div className="axis">
              {axis.map((label) => (
                <span key={label}>{label}</span>
              ))}
            </div>
          </div>

          <div className="card" style={{ overflow: 'hidden' }}>
            <div className="panel-head">
              <span className="panel-title">Klip terbaru</span>
              <Link to="/app/library" className="tiny muted">
                Lihat library →
              </Link>
            </div>
            <table className="table">
              <thead>
                <tr>
                  <th>Klip</th>
                  <th>Proyek</th>
                  <th>V</th>
                  <th>QC</th>
                  <th>Platform</th>
                </tr>
              </thead>
              <tbody>
                {recentClips.map((c) => (
                  <tr key={c.key}>
                    <td>
                      {c.preview !== null ? (
                        <Link to={`/review/${c.jobId}?clip=${c.preview}`}>{c.title}</Link>
                      ) : (
                        <span className="muted" title="Klip arsip ini tidak punya file pratinjau di prototipe">
                          {c.title}
                        </span>
                      )}
                    </td>
                    <td className="muted">{c.project}</td>
                    <td className="td-mono">{c.v.toFixed(2)}</td>
                    <td>
                      <span className={`badge ${c.status === 'pass' ? 'badge-pass' : 'badge-review'}`}>
                        {c.status === 'pass' ? 'lolos' : 'review'}
                      </span>
                    </td>
                    <td className="muted">{c.platform}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="stack">
          <div className="card">
            <div className="chart-head" style={{ padding: '16px 18px 0', marginBottom: 0 }}>
              <span className="chart-title">Kualitas AI</span>
              <span className="mono tiny muted">bulan ini</span>
            </div>
            <div className="quality-list">
              {AI_QUALITY.map((q) => (
                <div className="q-item" key={q.label}>
                  <div className="k">{q.label}</div>
                  <div className="v">{q.value}</div>
                  <div className="d">{q.delta}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="card stage-bars">
            <div className="chart-head" style={{ marginBottom: 0 }}>
              <span className="chart-title">p95 per tahap</span>
              <span className="mono tiny muted">1080p</span>
            </div>
            {STAGE_LATENCY.map((s) => (
              <div className={`stage-bar-row${s.name === 'render' ? ' warn' : ''}`} key={s.name}>
                <span className="mono tiny muted">{s.name}</span>
                <div className="track">
                  <i style={{ width: `${(s.value / MAX_STAGE) * 100}%` }} />
                </div>
                <span className="val">{s.label}</span>
              </div>
            ))}
            <p className="tiny muted">Render 3:05 melewati budget 2:30 (123%) — lane standard turun ke preset p4.</p>
          </div>

          <div className="notice">
            <Icon name="clock" size={15} />
            <span>
              Antrean sekarang: <strong>2 berjalan</strong> · 0 menunggu. Lane priority dijamin GPU ≤ 60 s.
            </span>
          </div>
        </div>
      </div>
    </>
  )
}

function Library({ jobs }: { jobs: Job[] }) {
  const [filter, setFilter] = useState<'all' | 'pass' | 'review'>('all')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<'baru' | 'skor'>('baru')
  const needle = query.trim().toLowerCase()
  const filtered = listClips(jobs).filter((c) => filter === 'all' || c.status === filter).filter(
    (c) => !needle || `${c.title} ${c.project} ${c.platform}`.toLowerCase().includes(needle),
  )
  const items = sort === 'baru' ? filtered : [...filtered].sort((a, b) => b.v - a.v)

  return (
    <>
      <div className="lib-toolbar">
        <div className="seg">
          {[
            ['all', 'Semua'],
            ['pass', 'Lolos QC'],
            ['review', 'Perlu review'],
          ].map(([key, label]) => (
            <button
              key={key}
              className={filter === key ? 'on' : ''}
              aria-pressed={filter === key}
              onClick={() => setFilter(key as 'all' | 'pass' | 'review')}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="sr-only" htmlFor="lib-search">
          Cari klip
        </label>
        <input
          id="lib-search"
          className="input lib-search"
          type="search"
          placeholder="Cari judul, proyek, atau platform"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <label className="sr-only" htmlFor="lib-sort">
          Urutkan klip
        </label>
        <select
          id="lib-sort"
          className="select"
          value={sort}
          onChange={(e) => setSort(e.target.value === 'skor' ? 'skor' : 'baru')}
        >
          <option value="baru">Terbaru</option>
          <option value="skor">Skor V tertinggi</option>
        </select>
        <span className="tiny muted" style={{ alignSelf: 'center' }}>
          {items.length} klip · retensi 90 hari
        </span>
      </div>

      {items.length === 0 ? (
        <div className="card empty">Tidak ada klip dengan status ini.</div>
      ) : (
        <div className="library-grid">
          {items.map((c) => {
            const preview = c.preview === null ? null : CLIPS[c.preview]
            const card = (
              <>
                <div className={`lib-thumb${preview ? '' : ' blank'}`}>
                  {preview ? (
                    <img src={preview.poster} alt={`Thumbnail ${c.title}`} />
                  ) : (
                    <span className="lib-blank-note">arsip · tanpa pratinjau</span>
                  )}
                  <span className="clip-score">V {c.v.toFixed(2)}</span>
                </div>
                <div className="lib-body">
                  <span className="t">{c.title}</span>
                  <span className="m">
                    <span>{c.key}</span>
                    <span>{c.when}</span>
                  </span>
                </div>
              </>
            )
            return preview === null ? (
              <div key={c.key} className="lib-card is-archive">
                {card}
              </div>
            ) : (
              <Link key={c.key} to={`/review/${c.jobId}?clip=${c.preview}`} className="lib-card">
                {card}
              </Link>
            )
          })}
        </div>
      )}
    </>
  )
}

function Analytics({ notify, jobs }: { notify: (message: string) => void; jobs: Job[] }) {
  const clips = listClips(jobs)
  const acceptRate =
    clips.length === 0 ? 0 : Math.round((clips.filter((c) => c.status === 'pass').length / clips.length) * 100)

  return (
    <div className="dash-grid">
      <div className="stack">
        <div className="card chart">
          <div className="chart-head">
            <span className="chart-title">Produksi</span>
            <span className="mono tiny muted">7 hari</span>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>Tahap</th>
                <th>p50</th>
                <th>p95</th>
                <th>Budget</th>
              </tr>
            </thead>
            <tbody>
              {STAGE_LATENCY.map((s) => (
                <tr key={s.name}>
                  <td>{s.name}</td>
                  <td className="td-mono">{s.p50}</td>
                  <td className="td-mono">{s.p95}</td>
                  <td className="muted">2:30</td>
                </tr>
              ))}
              <tr>
                <td>Total job</td>
                <td className="td-mono">{jobs.length}</td>
                <td className="td-mono">9:41</td>
                <td className="muted">≤ 12:00</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="card chart">
          <div className="chart-head">
            <span className="chart-title">Kualitas per template</span>
            <span className="mono tiny muted">accept rate</span>
          </div>
          <div style={{ display: 'grid', gap: 12 }}>
            {[
              ['Kilat Cut v3', 68],
              ['Ruang Tenang v2', 57],
              ['Sorot Data v1', 49],
            ].map(([name, pct]) => (
              <div key={name as string}>
                <div className="field-inline" style={{ marginBottom: 5 }}>
                  <span>{name}</span>
                  <span className="mono tiny">{pct}%</span>
                </div>
                <div className="bar">
                  <i style={{ width: `${pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="stack">
        <div className="card">
          <div className="chart-head" style={{ padding: '16px 18px 0', marginBottom: 0 }}>
            <span className="chart-title">Dampak</span>
            <span className="badge">butuh OAuth</span>
          </div>
          <div className="inspector-body">
            <p className="tiny muted" style={{ margin: 0 }}>
              Retensi 3 detik dan completion rate hanya bisa diukur setelah akun TikTok/Reels/Shorts terhubung.
              Prototipe ini belum meminta izin platform, jadi metrik eksternal sengaja dikosongkan — bukan diisi
              angka karangan.
            </p>
            <button
              className="btn btn-block"
              onClick={() =>
                notify('OAuth TikTok, Reels, dan Shorts belum aktif di prototipe — metrik eksternal tetap kosong.')
              }
            >
              Hubungkan akun (fase 2)
            </button>
            <hr className="divider" />
            <div className="field-inline">
              <span>Proxy internal</span>
              <span className="mono tiny">unduh · share · watch</span>
            </div>
            <div className="field-inline">
              <span>Klip dipakai</span>
              <span className="mono tiny">{acceptRate}%</span>
            </div>
            <div className="field-inline">
              <span>Koreksi hook</span>
              <span className="mono tiny">19%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function Templates({ notify }: { notify: (message: string) => void }) {
  const [editingId, setEditingId] = useState(TEMPLATES[0].id)
  const editing = TEMPLATES.find((t) => t.id === editingId) ?? TEMPLATES[0]

  function openEditor(id: string) {
    const template = TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0]
    setEditingId(id)
    notify(
      `Editor ${template.name} dibuka · parameter di bawah adalah contoh. Menyimpan perubahan membuat versi baru (simulasi).`,
    )
  }

  return (
    <>
      <div className="plans-row" style={{ marginBottom: 14 }}>
        {TEMPLATES.map((t) => (
          <div
            className="card"
            key={t.id}
            style={{ padding: 16, borderColor: t.id === editingId ? 'var(--teal)' : undefined }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <strong style={{ fontSize: 14 }}>{t.name}</strong>
              {t.id === editingId ? (
                <span className="chip mono" style={{ fontSize: 10 }}>
                  dibuka
                </span>
              ) : (
                t.active && (
                  <span className="chip chip-volt mono" style={{ fontSize: 10 }}>
                    aktif
                  </span>
                )
              )}
            </div>
            <p className="tiny muted" style={{ marginTop: 6, minHeight: 42 }}>
              {t.note}
            </p>
            <button
              className="btn btn-sm btn-block"
              style={{ marginTop: 8 }}
              aria-pressed={t.id === editingId}
              onClick={() => openEditor(t.id)}
            >
              <Icon name="sliders" size={13} /> {t.id === editingId ? 'Sedang dibuka' : 'Buka editor'}
            </button>
          </div>
        ))}
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        <div className="panel-head">
          <span className="panel-title">{editing.name} — parameter</span>
          <span className="mono tiny muted">kanvas 1080×1920 · 30 fps</span>
        </div>
        <table className="table">
          <tbody>
            {[
              ['Hook', 'GeneralSans Bold 84 px · bg ink 92% · pop 160 ms'],
              ['Caption', 'bold-pop 62 px · maks 28 karakter/baris · karaoke'],
              ['Potong', 'cut 1,8–2,4 s · jump cut hening > 700 ms'],
              ['Motion', 'punch-in 1,06 · maks 1 per 4 detik'],
              ['Audio', '−14 LUFS · true peak −1 dBTP · bed −22 dB'],
              ['Safe area', 'TikTok: bawah 420 px · atas 180 px'],
            ].map(([k, v]) => (
              <tr key={k}>
                <td style={{ width: 120, fontWeight: 600 }}>{k}</td>
                <td className="muted">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="notice" style={{ marginTop: 14 }}>
        <Icon name="layers" size={15} />
        <span>
          Template <strong>immutable</strong>: setiap perubahan menghasilkan versi baru, sehingga klip lama tidak
          berubah dan A/B test bisa dipertanggungjawabkan.
        </span>
      </div>
    </>
  )
}

function AiOps({ jobs }: { jobs: Job[] }) {
  const reviewClips = listClips(jobs).filter((c) => c.status === 'review')

  return (
    <div className="dash-grid">
      <div className="stack">
        <div className="card chart">
          <div className="chart-head">
            <span className="chart-title">Distribusi confidence</span>
            <span className="mono tiny muted">118 klip</span>
          </div>
          <div style={{ display: 'grid', gap: 12 }}>
            {[
              ['Tinggi', 61, '≥ 0,75'],
              ['Sedang', 27, '0,55–0,74'],
              ['Rendah', 12, '< 0,55'],
            ].map(([label, pct, range]) => (
              <div key={label as string}>
                <div className="field-inline" style={{ marginBottom: 5 }}>
                  <span>{label}</span>
                  <span className="mono tiny">
                    {pct}% · {range}
                  </span>
                </div>
                <div className="bar">
                  <i style={{ width: `${pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card" style={{ overflow: 'hidden' }}>
          <div className="panel-head">
            <span className="panel-title">Perlu review manusia</span>
            <span className="badge badge-review">{reviewClips.length} klip</span>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>Klip</th>
                <th>QC</th>
                <th>Alasan</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {reviewClips.map((c) => (
                <tr key={c.key}>
                  <td>{c.title}</td>
                  <td>
                    <span className="badge badge-review">review</span>
                  </td>
                  <td className="muted">Hook di bawah ambang</td>
                  <td>
                    {c.preview !== null ? (
                      <Link to={`/review/${c.jobId}?clip=${c.preview}`} className="tiny">
                        Tinjau →
                      </Link>
                    ) : (
                      <span className="tiny muted" title="Tidak ada file pratinjau untuk klip arsip ini">
                        arsip
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="stack">
        <div className="card">
          <div className="chart-head" style={{ padding: '16px 18px 0', marginBottom: 0 }}>
            <span className="chart-title">Kesehatan model</span>
            <span className="mono tiny muted">shadow → prod</span>
          </div>
          <div className="quality-list">
            {AI_QUALITY.map((q) => (
              <div className="q-item" key={q.label}>
                <div className="k">{q.label}</div>
                <div className="v">{q.value}</div>
                <div className="d">{q.delta}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="panel-head">
            <span className="panel-title">Top alasan penolakan</span>
          </div>
          <div className="inspector-body" style={{ paddingTop: 0 }}>
            {[
              ['Terlalu panjang', '31%'],
              ['Hook lemah', '27%'],
              ['Topik tidak cocok', '22%'],
              ['Caption perlu diedit', '20%'],
            ].map(([label, pct]) => (
              <div className="field-inline" key={label}>
                <span>{label}</span>
                <span className="mono tiny">{pct}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="notice">
          <Icon name="spark" size={15} />
          <span>
            Model baru hanya naik produksi bila NDCG@3 tidak turun di tiga niche terbesar. Rollback per niche lewat
            feature flag.
          </span>
        </div>
      </div>
    </div>
  )
}

function Team({ notify }: { notify: (message: string) => void }) {
  return (
    <>
      <div className="card" style={{ overflow: 'hidden' }}>
        <div className="panel-head">
          <span className="panel-title">Anggota workspace</span>
          <button
            className="btn btn-sm"
            onClick={() =>
              notify('Form undangan anggota belum aktif di prototipe — 3 seat Pro adalah data contoh, bukan kuota nyata.')
            }
          >
            <Icon name="users" size={13} /> Undang anggota
          </button>
        </div>
        <table className="table">
          <thead>
            <tr>
              <th>Nama</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Klip</th>
            </tr>
          </thead>
          <tbody>
            {TEAM.map((m) => (
              <tr key={m.email}>
                <td style={{ fontWeight: 600 }}>{m.name}</td>
                <td className="muted">{m.email}</td>
                <td>{m.role}</td>
                <td>
                  <span className={`badge ${m.status === 'Aktif' ? 'badge-pass' : ''}`}>{m.status}</span>
                </td>
                <td className="td-mono">{m.clips}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="notice" style={{ marginTop: 14 }}>
        <Icon name="users" size={15} />
        <span>
          Paket Pro mencakup <strong>3 seat</strong>. Viewer bisa melihat dan mengunduh klip, tetapi tidak bisa
          membuat job atau mengubah template.
        </span>
      </div>
    </>
  )
}

function Billing({
  notify,
  quotaUsed,
  onTopUp,
  onResetQuota,
}: {
  notify: (message: string) => void
  quotaUsed: number
  onTopUp: () => void
  onResetQuota: () => void
}) {
  const quotaPct = quotaPercent(quotaUsed)

  function downloadInvoice(id: string) {
    const invoice = INVOICES.find((item) => item.id === id)
    if (!invoice) return
    const text = [
      'Viralab — invoice contoh (bukan tagihan resmi)',
      `Nomor    : ${invoice.id}`,
      `Tanggal  : ${invoice.date}`,
      `Jumlah   : ${invoice.amount}`,
      `Status   : ${invoice.status}`,
      '',
      'Dokumen ini dibuat oleh prototipe dan tidak menagih pembayaran apa pun.',
    ].join('\n')
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `${invoice.id}.txt`
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    notify(`Invoice ${invoice.id} diunduh (file contoh .txt).`)
  }

  return (
    <div className="dash-grid">
      <div className="stack">
        <div className="card" style={{ overflow: 'hidden' }}>
          <div className="panel-head">
            <span className="panel-title">Riwayat invoice</span>
            <span className="mono tiny muted">Midtrans · QRIS/VA</span>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Tanggal</th>
                <th>Jumlah</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {INVOICES.map((inv) => (
                <tr key={inv.id}>
                  <td className="td-mono">{inv.id}</td>
                  <td className="muted">{inv.date}</td>
                  <td className="td-mono">{inv.amount}</td>
                  <td>
                    <span className="badge badge-pass">{inv.status}</span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => downloadInvoice(inv.id)}>
                      <Icon name="download" size={13} /> Unduh
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card chart">
          <div className="chart-head">
            <span className="chart-title">Pemakaian Kilat Menit</span>
            <span className="mono tiny muted">
              {quotaUsed.toLocaleString('id-ID')} / {QUOTA_LIMIT.toLocaleString('id-ID')}
            </span>
          </div>
          <div className="bar" style={{ height: 8 }}>
            <i style={{ width: `${quotaPct}%` }} />
          </div>
          <div className="axis" style={{ marginTop: 12 }}>
            <span>{quotaPct}% terpakai</span>
            <span>sisa {(QUOTA_LIMIT - quotaUsed).toLocaleString('id-ID')} menit</span>
          </div>
          <p className="tiny muted" style={{ marginTop: 10 }}>
            Kuota dihitung dari durasi sumber × pengali resolusi (1080p ×1, 2K ×1,75). Rollover 50% maksimal satu
            bulan.
          </p>
        </div>
      </div>

      <div className="stack">
        <div className="card" style={{ padding: 18 }}>
          <span className="eyebrow">Paket aktif</span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 8 }}>
            <strong style={{ fontSize: 22, letterSpacing: '-0.03em' }}>Pro</strong>
            <span className="mono tiny muted">Rp249.000 / bulan</span>
          </div>
          <p className="tiny muted" style={{ marginTop: 4 }}>
            Perpanjangan 1 Des 2026 · 3 seat · lane priority ≤ 13 mnt P95
          </p>
          <div style={{ display: 'grid', gap: 8, marginTop: 14 }}>
            <button
              className="btn btn-primary btn-block"
              onClick={() => notify('Pengelolaan paket lewat Midtrans belum aktif — hubungi tim lewat email di prototipe.')}
            >
              Kelola paket
            </button>
            <button className="btn btn-block" onClick={onTopUp}>
              Top-up 100 menit · Rp45.000
            </button>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => notify('Metode pembayaran tersimpan belum ada di prototipe — Midtrans dipakai di fase 2.')}
            >
              Atur metode pembayaran
            </button>
            <button className="btn btn-ghost btn-sm" onClick={onResetQuota}>
              <Icon name="refresh" size={13} /> Reset kuota demo (1.240)
            </button>
          </div>
        </div>

        <div className="card" style={{ padding: 18 }}>
          <span className="eyebrow">Bandingkan</span>
          <div style={{ display: 'grid', gap: 10, marginTop: 12 }}>
            {PRICING.slice(1).map((p) => (
              <div className="field-inline" key={p.name}>
                <span>
                  {p.name} <span className="mono tiny muted">· {p.cadence}</span>
                </span>
                <span className="mono tiny">{p.price}</span>
              </div>
            ))}
          </div>
          <Link to="/#harga" className="tiny" style={{ display: 'inline-block', marginTop: 12 }}>
            Lihat perbandingan lengkap →
          </Link>
        </div>
      </div>
    </div>
  )
}
