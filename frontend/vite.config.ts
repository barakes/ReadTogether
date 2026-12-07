import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // Installable on a tablet or phone ("Add to home screen"), and it works without internet:
    // the page, the fonts and every sound are kept on the device. Practices done offline are sent later (api.ts).
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'קוראים ביחד',
        short_name: 'קוראים ביחד',
        description: 'תרגול קריאה קצר ורגוע לילדים עד כיתה ג׳, עם הורה שיושב לידם.',
        lang: 'he',
        dir: 'rtl',
        start_url: '/',
        display: 'standalone',
        background_color: '#e4f0d4',
        theme_color: '#2f7a4b',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,mp3}'],
        // The server's answers are never kept: they must be fresh, and they belong to one signed-in parent.
        // The privacy page is a page of its own, not the app.
        navigateFallbackDenylist: [/^\/api\//, /^\/privacy\.html$/],
      },
    }),
  ],
  // In development the server runs on your computer: calls to /api are passed on to it, so there's no CORS to set up.
  server: { proxy: { '/api': 'http://localhost:8080' } },
})
