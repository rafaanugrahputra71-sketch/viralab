import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon, MarketingNav } from '../components/ui'
import { usePageMeta } from '../lib/meta'

/** Potongan terpendek yang masih masuk akal untuk satu klip. */
const MIN_CLIP = 0.5
const VIDEO_BITRATE = 5_000_000
/** Bagian yang diputar sebelum titik masuk agar pemutaran sudah berjalan saat merekam. */
const WARMUP = 0.2
const DEFAULT_FRAME = 1 / 30
const OUTPUT_NAME = 'viralab-clip.webm'

type FrameMeta = { mediaTime: number }

type CanvasTrack = MediaStreamTrack & { requestFrame?: () => void }

type CaptureVideo = HTMLVideoElement & {
  captureStream?: () => MediaStream
  requestVideoFrameCallback?: (callback: (now: number, meta: FrameMeta) => void) => number
}

function fmt(seconds: number) {
  const total = Math.max(0, Math.round(seconds))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

function fmtInput(seconds: number) {
  return String(Number(seconds.toFixed(2)))
}

function fmtSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

/** String kosong / tidak valid tidak menggeser titik potong saat pengguna masih mengetik. */
function parseTime(raw: string): number | null {
  if (raw.trim() === '') return null
  const value = Number(raw.replace(',', '.'))
  return Number.isFinite(value) ? value : null
}

function pickMimeType(): string | null {
  if (typeof MediaRecorder === 'undefined') return null
  const candidates = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? null
}

function codecLabel(mime: string) {
  if (mime.includes('vp9')) return 'WebM · VP9'
  if (mime.includes('vp8')) return 'WebM · VP8'
  return 'WebM'
}

export default function RealClip() {
  usePageMeta(
    'Klip video nyata · Viralab',
    'Unggah video lokal, atur titik masuk dan keluar, lalu unduh klip. Ekspor berupa WebM (bukan MP4) dengan resolusi mengikuti file sumber.',
    '/clip',
    true,
  )

  const [file, setFile] = useState<File | null>(null)
  const [src, setSrc] = useState<string | null>(null)
  const [duration, setDuration] = useState(0)
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null)
  const [inPoint, setInPoint] = useState(0)
  const [outPoint, setOutPoint] = useState(0)
  const [inDraft, setInDraft] = useState('0')
  const [outDraft, setOutDraft] = useState('0')
  const [recording, setRecording] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const [output, setOutput] = useState<{ url: string; size: number; mime: string } | null>(null)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const intervalRef = useRef<number | null>(null)
  const guardRef = useRef<number | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const outputUrlRef = useRef<string | null>(null)
  const durationProbeRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    if (!file) {
      setSrc(null)
      return
    }
    const url = URL.createObjectURL(file)
    setSrc(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function clearTimers() {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    if (guardRef.current !== null) {
      window.clearTimeout(guardRef.current)
      guardRef.current = null
    }
  }

  function releaseStream() {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
  }

  // Hentikan rekaman, timer, dan URL blob saat halaman ditinggalkan.
  useEffect(() => {
    return () => {
      clearTimers()
      durationProbeRef.current?.()
      const recorder = recorderRef.current
      if (recorder && recorder.state !== 'inactive') {
        recorder.onstop = null
        try {
          recorder.stop()
        } catch {
          // Peramban sudah menutup recorder; tidak ada yang perlu dibereskan.
        }
      }
      releaseStream()
      if (outputUrlRef.current) URL.revokeObjectURL(outputUrlRef.current)
    }
  }, [])

  function applyDuration(value: number) {
    const video = videoRef.current
    setDuration(value)
    setInPoint(0)
    setOutPoint(value)
    setInDraft('0')
    setOutDraft(fmtInput(value))
    setError('')
    if (video && video.videoWidth > 0 && video.videoHeight > 0) {
      setDimensions({ width: video.videoWidth, height: video.videoHeight })
    }
  }

  function onLoadedMetadata() {
    const video = videoRef.current
    if (!video) return
    const known = video.duration
    if (Number.isFinite(known) && known > 0) {
      applyDuration(known)
      return
    }

    // Sebagian WebM (termasuk hasil rekaman halaman ini) melaporkan duration=Infinity
    // sampai berkas di-seek ke ujung. Lakukan sekali, lalu kembalikan ke awal.
    durationProbeRef.current?.()
    const cleanup = () => {
      video.removeEventListener('durationchange', onDurationChange)
      window.clearTimeout(timeout)
      durationProbeRef.current = null
    }
    const finish = (value: number) => {
      cleanup()
      applyDuration(value)
      video.currentTime = 0
    }
    const onDurationChange = () => {
      const value = video.duration
      if (Number.isFinite(value) && value > 0) finish(value)
    }
    const timeout = window.setTimeout(() => {
      cleanup()
      setError('Durasi video tidak terbaca. Coba file MP4/MOV, atau muat ulang halaman.')
    }, 4000)

    durationProbeRef.current = cleanup
    video.addEventListener('durationchange', onDurationChange)
    video.currentTime = Number.MAX_SAFE_INTEGER
  }

  function onFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const next = event.target.files?.[0] ?? null
    clearTimers()
    durationProbeRef.current?.()
    setFile(next)
    setDuration(0)
    setDimensions(null)
    setInPoint(0)
    setOutPoint(0)
    setInDraft('0')
    setOutDraft('0')
    setProgress(0)
    setError('')
    if (outputUrlRef.current) {
      URL.revokeObjectURL(outputUrlRef.current)
      outputUrlRef.current = null
    }
    setOutput(null)
  }

  function updateIn(raw: string) {
    setInDraft(raw)
    const parsed = parseTime(raw)
    if (parsed === null) return
    setInPoint(clamp(parsed, 0, Math.max(0, outPoint - MIN_CLIP)))
  }

  function updateOut(raw: string) {
    setOutDraft(raw)
    const parsed = parseTime(raw)
    if (parsed === null) return
    setOutPoint(clamp(parsed, Math.min(duration, inPoint + MIN_CLIP), duration))
  }

  function markIn() {
    const video = videoRef.current
    if (!video) return
    const value = clamp(video.currentTime, 0, Math.max(0, outPoint - MIN_CLIP))
    setInPoint(value)
    setInDraft(fmtInput(value))
    setError('')
  }

  function markOut() {
    const video = videoRef.current
    if (!video || duration <= 0) return
    const value = clamp(video.currentTime, Math.min(duration, inPoint + MIN_CLIP), duration)
    setOutPoint(value)
    setOutDraft(fmtInput(value))
    setError('')
  }

  /** Tunggu satu frame benar-benar ter-decode, supaya rekaman tidak diawali frame lama. */
  function nextFrame(video: CaptureVideo) {
    return new Promise<void>((resolve) => {
      let settled = false
      const finish = () => {
        if (settled) return
        settled = true
        window.clearTimeout(timeout)
        resolve()
      }
      const timeout = window.setTimeout(finish, 500)
      if (typeof video.requestVideoFrameCallback === 'function') video.requestVideoFrameCallback(finish)
      else window.requestAnimationFrame(() => window.requestAnimationFrame(finish))
    })
  }

  /**
   * Panjang satu frame sumber. captureStream masih menyertakan frame yang sudah antre
   * saat stop(), jadi rekaman berhenti satu frame lebih awal — nilainya harus ikut
   * frame rate sumber agar tetap satu frame pada 30 maupun 60 fps.
   */
  function frameDuration(video: CaptureVideo) {
    return new Promise<number>((resolve) => {
      if (typeof video.requestVideoFrameCallback !== 'function') {
        resolve(DEFAULT_FRAME)
        return
      }
      const times: number[] = []
      const timer = window.setTimeout(() => resolve(DEFAULT_FRAME), 500)
      const sample = (_now: number, meta: FrameMeta) => {
        times.push(meta.mediaTime)
        if (times.length < 3) {
          video.requestVideoFrameCallback?.(sample)
          return
        }
        window.clearTimeout(timer)
        const span = (times[2] - times[0]) / 2
        resolve(Number.isFinite(span) && span > 0 ? clamp(span, 1 / 240, 1 / 15) : DEFAULT_FRAME)
      }
      video.requestVideoFrameCallback(sample)
    })
  }

  /**
   * Tunggu frame pertama pada/setelah `time` tampil. Rekaman dimulai tepat di frame
   * itu, saat pemutaran sudah berjalan — bukan pada frame diam hasil seek.
   */
  function frameAtOrAfter(video: CaptureVideo, time: number, need = 1) {
    return new Promise<number | null>((resolve) => {
      if (typeof video.requestVideoFrameCallback !== 'function') {
        resolve(video.currentTime)
        return
      }
      let seen = 0
      const timer = window.setTimeout(() => resolve(null), 2000)
      const check = (_now: number, meta: FrameMeta) => {
        if (meta.mediaTime + 0.001 >= time) {
          seen += 1
          if (seen >= need) {
            window.clearTimeout(timer)
            resolve(meta.mediaTime)
            return
          }
        }
        video.requestVideoFrameCallback?.(check)
      }
      video.requestVideoFrameCallback(check)
    })
  }

  function seekTo(video: HTMLVideoElement, position: number) {
    if (Math.abs(video.currentTime - position) < 0.01) return Promise.resolve()
    return new Promise<void>((resolve, reject) => {
      let settled = false
      const done = () => {
        if (settled) return
        settled = true
        window.clearTimeout(timer)
        video.removeEventListener('seeked', done)
        video.removeEventListener('error', fail)
        resolve()
      }
      const fail = () => {
        if (settled) return
        settled = true
        window.clearTimeout(timer)
        video.removeEventListener('seeked', done)
        video.removeEventListener('error', fail)
        reject(new Error('seek'))
      }
      const timer = window.setTimeout(fail, 5000)
      video.addEventListener('seeked', done, { once: true })
      video.addEventListener('error', fail, { once: true })
      video.currentTime = position
    })
  }

  async function clip() {
    const video = videoRef.current as CaptureVideo | null
    if (!video || !src || !(duration > 0) || recording) return

    const captureStream = video.captureStream
    if (typeof captureStream !== 'function') {
      setError(
        'Peramban ini tidak mendukung perekaman stream video (captureStream). Coba Chrome atau Edge terbaru.',
      )
      return
    }
    if (typeof MediaRecorder === 'undefined') {
      setError('Peramban ini tidak mendukung MediaRecorder.')
      return
    }
    const mimeType = pickMimeType()
    if (!mimeType) {
      setError('Peramban ini tidak mendukung format rekaman WebM.')
      return
    }

    const start = clamp(inPoint, 0, duration)
    const end = clamp(outPoint, Math.min(duration, start + MIN_CLIP), duration)
    if (end - start < MIN_CLIP) {
      setError(`Potongan minimal ${MIN_CLIP} detik.`)
      return
    }

    setError('')
    setProgress(0)
    setRecording(true)

    // Putar sedikit sebelum titik masuk supaya pemutaran sudah berjalan saat
    // recorder dimulai. Video yang masih diam mengirim frame yang sama berulang
    // kali, dan itu yang dulu menjadi frame duplikat di awal klip.
    const warmup = Math.min(WARMUP, start)
    video.pause()
    try {
      await seekTo(video, start - warmup)
    } catch {
      setRecording(false)
      setError('Video tidak bisa dilompati ke titik masuk. Coba file lain.')
      return
    }
    await nextFrame(video)

    // Track video diambil dari canvas yang dipicu per frame, bukan langsung dari
    // elemen. Track audio elemen sudah berbunyi sejak recorder mulai, sedangkan
    // track video elemen baru mengirim frame ~2 frame kemudian; selisih itu dulu
    // menjadi ekor durasi tambahan di awal klip.
    const elementStream = captureStream.call(video)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, video.videoWidth)
    canvas.height = Math.max(1, video.videoHeight)
    const ctx = canvas.getContext('2d')
    const canvasTrack = ctx ? (canvas.captureStream(0).getVideoTracks()[0] as CanvasTrack) : null
    const stream = canvasTrack
      ? new MediaStream([canvasTrack, ...elementStream.getAudioTracks()])
      : elementStream
    if (canvasTrack) elementStream.getVideoTracks().forEach((track) => track.stop())
    streamRef.current = stream

    // Salin frame video ke canvas tepat satu kali per frame sumber.
    const draw = () => {
      if (!ctx || !canvasTrack) return
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      canvasTrack.requestFrame?.()
    }

    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: VIDEO_BITRATE })
    recorderRef.current = recorder

    const chunks: Blob[] = []
    let failure = ''
    const length = end - start
    const stop = () => {
      if (recorder.state !== 'inactive') recorder.stop()
    }
    const onEnded = () => stop()
    /** Rekaman belum berjalan: onstop tidak akan dipanggil, jadi bereskan di sini. */
    const abort = (message: string) => {
      clearTimers()
      video.removeEventListener('ended', onEnded)
      video.pause()
      video.currentTime = start
      releaseStream()
      recorderRef.current = null
      setRecording(false)
      setError(message)
    }

    // Salin tiap frame yang tampil ke canvas, lalu hentikan rekaman tepat di titik
    // keluar: frame pada/pasca `end` tidak ikut direkam, jadi isi klip tidak
    // melewati titik keluar walau penghentian recorder butuh waktu. Frame yang
    // sudah didorong sebagai frame titik masuk tidak disalin ulang, supaya tidak
    // muncul sebagai frame ganda.
    let drawn = start
    const pump = (_now: number, meta?: FrameMeta) => {
      if ((recorder.state as RecordingState) === 'inactive') return
      if (meta && meta.mediaTime + 0.0005 >= end) {
        stop()
        return
      }
      if (!meta || meta.mediaTime > drawn + 0.0005) {
        draw()
        if (meta) drawn = meta.mediaTime
      }
      if (typeof video.requestVideoFrameCallback === 'function') video.requestVideoFrameCallback(pump)
      else window.requestAnimationFrame(() => pump(performance.now()))
    }

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) chunks.push(event.data)
    }
    recorder.onerror = () => {
      failure = 'Perekaman gagal di tengah proses. Coba lagi.'
      stop()
    }
    recorder.onstop = () => {
      clearTimers()
      video.removeEventListener('ended', onEnded)
      video.pause()
      video.currentTime = start
      releaseStream()
      recorderRef.current = null
      setRecording(false)

      if (failure) {
        setError(failure)
        return
      }
      const blob = new Blob(chunks, { type: mimeType })
      if (blob.size === 0) {
        setError('Rekaman kosong. Coba lagi, atau pilih potongan yang lebih panjang.')
        return
      }

      if (outputUrlRef.current) URL.revokeObjectURL(outputUrlRef.current)
      const url = URL.createObjectURL(blob)
      outputUrlRef.current = url
      setOutput({ url, size: blob.size, mime: mimeType })
      setProgress(100)

      const link = document.createElement('a')
      link.href = url
      link.download = OUTPUT_NAME
      document.body.appendChild(link)
      link.click()
      link.remove()
    }

    video.addEventListener('ended', onEnded)
    try {
      await video.play()
    } catch {
      abort('Pemutaran diblokir peramban. Tekan putar pada video sekali, lalu coba klip lagi.')
      return
    }

    // Panjang frame sumber diukur dulu: nilainya dipakai untuk jeda pembaruan
    // progres dan jaring pengaman, dan memastikan pemutaran sudah berjalan.
    const lead = await frameDuration(video)

    // Tanpa pre-roll, frame pertama bisa jadi frame diam yang sama dengan titik
    // masuk; minta frame kedua supaya pemutaran terbukti sudah maju.
    const target = await frameAtOrAfter(video, start, warmup > 0 ? 1 : 2)
    if (target === null) {
      abort('Pemutaran tidak berjalan saat klip dibuat. Coba lagi.')
      return
    }

    // Bekukan frame titik masuk sekarang juga. Menunggu animation frame berikutnya
    // memakan ~1 frame (33 ms pada 30 fps) dan pemutaran sudah maju ke frame
    // sesudahnya, jadi menyalin video langsung setelah jeda itu bisa melewatkan
    // frame titik masuk. Yang direkam selalu frame yang dibekukan ini.
    const held = document.createElement('canvas')
    held.width = canvas.width
    held.height = canvas.height
    const heldCtx = held.getContext('2d')
    heldCtx?.drawImage(video, 0, 0, held.width, held.height)
    drawn = target

    // Mulai pada animation frame berikutnya: track video menangkap frame yang baru
    // akan tampil, jadi rekaman dimulai sedekat mungkin dengan awal timeline.
    await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()))
    recorder.start(250)
    // Dorong frame titik masuk yang sudah dibekukan tepat setelah recorder mulai.
    // Encoder menahan frame pertama selama ia menyala, jadi frame ini yang tampil
    // paling awal dan isi klip mulai tepat di titik masuk. Satu dorongan saja:
    // mengulanginya membuat frame itu terlihat dua kali lebih lama.
    if (ctx && canvasTrack && heldCtx) {
      ctx.drawImage(held, 0, 0, canvas.width, canvas.height)
      canvasTrack.requestFrame?.()
    }
    if (typeof video.requestVideoFrameCallback === 'function') video.requestVideoFrameCallback(pump)
    else window.requestAnimationFrame(() => pump(performance.now()))

    // Waktu berjalan mengikuti posisi video, bukan jam dinding: seek lambat atau
    // tab yang di-throttle tidak lagi memotong klip sebelum waktunya. Panjang frame
    // sumber dipakai sebagai jeda pembaruan progres.
    // start() di atas mempersempit tipe state; setelah await nilainya bisa berubah.
    if ((recorder.state as RecordingState) === 'inactive') return
    intervalRef.current = window.setInterval(() => {
      if (recorder.state === 'inactive') return
      const played = clamp(video.currentTime - target, 0, length)
      setProgress(Math.min(99, Math.round((played / length) * 100)))
      // Pump sudah menghentikan tepat di titik keluar; ini hanya jaring pengaman.
      if (video.currentTime >= end + 0.5 || video.ended) stop()
    }, Math.max(4, Math.round(lead * 500)))

    // Jaring pengaman bila pemutaran macet: hentikan dan laporkan, jangan diam-diam
    // menghasilkan klip yang terpotong.
    guardRef.current = window.setTimeout(() => {
      failure = 'Rekaman berhenti karena pemutaran macet. Coba lagi dengan potongan lebih pendek.'
      stop()
    }, length * 1000 + 8000)
  }

  const draftLength = outPoint - inPoint

  return (
    <>
      <MarketingNav cta="Dashboard" />
      <main className="wrap" id="main">
        <div className="page-head">
          <div>
            <Link to="/new" className="tiny muted">
              ← Job baru
            </Link>
            <h1 className="h2" style={{ marginTop: 8, fontSize: 26 }}>
              Klip video nyata (vertical slice)
            </h1>
            <p className="tiny muted" style={{ marginTop: 4 }}>
              Unggah file video lokal, atur titik masuk/keluar, lalu unduh klip hasil trim. Semua proses berjalan di
              peramban Anda; tidak ada file yang diunggah ke server.
            </p>
          </div>
        </div>

        <div className="card" style={{ padding: 22, display: 'grid', gap: 16 }}>
          <div className="notice">
            <Icon name="film" size={15} />
            <span>
              <strong>Hasil ekspor berupa WebM, belum MP4.</strong> Resolusi dan audio mengikuti file sumber — tidak
              di-render ulang ke 1080×1920. TikTok, Reels, dan Shorts meminta MP4, jadi konversi dulu sebelum
              mengunggah, misalnya{' '}
              <span className="mono">
                ffmpeg -i viralab-clip.webm -c:v libx264 -c:a aac viralab-clip.mp4
              </span>
              . Klip ini juga tidak masuk ke antrean job dan tidak memotong kuota.
            </span>
          </div>

          <div className="field">
            <label htmlFor="source-file">File video</label>
            <input
              id="source-file"
              type="file"
              accept="video/*"
              onChange={onFileChange}
              className="input"
              disabled={recording}
            />
            <p className="tiny muted" style={{ marginTop: 6 }}>
              File tidak pernah meninggalkan perangkat Anda. Hasil klip hilang saat halaman ditutup, jadi simpan
              unduhannya.
            </p>
          </div>

          {src && (
            <>
              <div className="clip-player">
                <video
                  ref={videoRef}
                  src={src}
                  controls
                  preload="metadata"
                  onLoadedMetadata={onLoadedMetadata}
                  playsInline
                />
              </div>

              <div style={{ display: 'grid', gap: 8 }}>
                <div className="field-inline">
                  <span>Durasi sumber</span>
                  <span className="mono tiny">{fmt(duration)}</span>
                </div>
                {dimensions && (
                  <div className="field-inline">
                    <span>Resolusi sumber (dipakai saat ekspor)</span>
                    <span className="mono tiny">
                      {dimensions.width}×{dimensions.height}
                    </span>
                  </div>
                )}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <label className="field" style={{ marginBottom: 0 }}>
                    <span>Masuk (detik)</span>
                    <input
                      className="input"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={Math.max(0, outPoint - MIN_CLIP)}
                      step={0.1}
                      value={inDraft}
                      disabled={recording}
                      onChange={(e) => updateIn(e.target.value)}
                      onBlur={() => setInDraft(fmtInput(inPoint))}
                    />
                  </label>
                  <label className="field" style={{ marginBottom: 0 }}>
                    <span>Keluar (detik)</span>
                    <input
                      className="input"
                      type="number"
                      inputMode="decimal"
                      min={Math.min(duration, inPoint + MIN_CLIP)}
                      max={duration}
                      step={0.1}
                      value={outDraft}
                      disabled={recording}
                      onChange={(e) => updateOut(e.target.value)}
                      onBlur={() => setOutDraft(fmtInput(outPoint))}
                    />
                  </label>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={markIn} disabled={recording}>
                    Tandai masuk
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={markOut} disabled={recording}>
                    Tandai keluar
                  </button>
                  <span className="tiny muted">Memakai posisi pemutar saat ini.</span>
                </div>
                <div className="field-inline">
                  <span>Durasi klip</span>
                  <span className="mono tiny">{fmt(draftLength)}</span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <button className="btn btn-primary" onClick={clip} disabled={recording || draftLength < MIN_CLIP}>
                  <Icon name="download" size={15} /> {recording ? 'Merekam…' : 'Klip & unduh (WebM)'}
                </button>
                {recording && (
                  <div style={{ flex: 1, minWidth: 120 }}>
                    <div
                      className="bar"
                      role="progressbar"
                      aria-label="Progres rekaman"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={progress}
                      style={{ height: 8 }}
                    >
                      <i style={{ width: `${progress}%` }} />
                    </div>
                    <span className="tiny muted">
                      {progress}% · biarkan tab ini tetap terbuka
                    </span>
                  </div>
                )}
              </div>

              {error && (
                <p className="tiny" role="alert" style={{ color: 'var(--signal)' }}>
                  {error}
                </p>
              )}

              {output && (
                <div className="notice" role="status">
                  <Icon name="check" size={15} />
                  <span>
                    Klip tersimpan: <strong>{OUTPUT_NAME}</strong> ({codecLabel(output.mime)} · {fmtSize(output.size)},{' '}
                    {dimensions ? `${dimensions.width}×${dimensions.height}` : 'resolusi sumber'}).{' '}
                    <a href={output.url} download={OUTPUT_NAME}>Unduh lagi</a> — tautan ini tidak berlaku setelah halaman
                    ditutup.
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </>
  )
}
