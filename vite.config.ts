import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// MapLibre v6 starts its worker with new URL('./maplibre-gl-worker.mjs', import.meta.url).
// Vite's dependency pre-bundling breaks that relative URL, so it's excluded here.
export default defineConfig({
  plugins: [react()],
  optimizeDeps: { exclude: ['maplibre-gl'] },
  build: {
    // MapLibre alone is ~1 MB minified (296 kB gzipped); warn only above that.
    chunkSizeWarningLimit: 1100,
    rolldownOptions: {
      output: {
        // The two big libraries in their own chunks: parallel download, cached across deploys.
        codeSplitting: {
          groups: [
            { name: 'maplibre', test: /node_modules[\\/]maplibre-gl/ },
            { name: 'three', test: /node_modules[\\/]three/ },
          ],
        },
      },
    },
  },
})
