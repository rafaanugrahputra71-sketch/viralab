import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { error: Error | null }

/** Menahan error render agar satu komponen rusak tidak mengosongkan seluruh aplikasi. */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Viralab render error', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <main className="wrap error-page" role="alert">
        <span className="eyebrow">Terjadi kesalahan</span>
        <h1 className="h2" style={{ marginTop: 10 }}>
          Halaman ini berhenti di tengah jalan.
        </h1>
        <p className="muted" style={{ marginTop: 8 }}>
          Data klip Anda tetap tersimpan di peramban ini. Muat ulang halaman; kalau masalahnya berulang, kembali ke
          beranda lalu mulai job baru.
        </p>
        <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={() => window.location.reload()}>
            Muat ulang
          </button>
          <a className="btn" href="/">
            Kembali ke beranda
          </a>
        </div>
      </main>
    )
  }
}
