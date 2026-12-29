import { defineConfig } from 'vite'

/*
 * Base public path. Locally (npm run dev / build / preview) the app is served
 * from '/'. The GitHub Pages workflow sets BASE_PATH='/MetamorphAR/' because
 * the site lives under https://hellfield.github.io/MetamorphAR/.
 * Hash routing (#/...) needs no server rewrites under any base.
 */
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  build: {
    // Three.js (~650 kB minified, ~165 kB gzip) is its own chunk, loaded only
    // to draw an avatar: in Mi cuerpo, and in Home once there are measurements.
    chunkSizeWarningLimit: 700,
  },
})
