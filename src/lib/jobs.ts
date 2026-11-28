// Satu sumber data untuk job, klip library, dan KPI dashboard.
// Kuota tetap dikelola lib/quota.ts dan dipotong lewat jalur yang sama saat job dibuat,
// sehingga angka "Menit terpakai" di rail, KPI, dan Billing tidak pernah berbeda.
import { CLIPS } from '../data'
import { QUOTA_LIMIT, quotaPct, spendQuota } from './quota'

export type ClipStatus = 'pass' | 'review'

export type JobClip = {
  id: string
  title: string
  v: number
  qc: ClipStatus
  platform: string
  /** Indeks CLIPS yang punya file pratinjau; null untuk klip arsip. */
  preview: number | null
}

export type Job = {
  id: string
  project: string
  platform: string
  resolution: string
  minutes: number
  createdAt: number
  /** Diisi saat simulasi progres selesai; job tanpa nilai ini belum punya klip. */
  completedAt: number | null
  clips: JobClip[]
}

const JOBS_KEY = 'viralab.jobs.v1'
export const JOBS_EVENT = 'viralab:jobs'
const DAY = 86_400_000

type SeedJob = {
  id: string
  ago: number
  project: string
  platform: string
  minutes: number
  clips: [title: string, v: number, qc: ClipStatus, preview?: number][]
}

// Data contoh 14 hari terakhir. Job vlb-9f1 memakai tiga klip dengan file pratinjau;
// entri arsip lain tidak punya file, jadi library tidak menautkannya ke klip yang salah.
const SEED: SeedJob[] = [
  {
    id: 'vlb-9f1',
    ago: 0,
    project: 'Podcast #214',
    platform: 'TikTok',
    minutes: 62,
    clips: [
      ['Mitos jam upload', 0.81, 'pass', 0],
      ['Tiga detik pertama', 0.74, 'pass', 1],
      ['Kenapa tidak FYP', 0.69, 'review', 2],
    ],
  },
  {
    id: 'vlb-9e4',
    ago: 0,
    project: 'Webinar Q4',
    platform: 'Reels',
    minutes: 48,
    clips: [['Harga naik, tetap laku', 0.77, 'pass']],
  },
  {
    id: 'vlb-9d2',
    ago: 1,
    project: 'Vlog Studio',
    platform: 'Reels',
    minutes: 55,
    clips: [
      ['Deal pertama saya', 0.72, 'pass'],
      ['Ruang kerja 3 m²', 0.66, 'pass'],
    ],
  },
  {
    id: 'vlb-9c7',
    ago: 1,
    project: 'Webinar Q4',
    platform: 'Shorts',
    minutes: 44,
    clips: [['Brief klien yang buruk', 0.64, 'review']],
  },
  {
    id: 'vlb-9b1',
    ago: 2,
    project: 'Podcast #213',
    platform: 'TikTok',
    minutes: 58,
    clips: [
      ['Kenapa podcast sepi', 0.79, 'pass'],
      ['Satu jam jadi tiga klip', 0.71, 'pass'],
      ['Rekaman bersih tanpa mic mahal', 0.62, 'review'],
    ],
  },
  {
    id: 'vlb-9a5',
    ago: 2,
    project: 'Kelas Online',
    platform: 'Shorts',
    minutes: 40,
    clips: [['Cara menulis brief', 0.7, 'pass']],
  },
  {
    id: 'vlb-99f',
    ago: 3,
    project: 'Vlog Studio',
    platform: 'TikTok',
    minutes: 51,
    clips: [
      ['B-roll seadanya', 0.63, 'pass'],
      ['Klien pertama dari DM', 0.73, 'pass'],
    ],
  },
  {
    id: 'vlb-98k',
    ago: 3,
    project: 'Podcast #213',
    platform: 'Reels',
    minutes: 57,
    clips: [
      ['Pertanyaan yang memancing cerita', 0.76, 'pass'],
      ['Edit tanpa kehilangan nada', 0.58, 'review'],
    ],
  },
  {
    id: 'vlb-97c',
    ago: 4,
    project: 'Webinar Q4',
    platform: 'TikTok',
    minutes: 46,
    clips: [
      ['Satu penawaran, satu tujuan', 0.69, 'pass'],
      ['Slide yang dibaca ulang', 0.64, 'pass'],
    ],
  },
  {
    id: 'vlb-96a',
    ago: 5,
    project: 'Kelas Online',
    platform: 'Reels',
    minutes: 38,
    clips: [['Materi padat 40 menit', 0.65, 'pass']],
  },
  {
    id: 'vlb-95d',
    ago: 5,
    project: 'Podcast #212',
    platform: 'TikTok',
    minutes: 61,
    clips: [
      ['Kebiasaan yang membunuh retensi', 0.8, 'pass'],
      ['Rekaman panjang bukan masalah', 0.67, 'pass'],
      ['Kalimat pembuka yang salah', 0.59, 'review'],
    ],
  },
  {
    id: 'vlb-94b',
    ago: 6,
    project: 'Vlog Studio',
    platform: 'Shorts',
    minutes: 52,
    clips: [
      ['Rutinitas 20 menit', 0.71, 'pass'],
      ['Kamera apa adanya', 0.62, 'pass'],
    ],
  },
  {
    id: 'vlb-93e',
    ago: 8,
    project: 'Webinar Q3',
    platform: 'Reels',
    minutes: 49,
    clips: [
      ['Pertanyaan audiens terbaik', 0.68, 'pass'],
      ['Ringkasan yang bisa ditonton sendiri', 0.7, 'pass'],
    ],
  },
  {
    id: 'vlb-92a',
    ago: 9,
    project: 'Podcast #212',
    platform: 'TikTok',
    minutes: 60,
    clips: [
      ['Dari 74 kandidat ke 3 klip', 0.78, 'pass'],
      ['Hook yang menepati janji', 0.74, 'pass'],
      ['Nada bicara di klip pendek', 0.6, 'review'],
    ],
  },
  {
    id: 'vlb-91c',
    ago: 11,
    project: 'Kelas Online',
    platform: 'TikTok',
    minutes: 41,
    clips: [['Tugas kecil, hasil besar', 0.66, 'pass']],
  },
  {
    id: 'vlb-90f',
    ago: 13,
    project: 'Vlog Studio',
    platform: 'Reels',
    minutes: 53,
    clips: [
      ['Satu take, satu cerita', 0.7, 'pass'],
      ['Rekaman panjang bukan masalah', 0.67, 'pass'],
    ],
  },
]

