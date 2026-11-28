#!/usr/bin/env node
// Smoke test tanpa dependency untuk kontrak deploy/worker.js:
// rute aplikasi vs 404 asli, fallback aset, dan penanganan Range pada media.
// Jalankan dengan `npm run smoke` (Node 18+).
import assert from 'node:assert/strict'
import worker from '../deploy/worker.js'

const SHELL = '<!doctype html><html lang="id"><title>Viralab</title><main id="root"></main></html>'
const MP4 = new Uint8Array(1024).map((_, index) => index % 251)

// Tiruan env.ASSETS: seperti aset statis SPA, navigasi HTML tak dikenal dibalas shell 200,
// sedangkan permintaan non-HTML mendapat 404.
const ASSETS = new Map([
  ['/', ['text/html; charset=utf-8', SHELL]],
  ['/assets/app.js', ['text/javascript; charset=utf-8', 'console.log("viralab")']],
  ['/data.json', ['application/json; charset=utf-8', '{"ok":true}']],
  ['/clips/clip-1.mp4', ['video/mp4', MP4]],
])

const env = {
  ASSETS: {
    async fetch(request) {
      const asset = ASSETS.get(new URL(request.url).pathname)
      if (!asset) {
        const wantsHtml = (request.headers.get('accept') ?? '').includes('text/html')
        return new Response(wantsHtml ? SHELL : 'Not Found', {
          status: wantsHtml ? 200 : 404,
          headers: { 'content-type': wantsHtml ? 'text/html; charset=utf-8' : 'text/plain; charset=utf-8' },
        })
      }
      return new Response(asset[1], { status: 200, headers: { 'content-type': asset[0] } })
    },
  },
}

const ORIGIN = 'https://viralab.test'
const HTML = { accept: 'text/html,application/xhtml+xml' }
const get = (path, init = {}) => new Request(`${ORIGIN}${path}`, init)
const send = (path, init) => worker.fetch(get(path, init), env)

const tests = []
const test = (name, fn) => tests.push([name, fn])

test('GET / mengirim shell 200', async () => {
  const res = await send('/', { headers: HTML })
  assert.equal(res.status, 200)
  assert.match(res.headers.get('content-type') ?? '', /^text\/html/)
  assert.match(await res.text(), /Viralab/)
})

test('rute aplikasi /app/billing mengirim shell 200', async () => {
  const res = await send('/app/billing', { headers: HTML })
  assert.equal(res.status, 200)
  assert.match(res.headers.get('content-type') ?? '', /^text\/html/)
})

test('rute aplikasi /job/:id dan /review/:id tetap 200', async () => {
  for (const path of ['/job/vlb-9f1', '/review/vlb-9f1']) {
    const res = await send(path, { headers: HTML })
    assert.equal(res.status, 200, path)
  }
})

test('rute tak dikenal dengan Accept HTML menjadi 404 shell SPA', async () => {
  const res = await send('/tidak-ada', { headers: HTML })
  assert.equal(res.status, 404)
  assert.equal(res.headers.get('x-robots-tag'), 'noindex')
  assert.match(res.headers.get('content-type') ?? '', /^text\/html/)
})

test('rute tak dikenal tanpa Accept HTML tidak jatuh ke 200', async () => {
  const res = await send('/tidak-ada')
  assert.equal(res.status, 404)
})

test('berkas statis yang tidak ada menjadi 404 teks, bukan HTML 200', async () => {
  const res = await send('/assets/hilang.js')
  assert.equal(res.status, 404)
  assert.match(res.headers.get('content-type') ?? '', /^text\/plain/)
})

test('aset yang ada dilayani 200', async () => {
  const res = await send('/assets/app.js')
  assert.equal(res.status, 200)
  assert.match(res.headers.get('content-type') ?? '', /javascript/)
})

test('Range bytes=0-9 pada video menjadi 206', async () => {
  const res = await send('/clips/clip-1.mp4', { headers: { range: 'bytes=0-9' } })
  assert.equal(res.status, 206)
  assert.equal(res.headers.get('content-range'), `bytes 0-9/${MP4.length}`)
  assert.equal(res.headers.get('content-length'), '10')
  assert.equal(res.headers.get('accept-ranges'), 'bytes')
  assert.equal((await res.arrayBuffer()).byteLength, 10)
})

test('Range suffix bytes=-16 mengambil ekor berkas', async () => {
  const res = await send('/clips/clip-1.mp4', { headers: { range: 'bytes=-16' } })
  assert.equal(res.status, 206)
  assert.equal(res.headers.get('content-range'), `bytes ${MP4.length - 16}-${MP4.length - 1}/${MP4.length}`)
})

test('Range di luar ukuran berkas menjadi 416', async () => {
  const res = await send('/clips/clip-1.mp4', { headers: { range: 'bytes=2048-' } })
  assert.equal(res.status, 416)
  assert.equal(res.headers.get('content-range'), `bytes */${MP4.length}`)
})

test('Range pada non-media tidak diiris', async () => {
  const res = await send('/data.json', { headers: { range: 'bytes=0-3' } })
  assert.equal(res.status, 200)
  assert.equal(res.headers.get('content-range'), null)
  assert.equal(await res.text(), '{"ok":true}')
})

test('Range pada media yang tidak ada tidak mengiris fallback HTML', async () => {
  const res = await send('/clips/hilang.mp4', { headers: { range: 'bytes=0-9' } })
  assert.notEqual(res.status, 206)
  assert.equal(res.headers.get('content-range'), null)
})

let failed = 0
for (const [name, fn] of tests) {
  try {
    await fn()
    console.log(`ok   ${name}`)
  } catch (error) {
    failed += 1
    console.error(`FAIL ${name}`)
    console.error(String(error?.message ?? error).replace(/^/gm, '     '))
  }
}

if (failed > 0) {
  console.error(`\n${failed} dari ${tests.length} smoke test gagal.`)
  process.exit(1)
}
console.log(`\n${tests.length} smoke test worker lolos.`)
