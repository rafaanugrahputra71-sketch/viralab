const MEDIA_PATH = /\.(mp4|m4v|webm|mov|m4a|mp3)$/i
const RANGE_HEADER = /^bytes=(\d*)-(\d*)$/
const FILE_PATH = /\.[a-z0-9]{2,5}$/i

// Rute yang benar-benar ada di src/App.tsx. Path lain harus 404, bukan 200.
const APP_ROUTES = [
  /^\/$/,
  /^\/new\/?$/,
  /^\/clip\/?$/,
  /^\/job\/[^/]+\/?$/,
  /^\/review\/[^/]+\/?$/,
  /^\/app(\/.*)?$/,
  /^\/privasi\/?$/,
  /^\/ketentuan\/?$/,
]

function isAppRoute(pathname) {
  return APP_ROUTES.some((route) => route.test(pathname))
}

function wantsHtml(request) {
  return request.method === 'GET' && (request.headers.get('accept') ?? '').includes('text/html')
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (request.method === 'GET' && MEDIA_PATH.test(url.pathname) && request.headers.has('range')) {
      const ranged = await serveRange(request, env)
      if (ranged) return ranged
    }

    // Navigasi ke rute yang tidak ada: kirim shell SPA (agar halaman 404 milik aplikasi tampil)
    // tetapi dengan status HTTP 404 yang sebenarnya.
    if (!isAppRoute(url.pathname)) {
      if (wantsHtml(request)) return serveShell(request, env, url, 404)
      // Berkas yang tidak ada tidak boleh jatuh ke fallback SPA (200 HTML).
      if (FILE_PATH.test(url.pathname)) {
        const asset = await env.ASSETS.fetch(request)
        if (asset.status === 404) return asset
        if (!(asset.headers.get('content-type') ?? '').startsWith('text/html')) return withAcceptRanges(asset)
        return new Response('404 — berkas tidak ditemukan', {
          status: 404,
          statusText: 'Not Found',
          headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
        })
      }
    }

    const response = await env.ASSETS.fetch(request)
    if (response.status !== 404) return withAcceptRanges(response)
    if (!wantsHtml(request)) return response
    return serveShell(request, env, url, 200)
  },
}

async function serveShell(request, env, url, status) {
  // '/index.html' dialihkan (307) ke '/', jadi ambil shell dari akar langsung.
  const shellUrl = new URL('/', url)
  shellUrl.search = ''
  const shell = await env.ASSETS.fetch(new Request(shellUrl, request))
  if (shell.status !== 200) return shell
  const headers = new Headers(shell.headers)
  headers.set('content-type', 'text/html; charset=utf-8')
  headers.set('cache-control', status === 404 ? 'no-store' : 'public, max-age=0, must-revalidate')
  if (status === 404) headers.set('x-robots-tag', 'noindex')
  headers.delete('content-length')
  return new Response(shell.body, {
    status,
    statusText: status === 404 ? 'Not Found' : 'OK',
    headers,
  })
}

// Aset statis dilayani utuh tanpa header Range; tambahkan penanda agar peramban
// tahu seek didukung penuh lewat jalur range di atas.
function withAcceptRanges(response) {
  const type = response.headers.get('content-type') ?? ''
  if (response.status !== 200 || !/^(video|audio)\//.test(type) || response.headers.has('accept-ranges')) {
    return response
  }
  const headers = new Headers(response.headers)
  headers.set('accept-ranges', 'bytes')
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
}

async function serveRange(request, env) {
  const match = RANGE_HEADER.exec((request.headers.get('range') ?? '').trim())
  if (!match) return null

  const asset = await env.ASSETS.fetch(request)
  if (asset.status === 206) return asset
  if (asset.status !== 200) return null
  // Fallback SPA juga membalas 200 HTML untuk path media yang tidak ada; jangan diiris.
  if (!/^(video|audio)\//.test(asset.headers.get('content-type') ?? '')) return null

  const buffer = await asset.arrayBuffer()
  const size = buffer.byteLength
  let start = match[1] === '' ? null : Number(match[1])
  let end = match[2] === '' ? null : Number(match[2])
  if (start === null && end === null) return null

  if (start === null) {
    const suffix = Math.min(end, size)
    start = size - suffix
    end = size - 1
  } else if (end === null) {
    end = size - 1
  }

  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= size) {
    return new Response(null, {
      status: 416,
      headers: { 'content-range': `bytes */${size}`, 'accept-ranges': 'bytes' },
    })
  }

  end = Math.min(end, size - 1)
  const headers = new Headers()
  headers.set('content-type', asset.headers.get('content-type') ?? 'application/octet-stream')
  headers.set('content-length', String(end - start + 1))
  headers.set('content-range', `bytes ${start}-${end}/${size}`)
  headers.set('accept-ranges', 'bytes')
  headers.set('cache-control', asset.headers.get('cache-control') ?? 'public, max-age=0, must-revalidate')
  return new Response(buffer.slice(start, end + 1), { status: 206, headers })
}
