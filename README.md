# Viralab

Prototipe AI video automator: tempel satu tautan, dapat tiga klip pendek siap posting.
Dibangun dengan Vite + React + TypeScript, dilayani sebagai SPA oleh Cloudflare Worker
(`deploy/worker.js`) yang juga menangani Range video.

Data job, klip, dan kuota disimpan di `localStorage`; tidak ada backend.

## Menjalankan

Prasyarat: Node.js 18+ dan npm.

```bash
npm ci
npm run dev
```

Dev server berjalan di `http://localhost:3000` (bind `0.0.0.0`, port tetap).
Untuk hostname preview tambahan, set `DEV_ALLOWED_HOSTS` saat menjalankan dev server:

```bash
DEV_ALLOWED_HOSTS="preview.example.com" npm run dev
```

## Build

```bash
npm run build
```

Menjalankan `tsc -b` lalu `vite build`. Hasilnya ada di `dist/`.

Pratinjau hasil build secara lokal:

```bash
npm run preview
```

## Smoke test

```bash
npm run smoke
```

12 tes kontrak `deploy/worker.js` tanpa dependency tambahan: rute aplikasi vs 404 asli,
fallback aset, dan penanganan `Range` pada media. Tidak perlu build terlebih dahulu.

## Deploy

Deploy memakai Freebuff Sites dengan `sites-manifest.json`: entrypoint
`deploy/worker.js`, aset statis dari `dist/`, dan `spa: true`.

1. `npm run build`
2. `npm run smoke`
3. Terbitkan lewat Freebuff Sites memakai `sites-manifest.json`.

Jangan deploy sebelum build dan smoke test lolos.

## Struktur

- `src/pages/` — halaman aplikasi (Landing, Dashboard, NewJob, JobProgress, Review, Legal, NotFound)
- `src/lib/jobs.ts` — store job + klip per job
- `src/lib/quota.ts` — satu sumber angka kuota
- `deploy/worker.js` — Worker: SPA fallback, 404 asli, dan Range media
- `scripts/smoke-worker.mjs` — smoke test kontrak Worker

## Continuous integration

Setiap push dan pull request ke `main` menjalankan `npm ci`, `npm run build`, dan `npm run smoke` lewat GitHub Actions.