let cached: Job[] | null = null

function startOfDay(value: number): number {
  const date = new Date(value)
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

function seedJobs(): Job[] {
  const now = Date.now()
  return SEED.map((seed) => {
    const createdAt = now - seed.ago * DAY - 2 * 3_600_000
    return {
      id: seed.id,
      project: seed.project,
      platform: seed.platform,
      resolution: '1080p',
      minutes: seed.minutes,
      createdAt,
      completedAt: createdAt + 26_000,
      clips: seed.clips.map(([title, v, qc, preview], index) => ({
        id: `${seed.id}-c${index + 1}`,
        title,
        v,
        qc,
        platform: seed.platform,
        preview: preview ?? null,
      })),
    }
  })
}

function isJob(value: unknown): value is Job {
  if (!value || typeof value !== 'object') return false
  const job = value as Partial<Job>
  return (
    typeof job.id === 'string' &&
    typeof job.project === 'string' &&
    typeof job.createdAt === 'number' &&
    Array.isArray(job.clips)
  )
}

function persist(jobs: Job[]) {
  cached = jobs
  try {
    window.localStorage.setItem(JOBS_KEY, JSON.stringify(jobs))
  } catch {
    // localStorage penuh atau diblokir: state tetap berjalan di memori.
  }
  window.dispatchEvent(new CustomEvent<Job[]>(JOBS_EVENT, { detail: jobs }))
}

export function readJobs(): Job[] {
  if (cached) return cached
  try {
    const raw = window.localStorage.getItem(JOBS_KEY)
    const stored = raw === null ? null : JSON.parse(raw)
    const jobs = Array.isArray(stored) ? stored.filter(isJob) : []
    cached = jobs.length > 0 ? jobs : seedJobs()
    if (raw === null || jobs.length === 0) persist(cached)
  } catch {
    cached = seedJobs()
  }
  return cached
}

export function subscribeJobs(listener: (jobs: Job[]) => void): () => void {
  const onJobs = () => listener(readJobs())
  const onStorage = (event: StorageEvent) => {
    if (event.key !== JOBS_KEY) return
    cached = null
    listener(readJobs())
  }
  window.addEventListener(JOBS_EVENT, onJobs)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(JOBS_EVENT, onJobs)
    window.removeEventListener('storage', onStorage)
  }
}

export type NewJobInput = { project: string; platform: string; resolution: string; minutes: number }

