import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  plugins: [react()],
  root: 'src',
  publicDir: false,
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
  resolve: {
    alias: {
      '@contracts': path.resolve('./build/contracts'),
    },
  },
  // Point Vite to the postcss config inside config/ since it no longer sits in the project root
  css: {
    postcss: path.resolve(__dirname, 'postcss.config.js'),
  },
})
