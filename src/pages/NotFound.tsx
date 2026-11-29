import { Link } from 'react-router-dom'
import { Footer, Icon, MarketingNav } from '../components/ui'
import { usePageMeta } from '../lib/meta'

export default function NotFound() {
  usePageMeta(
    'Halaman tidak ditemukan · Viralab',
    'Alamat ini tidak ada di Viralab. Kembali ke beranda atau dashboard.',
    window.location.pathname,
    true,
  )
  return (
    <>
      <MarketingNav cta="Buat klip" />
      <main className="wrap notfound">
        <span className="mono tiny muted">404</span>
        <h1 className="h2" style={{ marginTop: 10 }}>
          Alamat ini tidak ada.
        </h1>
        <p className="muted" style={{ marginTop: 8, maxWidth: '38em' }}>
          Mungkin tautannya salah ketik, atau halaman sudah dipindahkan. Job yang sedang berjalan tetap bisa dibuka
          dari dashboard.
        </p>
        <div style={{ display: 'flex', gap: 10, marginTop: 20, flexWrap: 'wrap' }}>
          <Link to="/" className="btn btn-primary">
            Beranda <Icon name="arrow" size={15} />
          </Link>
          <Link to="/new" className="btn">
            Buat klip baru
          </Link>
          <Link to="/app" className="btn">
            Dashboard
          </Link>
        </div>
      </main>
      <Footer />
    </>
  )
}
