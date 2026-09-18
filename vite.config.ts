import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { VitePWA } from 'vite-plugin-pwa'

const DEFERRED_PRELOAD = /(firestore|useSyncStore|useCommunityStore|useSupportStore|useChatStore|useTeamStore|useBlogStore|useAdminStore)-/

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icon.svg', 'icon-maskable.svg'],
      manifest: {
        name: 'MaGY — задачі, звички та проєкти',
        short_name: 'MaGY',
        description: 'Особистий менеджер задач, звичок і проєктів.',
        theme_color: '#2C2C2C',
        background_color: '#2C2C2C',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        lang: 'uk',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: '/index.html',
      },
      devOptions: {
        enabled: true,
        type: 'module',
      },
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  build: {
    // Firestore and the cloud stores are only reachable after sign-in, but
    // Vite preloads every statically reachable chunk, putting ~157 kB gzipped
    // on the critical path of the first paint. Dropping them from the
    // modulepreload hints lets the browser fetch them when they are actually
    // imported. See docs/dev/performance-notes.md.
    modulePreload: {
      resolveDependencies: (_url, deps) =>
        deps.filter((dep) => !DEFERRED_PRELOAD.test(dep)),
    },
  },
})
