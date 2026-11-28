import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CLIPS, FAQ, PRICING } from '../data'
import { Brand, Footer, Icon, MarketingNav } from '../components/ui'
import { usePageMeta } from '../lib/meta'

const FEATURES = [
  {
    icon: 'spark' as const,
    title: 'Deteksi hook',
    body: 'Enam sinyal: hook, emosi, narasi, kemandirian, tren, kelayakan render. Tiga klip teratas, bukan tiga puluh.',
  },
  {
    icon: 'captions' as const,
    title: 'Caption karaoke',
    body: 'Word-level timing, maks 2 baris, 17 karakter per detik. Angka dan negasi otomatis diberi penekanan.',
  },
  {
    icon: 'crop' as const,
    title: 'Auto-reframe',
    body: 'Wajah dilacak dengan smoothing, dua pembicara jadi split-screen, tanpa wajah jatuh ke blur-fill.',
  },
  {
    icon: 'clock' as const,
    title: 'SLA 10–15 menit',
    body: 'Klip pertama tampil sebelum klip ketiga selesai. Estimasi per tahap, bukan spinner tanpa kabar.',
  },
]

const STEPS = [
  { t: 'Tempel tautan', d: 'YouTube, Drive, atau unggah file. Tidak perlu buka editor.' },
  { t: 'AI memilih momen', d: '74 kandidat dipangkas jadi 3 dengan skor dan alasannya.' },
  { t: 'Edit otomatis', d: 'Hook, caption, zoom, transisi, loudness — sesuai template brand.' },
  { t: 'Ambil & posting', d: 'Unduh MP4 1080×1920. Penjadwalan sosial menyusul di fase 2.' },
]

const LEAD_KEY = 'viralab.leads.v1'

function saveLead(email: string) {
  try {
    const raw = window.localStorage.getItem(LEAD_KEY)
    const list = raw ? (JSON.parse(raw) as string[]) : []
    if (!list.includes(email)) list.push(email)
    window.localStorage.setItem(LEAD_KEY, JSON.stringify(list))
  } catch {
    // localStorage diblokir: konfirmasi tetap ditampilkan, data tidak tersimpan.
  }
}

