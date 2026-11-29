import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base: './' so the built app also runs from a sub-path (GitHub Pages) or a local file.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 1200,
  },
})
