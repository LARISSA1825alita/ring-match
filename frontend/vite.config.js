import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// En desarrollo, /api se reenvía al backend de Spring Boot (mismo origen, sin CORS).
export default defineConfig({
  // En GitHub Pages la app vive en /<repo>/ (VITE_BASE la define el workflow).
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 700, target: 'es2022' },
  server: {
    port: 5173,
    proxy: {
      '/api': { target: process.env.VITE_API_TARGET || 'http://localhost:8080', changeOrigin: true },
    },
  },
})
