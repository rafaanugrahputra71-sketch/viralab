export type Clip = {
  id: string
  index: number
  title: string
  poster: string
  video: string
  duration: string
  seconds: number
  vScore: number
  hook: string
  hookVariants: string[]
  hookMoments: { at: number; gain: number }[]
  caption: string
  reason: string
  signals: { hook: number; narrative: number; retention: number }
  retention: string
  qc: 'pass' | 'review'
  platform: string
  template: string
}

export const CLIPS: Clip[] = [
  {
    id: 'clip-1',
    index: 1,
    title: 'Mitos jam upload',
    poster: '/clips/clip-1.jpg',
    video: '/clips/clip-1.mp4',
    duration: '0:32',
    seconds: 32,
    vScore: 0.81,
    hook: 'Ternyata 80% kreator salah paham soal ini',
    hookVariants: [
      'Ternyata 80% kreator salah paham soal ini',
      'Jam upload bukan alasan video kamu sepi',
      'Ini alasan klip bagus kamu cuma dapat 200 views',
    ],
    hookMoments: [
      { at: 0.4, gain: 0 },
      { at: 6.2, gain: 0.04 },
      { at: 11.8, gain: -0.02 },
    ],
    caption: 'Kalau audiens berhenti di detik ketiga, sisanya tidak pernah ditonton.',
    reason:
      'Klaim kontra-intuitif di detik pertama, lalu ditutup dengan kesimpulan utuh tanpa perlu konteks video penuh.',
    signals: { hook: 0.86, narrative: 0.78, retention: 0.79 },
    retention: '68%',
    qc: 'pass',
    platform: 'TikTok',
    template: 'Kilat Cut v3',
  },
  {
    id: 'clip-2',
    index: 2,
    title: 'Tiga detik pertama',
    poster: '/clips/clip-2.jpg',
    video: '/clips/clip-2.mp4',
    duration: '0:41',
    seconds: 41,
    vScore: 0.74,
    hook: 'Kalau audiens berhenti di detik 3, semuanya percuma',
    hookVariants: [
      'Kalau audiens berhenti di detik 3, semuanya percuma',
      'Retensi 3 detik lebih penting dari kualitas kamera',
      'Hook bukan intro. Hook adalah janji.',
    ],
    hookMoments: [
      { at: 0.8, gain: 0 },
      { at: 5.5, gain: 0.03 },
      { at: 14, gain: -0.03 },
    ],
    caption: 'Hook bukan intro. Hook adalah janji yang harus ditepati dalam 30 detik.',
    reason:
      'Struktur setup → turn → payoff lengkap, dengan angka konkret yang menaikkan kredibilitas di 4 detik pertama.',
    signals: { hook: 0.74, narrative: 0.81, retention: 0.71 },
    retention: '61%',
    qc: 'pass',
    platform: 'Reels',
    template: 'Kilat Cut v3',
  },
  {
    id: 'clip-3',
    index: 3,
    title: 'Kenapa tidak FYP',
    poster: '/clips/clip-3.jpg',
    video: '/clips/clip-3.mp4',
    duration: '0:28',
    seconds: 28,
    vScore: 0.69,
    hook: 'Ini kenapa klip pendek kamu tidak pernah masuk FYP',
    hookVariants: [
      'Ini kenapa klip pendek kamu tidak pernah masuk FYP',
      'Bukan algoritma. Ini yang bikin klip kamu di-skip.',
      'Tiga kesalahan kecil yang membunuh retensi',
    ],
    hookMoments: [
      { at: 0.5, gain: 0 },
      { at: 7.4, gain: 0.05 },
      { at: 12.6, gain: -0.01 },
    ],
    caption: 'Algoritma tidak membenci kamu. Penonton cuma berhenti sebelum poin utama.',
    reason:
      'Topik langsung relevan dengan audiens kreator, walau hook sedikit lebih lemah dari dua klip lain.',
    signals: { hook: 0.66, narrative: 0.72, retention: 0.68 },
    retention: '57%',
    qc: 'review',
    platform: 'Shorts',
    template: 'Ruang Tenang v2',
  },
]

