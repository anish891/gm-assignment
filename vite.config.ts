import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// MapLibre v6 starts its worker with new URL('./maplibre-gl-worker.mjs', import.meta.url).
// Vite's dependency pre-bundling breaks that relative URL, so it's excluded here.
export default defineConfig({
  plugins: [react()],
  optimizeDeps: { exclude: ['maplibre-gl'] },
})