export function createJob({ project, platform, resolution, minutes }: NewJobInput): Job {
  const createdAt = Date.now()
  const id = `vlb-${createdAt.toString(36).slice(-5)}`
  // Prototipe memakai satu video contoh, jadi klip job baru menunjuk ke pratinjau yang sama.
  const clips: JobClip[] = CLIPS.map((clip, index) => ({
    id: `${id}-c${index + 1}`,
    title: clip.title,
    v: clip.vScore,
    qc: clip.qc,
    platform,
    preview: index,
  }))
  const job: Job = { id, project, platform, resolution, minutes, createdAt, completedAt: null, clips }
  persist([job, ...readJobs()])
  spendQuota(minutes)
  return job
}

export function completeJob(id: string): Job | undefined {
  const jobs = readJobs()
  const job = jobs.find((item) => item.id === id)
  if (!job || job.completedAt !== null) return job
  const next = jobs.map((item) => (item.id === id ? { ...item, completedAt: Date.now() } : item))
  persist(next)
  return next.find((item) => item.id === id)
}

export type LibraryClip = {
  key: string
  jobId: string
  title: string
  project: string
  v: number
  status: ClipStatus
  platform: string
  when: string
  createdAt: number
  preview: number | null
}

export function whenLabel(timestamp: number): string {
  const days = Math.round((startOfDay(Date.now()) - startOfDay(timestamp)) / DAY)
  if (days <= 0) return 'Hari ini'
  if (days === 1) return 'Kemarin'
  if (days < 7) return `${days} hari lalu`
  return new Date(timestamp).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

/** Klip dari job yang sudah selesai, terbaru lebih dulu. */
export function listClips(jobs: Job[]): LibraryClip[] {
  return [...jobs]
    .filter((job) => job.completedAt !== null)
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0))
    .flatMap((job) =>
      job.clips.map((clip) => ({
        key: clip.id,
        jobId: job.id,
        title: clip.title,
        project: job.project,
        v: clip.v,
        status: clip.qc,
        platform: clip.platform,
        when: whenLabel(job.createdAt),
        createdAt: job.createdAt,
        preview: clip.preview,
      })),
    )
}

export function jobsByDay(jobs: Job[], days: number): number[] {
  const counts = new Array<number>(days).fill(0)
  const today = startOfDay(Date.now())
  for (const job of jobs) {
    const index = days - 1 - Math.floor((today - startOfDay(job.createdAt)) / DAY)
    if (index >= 0 && index < days) counts[index] += 1
  }
  return counts
}

export type Kpi = { label: string; value: string; delta: string; note: string }

const fmt = (value: number) => value.toLocaleString('id-ID')

function deltaPct(current: number, previous: number): string {
  if (previous === 0) return current === 0 ? '0%' : 'baru'
  const diff = Math.round(((current - previous) / previous) * 100)
  return `${diff >= 0 ? '+' : '−'}${Math.abs(diff)}%`
}

export function buildKpis(jobs: Job[], quotaUsed: number): Kpi[] {
  const now = Date.now()
  const weekStart = now - 7 * DAY
  const prevStart = now - 14 * DAY
  const clips = listClips(jobs)
  const weekJobs = jobs.filter((job) => job.createdAt > weekStart).length
  const prevJobs = jobs.filter((job) => job.createdAt > prevStart && job.createdAt <= weekStart).length
  const weekClips = clips.filter((clip) => clip.createdAt > weekStart)
  const prevClips = clips.filter((clip) => clip.createdAt > prevStart && clip.createdAt <= weekStart)
  const rate = (list: LibraryClip[]) =>
    list.length === 0 ? 0 : Math.round((list.filter((clip) => clip.status === 'pass').length / list.length) * 100)
  const acceptRate = rate(weekClips)
  const acceptDiff = acceptRate - rate(prevClips)
  const completed = jobs.filter((job) => job.completedAt !== null).length
  const perJob = completed === 0 ? '0' : (clips.length / completed).toFixed(1).replace('.', ',')

  return [
    { label: 'Job minggu ini', value: fmt(weekJobs), delta: deltaPct(weekJobs, prevJobs), note: 'vs minggu lalu' },
    {
      label: 'Klip dihasilkan',
      value: fmt(clips.length),
      delta: deltaPct(weekClips.length, prevClips.length),
      note: `${perJob} per job`,
    },
    {
      label: 'Accept rate',
      value: `${acceptRate}%`,
      delta: `${acceptDiff >= 0 ? '+' : '−'}${Math.abs(acceptDiff)} pp`,
      note: 'klip dipakai',
    },
    {
      label: 'Menit terpakai',
      value: fmt(quotaUsed),
      delta: `${quotaPct(quotaUsed)}%`,
      note: `dari ${fmt(QUOTA_LIMIT)} kuota`,
    },
  ]
}