export type Stage = {
  key: string
  label: string
  detail: string
  seconds: number
}

export const STAGES: Stage[] = [
  { key: 'ingest', label: 'Mengambil video', detail: 'youtube.com · 1:02:14 · 1080p', seconds: 5 },
  { key: 'asr', label: 'Transkripsi', detail: '1.284 kata · bahasa Indonesia', seconds: 6 },
  { key: 'rank', label: 'Mencari momen viral', detail: '74 kandidat → 3 klip', seconds: 7 },
  { key: 'render', label: 'Merender 3 klip', detail: '1080×1920 · NVENC · 6,5 Mbps', seconds: 8 },
]

export const KPIS = [
  { label: 'Job minggu ini', value: '42', delta: '+12%', note: 'vs minggu lalu' },
  { label: 'Klip dihasilkan', value: '118', delta: '+8%', note: '3,1 per job' },
  { label: 'Accept rate', value: '61%', delta: '−3 pp', note: 'klip dipakai' },
  { label: 'Menit terpakai', value: '1.240', delta: '62%', note: 'dari 2.000 kuota' },
]

export const DAILY_JOBS = [
  2, 3, 4, 3, 5, 4, 6, 5, 4, 6, 7, 5, 6, 4, 5, 6, 8, 7, 5, 6, 4, 5, 6, 4, 6, 5, 7, 6, 8, 6,
]

export const STAGE_LATENCY = [
  { name: 'ingest', value: 130, label: '2:10', p50: '1:48', p95: '2:10' },
  { name: 'asr', value: 150, label: '2:30', p50: '2:05', p95: '2:30' },
  { name: 'rank', value: 38, label: '0:38', p50: '0:29', p95: '0:38' },
  { name: 'render', value: 185, label: '3:05', p50: '2:41', p95: '3:05' },
]

export const AI_QUALITY = [
  { label: 'NDCG@3', value: '0.71', delta: '+0,02' },
  { label: 'MAE retensi', value: '8,4 pp', delta: '−1,1 pp' },
  { label: 'Klip perlu review', value: '3', delta: 'dari 118' },
  { label: 'Koreksi hook', value: '19%', delta: '−4 pp' },
]

// `clip` menunjuk ke indeks CLIPS yang punya file pratinjau; entri arsip lain
// bernilai null supaya dashboard tidak menautkan ke klip yang salah.
export const LIBRARY = [
  { id: 'c-118', title: 'Mitos jam upload', project: 'Podcast #214', v: 0.81, status: 'pass', platform: 'TikTok', when: 'Hari ini', clip: 1 },
  { id: 'c-117', title: 'Tiga detik pertama', project: 'Podcast #214', v: 0.74, status: 'pass', platform: 'Reels', when: 'Hari ini', clip: 2 },
  { id: 'c-116', title: 'Kenapa tidak FYP', project: 'Podcast #214', v: 0.69, status: 'review', platform: 'Shorts', when: 'Hari ini', clip: 3 },
  { id: 'c-115', title: 'Harga naik, tetap laku', project: 'Webinar Q4', v: 0.77, status: 'pass', platform: 'TikTok', when: 'Kemarin', clip: null },
  { id: 'c-114', title: 'Deal pertama saya', project: 'Vlog Studio', v: 0.72, status: 'pass', platform: 'Reels', when: 'Kemarin', clip: null },
  { id: 'c-113', title: 'Brief klien yang buruk', project: 'Webinar Q4', v: 0.64, status: 'review', platform: 'Shorts', when: '2 hari lalu', clip: null },
]

