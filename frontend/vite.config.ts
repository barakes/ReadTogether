import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // In development the server runs on your computer: calls to /api are passed on to it, so there's no CORS to set up.
  server: { proxy: { '/api': 'http://localhost:8080' } },
})
