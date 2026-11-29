import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import ErrorBoundary from './components/ErrorBoundary'

const Landing = lazy(() => import('./pages/Landing'))
const NewJob = lazy(() => import('./pages/NewJob'))
const RealClip = lazy(() => import('./pages/RealClip'))
const JobProgress = lazy(() => import('./pages/JobProgress'))
const Review = lazy(() => import('./pages/Review'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Legal = lazy(() => import('./pages/Legal'))
const NotFound = lazy(() => import('./pages/NotFound'))

/** Scroll ke anchor (mis. #harga) atau ke atas saat rute berganti. */
function ScrollManager() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0)
      return
    }
    const id = decodeURIComponent(hash.slice(1))
    const jump = () => document.getElementById(id)?.scrollIntoView({ block: 'start' })
    jump()
    // Section bisa belum ter-mount saat rute baru selesai dimuat.
    const timer = window.setTimeout(jump, 120)
    return () => window.clearTimeout(timer)
  }, [pathname, hash])

  return null
}

export default function App() {
  return (
    <ErrorBoundary>
      <ScrollManager />
      <Suspense
        fallback={
          <div className="route-fallback" role="status">
            Memuat halaman…
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/new" element={<NewJob />} />
          <Route path="/clip" element={<RealClip />} />
          <Route path="/job/:id" element={<JobProgress />} />
          <Route path="/review/:id" element={<Review />} />
          <Route path="/app/*" element={<Dashboard />} />
          <Route path="/privasi" element={<Legal doc="privasi" />} />
          <Route path="/ketentuan" element={<Legal doc="ketentuan" />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  )
}