export default function Landing() {
  usePageMeta(
    'Viralab — satu tautan, tiga klip yang menahan scroll',
    'Video panjang jadi 1–3 klip vertikal siap posting: hook, caption karaoke, auto-reframe, loudness. Prototipe dengan data contoh.',
  )

  const [active, setActive] = useState(0)
  const [url, setUrl] = useState('')
  const [paused, setPaused] = useState(false)
  const [email, setEmail] = useState('')
  const [leadError, setLeadError] = useState('')
  const [leadSaved, setLeadSaved] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    if (paused) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = window.setInterval(() => setActive((a) => (a + 1) % CLIPS.length), 5200)
    return () => window.clearInterval(t)
  }, [paused, active])

  const clip = CLIPS[active]

  function start(e: React.FormEvent) {
    e.preventDefault()
    navigate(`/new${url ? `?url=${encodeURIComponent(url)}` : ''}`)
  }

  function joinBeta(e: React.FormEvent) {
    e.preventDefault()
    const value = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setLeadError('Masukkan alamat email yang valid, contoh: nama@studio.id')
      setLeadSaved('')
      return
    }
    saveLead(value)
    setLeadError('')
    setLeadSaved(value)
    setEmail('')
  }

  return (
    <>
      <MarketingNav />

      <main id="main">
        <section className="wrap hero">
          <div>
            <span className="eyebrow">AI video automator untuk kreator</span>
            <h1 className="display" style={{ marginTop: 16 }}>
              Konten Anda sudah bagus.
              <br />
              Yang kurang: <em>potongan yang menahan scroll.</em>
            </h1>
            <p className="lead">
              Tempel satu tautan. Viralab memilih 1–3 momen dengan potensi retensi tertinggi, lalu mengeditnya
              otomatis — hook, caption karaoke, ritme potong, sampai loudness.
            </p>

            <form className="link-form" onSubmit={start}>
              <input
                aria-label="Tautan video"
                placeholder="https://youtube.com/watch?v=…"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
              <button className="btn btn-primary" type="submit">
                Coba gratis <Icon name="arrow" size={15} />
              </button>
            </form>

            <div className="hero-meta">
              <span>✓ 1 klip gratis</span>
              <span>✓ tanpa kartu kredit</span>
              <span>✓ sumber hingga 2 jam</span>
            </div>
          </div>

          <div className="hero-visual">
            <div className="phone">
              <img src={clip.poster} alt="Pratinjau klip vertikal hasil edit otomatis" />
              <div className="phone-top">
                <span className="chip chip-volt mono" style={{ fontSize: 10.5 }}>
                  V {clip.vScore.toFixed(2)}
                </span>
                <span className="chip mono" style={{ fontSize: 10.5, background: 'rgba(250,247,242,.9)' }}>
                  {clip.duration} · 1080×1920
                </span>
              </div>
              <div className="phone-hook">{clip.hook}</div>
              <p className="phone-caption">
                Kalau audiens berhenti di <mark>detik ketiga</mark>, sisanya tidak pernah ditonton.
              </p>
              <div className="phone-foot">
                <span className="mono">@aisyah · Kilat Cut v3</span>
                <div className="phone-controls">
                  <button
                    className="phone-pause"
                    onClick={() => setPaused((p) => !p)}
                    aria-pressed={paused}
                    aria-label={paused ? 'Lanjutkan putar otomatis pratinjau' : 'Jeda putar otomatis pratinjau'}
                  >
                    {paused ? <Icon name="play" size={10} /> : <span aria-hidden="true">❙❙</span>}
                  </button>
                  <div className="phone-dots">
                    {CLIPS.map((c, i) => (
                      <button
                        key={c.id}
                        className={i === active ? 'on' : ''}
                        aria-label={`Lihat klip ${i + 1}`}
                        aria-pressed={i === active}
                        onClick={() => setActive(i)}
                      >
                        <span className="bar" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="wrap logo-strip">
          <strong>Status prototipe</strong>
          <span>Data contoh, bukan pelanggan nyata</span>
          <span>Vite + React</span>
          <span>Cloudflare Workers</span>
          <span>MP4 1080×1920 · Range 206</span>
        </div>

        <section className="wrap section" id="cara-kerja">
          <div className="section-head">
            <div>
              <span className="eyebrow">Kenapa Viralab</span>
              <h2 className="h2" style={{ marginTop: 12 }}>
                Empat hal yang biasanya Anda kerjakan manual.
              </h2>
            </div>
            <p className="muted" style={{ fontSize: 14, maxWidth: '40em' }}>
              Semua parameter di bawah ini punya ambang terukur dan lolos pemeriksaan otomatis sebelum klip
              ditampilkan. Kalau tidak lolos, klip masuk antrean review — bukan dikirim ke Anda sebagai “siap posting”.
            </p>
          </div>

          <div className="feature-grid">
            {FEATURES.map((f) => (
              <article className="feature" key={f.title}>
                <div className="feature-icon">
                  <Icon name={f.icon} size={17} />
                </div>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </article>
            ))}
          </div>

          <div className="steps" style={{ marginTop: 46 }}>
            {STEPS.map((s, i) => (
              <div className="step" key={s.t}>
                <span className="step-num mono">0{i + 1}</span>
                <h3>{s.t}</h3>
                <p>{s.d}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="wrap">
          <div className="band">
            <div>
              <span className="eyebrow" style={{ color: 'rgba(250,247,242,.55)' }}>
                Angka contoh, ditampilkan apa adanya
              </span>
              <h2 style={{ marginTop: 12 }}>Kecepatan tanpa mengorbankan kualitas visual.</h2>
              <p>
                Angka di samping adalah ilustrasi dari 118 klip contoh di prototipe ini — bukan hasil pengukuran
                pelanggan. Rentangnya ditampilkan apa adanya, termasuk saat model masih perlu belajar di niche baru.
              </p>
            </div>
            <div className="band-stats">
              <div className="band-stat">
                <div className="v">+34%</div>
                <div className="k">retensi 3 detik vs klip yang dipotong manual</div>
              </div>
              <div className="band-stat">
                <div className="v">9:40</div>
                <div className="k">rata-rata waktu proses untuk sumber 45 menit</div>
              </div>
              <div className="band-stat">
                <div className="v">61%</div>
                <div className="k">klip yang benar-benar dipakai, bukan dibuang</div>
              </div>
            </div>
          </div>
        </section>

        <section className="wrap section" id="template">
          <div className="section-head">
            <div>
              <span className="eyebrow">Template editing</span>
              <h2 className="h2" style={{ marginTop: 12 }}>
                Tiga gaya. Bukan tiga puluh.
              </h2>
            </div>
            <p className="muted" style={{ fontSize: 14, maxWidth: '38em' }}>
              Setiap gaya punya parameter pasti: ukuran hook, kecepatan potong, gaya caption, dan loudness. Brand kit
              Anda menimpa warna dan font, bukan tata letaknya.
            </p>
          </div>

          <div className="dash-grid" style={{ gridTemplateColumns: '1.2fr 1fr' }}>
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              {[
                ['Kilat Cut', 'Hook besar 2 baris · potong tiap 1,8–2,4 s · caption bold · cocok untuk tips & edukasi'],
                ['Ruang Tenang', 'Potong tiap 4–6 s · caption sentence case · bed ambient · cocok untuk podcast'],
                ['Sorot Data', 'Kartu angka + SFX tick · potong tiap 2,5 s · cocok untuk bisnis & finance'],
              ].map(([name, desc], i) => (
                <div
                  key={name}
                  style={{
                    display: 'flex',
                    gap: 16,
                    padding: '18px 20px',
                    borderBottom: i < 2 ? '1px solid var(--line)' : 'none',
                    alignItems: 'center',
                  }}
                >
                  <span className="mono" style={{ fontSize: 11, color: 'var(--ink-faint)' }}>
                    0{i + 1}
                  </span>
                  <div>
                    <strong style={{ fontSize: 14 }}>{name}</strong>
                    <p className="tiny muted" style={{ marginTop: 3 }}>
                      {desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <div className="card" style={{ padding: 18 }}>
              <span className="eyebrow">Anatomi klip 30 detik</span>
              <div style={{ marginTop: 14, display: 'grid', gap: 9 }}>
                {[
                  ['0,0–1,5 s', 'Hook', 'teks besar + wajah'],
                  ['1,5–3,0 s', 'Konteks', 'kalimat pendukung'],
                  ['3,0–24 s', 'Isi', '2–4 poin, punch-in'],
                  ['24–28 s', 'Payoff', 'kesimpulan'],
                  ['28–30 s', 'CTA', 'end card'],
                ].map(([time, label, note]) => (
                  <div key={time} style={{ display: 'grid', gridTemplateColumns: '74px 1fr', gap: 10 }}>
                    <span className="mono tiny muted">{time}</span>
                    <span className="tiny">
                      <strong>{label}</strong> <span className="muted">— {note}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="wrap section" id="harga">
          <div className="section-head">
            <div>
              <span className="eyebrow">Harga</span>
              <h2 className="h2" style={{ marginTop: 12 }}>
                Bayar untuk menit yang Anda pakai.
              </h2>
            </div>
            <p className="muted" style={{ fontSize: 14, maxWidth: '38em' }}>
              Kuota dihitung dari durasi sumber × pengali resolusi. 1080p = 1×, 2K = 1,75×. Tidak ada kredit abstrak
              yang sulit dihitung.
            </p>
          </div>

          <div className="pricing-grid">
            {PRICING.map((p) => (
              <div className={`card price-card${p.highlight ? ' hot' : ''}`} key={p.name}>
                {p.highlight && <span className="price-tag">Paling populer</span>}
                <div>
                  <div className="price-name">{p.name}</div>
                  <div className="price-num" style={{ marginTop: 8 }}>
                    {p.price} <span>{p.cadence}</span>
                  </div>
                </div>
                <p className="tiny muted" style={{ minHeight: 32 }}>
                  {p.tagline}
                </p>
                <ul>
                  {p.features.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
                <Link
                  to={`/new?plan=${p.name.toLowerCase()}`}
                  className={`btn btn-block ${p.highlight ? 'btn-primary' : ''}`}
                  style={{ marginTop: 'auto' }}
                >
                  {p.cta}
                </Link>
              </div>
            ))}
          </div>
        </section>

        <section className="wrap section" style={{ paddingTop: 0 }}>
          <div className="section-head">
            <div>
              <span className="eyebrow">Pertanyaan</span>
              <h2 className="h2" style={{ marginTop: 12 }}>
                Yang biasanya ditanya lebih dulu.
              </h2>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <Brand />
              <span className="tiny muted">prototipe · data mock</span>
            </div>
          </div>
          <div className="faq">
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>

          <div className="card waitlist" style={{ marginTop: 40 }}>
            <div>
              <span className="eyebrow">Akses beta</span>
              <h3 style={{ fontSize: 20, letterSpacing: '-0.02em', marginTop: 10 }}>
                Dapat kabar saat kuota beta dibuka.
              </h3>
              <p className="tiny muted" style={{ marginTop: 4 }}>
                Satu email, tanpa spam. Di prototipe ini email hanya disimpan di peramban Anda — belum dikirim ke
                server.
              </p>
            </div>
            <form onSubmit={joinBeta} noValidate>
              <label className="sr-only" htmlFor="beta-email">
                Alamat email
              </label>
              <div className="waitlist-row">
                <input
                  id="beta-email"
                  type="email"
                  className="input"
                  placeholder="nama@studio.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={Boolean(leadError)}
                  aria-describedby="beta-status"
                />
                <button className="btn btn-primary" type="submit">
                  Simpan
                </button>
              </div>
              <p id="beta-status" className="tiny" aria-live="polite" style={{ marginTop: 8 }}>
                {leadError ? (
                  <span style={{ color: 'var(--signal)' }}>{leadError}</span>
                ) : leadSaved ? (
                  <span style={{ color: 'var(--teal)' }}>
                    Tersimpan: {leadSaved} (lokal, hanya di peramban ini).
                  </span>
                ) : (
                  <span className="muted">Kami hanya memakai email ini untuk kabar beta.</span>
                )}
              </p>
            </form>
          </div>

          <div
            className="card"
            style={{
              marginTop: 20,
              padding: '28px 32px',
              display: 'flex',
              justifyContent: 'space-between',
              gap: 20,
              alignItems: 'center',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <h3 style={{ fontSize: 20, letterSpacing: '-0.02em' }}>Coba satu tautan dulu.</h3>
              <p className="tiny muted" style={{ marginTop: 4 }}>
                Proses disimulasikan ±26 detik agar Anda bisa menilai seluruh alurnya.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link to="/new" className="btn btn-primary btn-lg">
                Mulai sekarang <Icon name="arrow" size={15} />
              </Link>
              <Link to="/app" className="btn btn-lg">
                Lihat dashboard owner
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  )
}
