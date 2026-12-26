import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'],
      manifest: {
        name: '萱萱的星灵世界',
        short_name: '星灵世界',
        description: '面向 4 岁孩子的开放世界像素冒险：自由探索、回合制切磋、收集星灵，夜晚回家休息。',
        lang: 'zh-CN',
        start_url: './index.html',
        scope: './',
        display: 'standalone',
        orientation: 'any',
        background_color: '#0b1c23',
        theme_color: '#123b42',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,json,webmanifest,svg,ico}'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [
          {
            urlPattern: /\/assets\/bgm\/tracks\/.*\.(?:mp3|jpg)$/i,
            handler: 'CacheFirst',
            options: { cacheName: 'xx-bgm-v1', expiration: { maxEntries: 24, maxAgeSeconds: 60 * 60 * 24 * 30 } }
          }
        ]
      },
      devOptions: { enabled: false }
    })
  ],
  server: { host: '127.0.0.1', port: 5173, strictPort: false },
  preview: { host: '127.0.0.1', port: 4173, strictPort: false },
  build: { target: 'es2020', chunkSizeWarningLimit: 3000, assetsInlineLimit: 0 },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] }
});
