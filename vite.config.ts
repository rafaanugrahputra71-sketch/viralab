import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Hostname preview Cloud berubah tiap sesi; selain daftar ini, Vite juga membaca
// __VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS dari lingkungan.
const allowedHosts = [
  'pv-c613aec33ab7-a37l-c55f343f-8825-4730-9776-2f386923e706.freebuff.site',
  'wkxokdffq6-3000.agent37.app',
  'localhost',
  '127.0.0.1',
]

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts,
  },
})
