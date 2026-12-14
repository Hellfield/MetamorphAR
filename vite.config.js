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
    // Three.js (~670 kB minified, ~170 kB gzip) is its own chunk, loaded only
    // when the 3D viewer opens, so it does not slow down the first screen.
    chunkSizeWarningLimit: 700,
  },
})
