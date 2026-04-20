import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    open: '/login',
    proxy: {
      // All /api/* requests are forwarded to the Express backend during dev.
      // Use relative paths in axios (e.g. "/api/auth/login") — no hardcoded ports.
      '/api': {
        target: 'http://localhost:5001',
        changeOrigin: true,
      },
    },
  },
})
