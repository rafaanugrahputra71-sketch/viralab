import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'

export function Bolt({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M13.5 2 4 14h6l-1.5 8L19 10h-6l.5-8Z" fill="currentColor" />
    </svg>
  )
}

export function Brand({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="brand" aria-label="Viralab, ke beranda">
      <span className="brand-mark">
        <Bolt size={15} />
      </span>
      Viralab
    </Link>
  )
}

export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  )
}

export type IconName =
  | 'grid'
  | 'film'
  | 'chart'
  | 'layers'
  | 'spark'
  | 'users'
  | 'card'
  | 'clock'
  | 'captions'
  | 'crop'
  | 'arrow'
  | 'check'
  | 'play'
  | 'download'
  | 'refresh'
  | 'calendar'
  | 'sliders'

const PATHS: Record<IconName, ReactNode> = {
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  film: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 9h18M3 15h18M8 4v16M16 4v16" />
    </>
  ),
  chart: (
    <>
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3 9 5-9 5-9-5 9-5Z" />
      <path d="m3 13 9 5 9-5" />
    </>
  ),
  spark: (
    <>
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20a6 6 0 0 1 12 0M16.5 5.5a3 3 0 0 1 0 5.6M18 20a5.5 5.5 0 0 0-2-4.2" />
    </>
  ),
  card: (
    <>
      <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
      <path d="M2.5 10h19M6 15h4" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  captions: (
    <>
      <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
      <path d="M6.5 11.5h5M6.5 15h3M14 11.5h3.5M14 15h4" />
    </>
  ),
  crop: (
    <>
      <path d="M6 2v14a2 2 0 0 0 2 2h14" />
      <path d="M2 6h14a2 2 0 0 1 2 2v14" />
    </>
  ),
  arrow: <path d="M4 12h15M13 6l6 6-6 6" />,
  check: <path d="m4 12.5 5 5L20 6.5" />,
  play: <path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor" stroke="none" />,
  download: (
    <>
      <path d="M12 3v12M7 11l5 5 5-5" />
      <path d="M4 21h16" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 12a8 8 0 1 1-2.4-5.7" />
      <path d="M20 3v5h-5" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  sliders: (
    <>
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
    </>
  ),
}

export function SkipLink() {
  return (
    <a className="skip-link" href="#main">
      Lewati ke konten
    </a>
  )
}

export function MarketingNav({ cta = 'Coba gratis' }: { cta?: string }) {
  const { pathname } = useLocation()
  return (
    <>
    <SkipLink />
    <header className="nav">
      <div className="wrap nav-inner">
        <Brand />
        <nav className="nav-links" aria-label="Navigasi utama">
          <Link to="/#cara-kerja" style={pathname === '/' ? undefined : { opacity: 0.8 }}>
            Cara kerja
          </Link>
          <Link to="/#template">Template</Link>
          <Link to="/#harga">Harga</Link>
          <Link to="/app">Dashboard</Link>
        </nav>
        <div className="nav-right">
          <Link to="/app" className="btn btn-ghost btn-sm">
            Masuk
          </Link>
          <Link to="/new" className="btn btn-primary btn-sm">
            {cta}
          </Link>
        </div>
      </div>
    </header>
    </>
  )
}

export function Footer() {
  return (
    <footer className="wrap footer">
      <span>© 2026 Viralab — prototipe produk. Semua angka adalah data contoh.</span>
      <span style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
        <Link to="/#harga">Harga</Link>
        <Link to="/app">Dashboard owner</Link>
        <Link to="/privasi">Privasi</Link>
        <Link to="/ketentuan">Ketentuan</Link>
        <a href="mailto:halo@viralab.id">Kontak</a>
      </span>
    </footer>
  )
}

export function Waveform({ progress = 0.62 }: { progress?: number }) {
  const bars = Array.from({ length: 46 }, (_, i) => 14 + Math.abs(Math.sin(i * 1.7) * 22) + (i % 7) * 2)
  return (
    <div className="wave" aria-hidden="true">
      {bars.map((h, i) => (
        <i key={i} className={i / bars.length < progress ? 'on' : ''} style={{ height: `${h}px` }} />
      ))}
    </div>
  )
}