export const TEAM = [
  { name: 'Aisyah Rahman', email: 'aisyah@studio.id', role: 'Owner', status: 'Aktif', clips: 58 },
  { name: 'Bagas Prakoso', email: 'bagas@studio.id', role: 'Admin', status: 'Aktif', clips: 34 },
  { name: 'Citra Lestari', email: 'citra@studio.id', role: 'Editor', status: 'Aktif', clips: 22 },
  { name: 'Dimas Ardi', email: 'dimas@studio.id', role: 'Viewer', status: 'Diundang', clips: 0 },
]

export const INVOICES = [
  { id: 'INV-2026-011', date: '1 Nov 2026', amount: 'Rp249.000', status: 'Lunas' },
  { id: 'INV-2026-010', date: '1 Okt 2026', amount: 'Rp249.000', status: 'Lunas' },
  { id: 'INV-2026-009', date: '1 Sep 2026', amount: 'Rp249.000', status: 'Lunas' },
]

export const PRICING = [
  {
    name: 'Coba',
    price: 'Rp0',
    cadence: 'selamanya',
    tagline: 'Untuk merasakan satu klip pertama.',
    features: ['1 job / 24 jam', 'Video ≤ 15 menit', '480p + watermark', '1 klip per video'],
    cta: 'Mulai gratis',
    highlight: false,
  },
  {
    name: 'Kreator',
    price: 'Rp99.000',
    cadence: '/ bulan',
    tagline: 'Untuk kreator yang posting tiap minggu.',
    features: ['300 menit render', 'Hingga 1080p', '3 klip per video', 'Tanpa watermark', 'Caption karaoke'],
    cta: 'Pilih Kreator',
    highlight: false,
  },
  {
    name: 'Pro',
    price: 'Rp249.000',
    cadence: '/ bulan',
    tagline: 'Untuk tim kecil yang butuh konsisten.',
    features: ['2.000 menit render', 'Hingga 1440p (2K)', 'Priority lane', '3 seat', 'Brand kit + template'],
    cta: 'Pilih Pro',
    highlight: true,
  },
  {
    name: 'Studio',
    price: 'Rp699.000',
    cadence: '/ bulan',
    tagline: 'Untuk agensi dengan SLA dan API.',
    features: ['6.000 menit render', 'Studio lane ≤10 menit', '10 seat + API', 'White-label', 'Retensi aset 12 bulan'],
    cta: 'Pilih Studio',
    highlight: false,
  },
]

export const FAQ = [
  {
    q: 'Apakah ini benar-benar memotong video saya?',
    a: 'Prototipe ini memakai data mock: alur, progres, dan hasil klip disimulasikan agar seluruh pengalaman bisa dicoba tanpa menunggu render. Pipeline produksi (FFmpeg + NVENC) sudah disepesifikasikan di blueprint.',
  },
  {
    q: 'Dari mana skor V diambil?',
    a: 'V-score adalah gabungan enam sinyal: kekuatan hook, emosi, kelengkapan narasi, kemandirian konteks, kecocokan tren, dan kelayakan render. Di prototipe, angka ini adalah contoh tetap.',
  },
  {
    q: 'Bisakah saya mengubah hook dan caption?',
    a: 'Di halaman review Anda bisa memilih preset template, gaya caption, dan memotong ulang klip. Tiga varian hook ditampilkan sebagai kandidat, tetapi hanya varian 1 yang ikut terunduh — mengganti hook butuh render ulang, dan itu belum tersedia di prototipe ini.',
  },
  {
    q: 'Platform apa saja yang didukung?',
    a: 'TikTok, Instagram Reels, dan YouTube Shorts. Setiap platform punya safe area berbeda, dan caption otomatis digeser agar tidak tertutup UI platform.',
  },
]

export const TEMPLATES = [
  { id: 'kilat', name: 'Kilat Cut', note: 'Hook besar, cut 1,8–2,4 s, caption bold', active: true },
  { id: 'ruang', name: 'Ruang Tenang', note: 'Cut 4–6 s, caption bersih, cocok podcast', active: false },
  { id: 'sorot', name: 'Sorot Data', note: 'Kartu angka, SFX tick, untuk konten bisnis', active: false },
]
