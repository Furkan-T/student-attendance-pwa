import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'mask-icon.svg'],
      manifest: {
        name: 'İrfaniye Takip Sistemi',
        short_name: 'İrfaniye',
        description: 'İrfaniye Yurtları Öğrenci Takip ve Yoklama Sistemi',
        theme_color: '#020617', // Dark moda uygun koyu renk
        background_color: '#020617',
        display: 'standalone', // Tarayıcı çubuğunu gizler, tam uygulama gibi açar
        orientation: 'portrait', // Telefonu dik tutmaya zorlar
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ],
})