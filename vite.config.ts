import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Hostname preview Cloud berubah tiap sesi, jadi tidak ada yang ditulis di file ini.
// Beri daftar host lewat env saat menjalankan server:
//   VITE_ALLOWED_HOSTS="host-a.example,host-b.example" npm run dev
// Vite juga sudah membaca __VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS dari lingkungan.
const envHosts = (process.env.VITE_ALLOWED_HOSTS ?? '')
  .split(',')
  .map((host) => host.trim())
  .filter(Boolean)

const allowedHosts = [...envHosts, 'localhost', '127.0.0.1']

export default defineConfig(({ command }) => ({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    // Hanya relevan untuk `vite dev`; build tidak memakai daftar ini.
    ...(command === 'serve' ? { allowedHosts } : {}),
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts,
  },
}))
