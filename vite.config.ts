import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Hostname preview Cloud berubah tiap sesi, jadi daftar host tambahan diberikan
// lewat env saat server dijalankan, contoh:
//   DEV_ALLOWED_HOSTS="host-a.example,host-b.example" npm run dev
// Hanya dibaca server dev; `vite preview` mewarisinya, build tidak memakainya.
// Host `localhost`, `*.localhost`, dan semua alamat IPv4 memang sudah diterima Vite.
const envHosts = (process.env.DEV_ALLOWED_HOSTS ?? '')
  .split(',')
  .map((host) => host.trim())
  .filter(Boolean)

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts: envHosts,
  },
})
