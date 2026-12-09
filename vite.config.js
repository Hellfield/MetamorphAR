import { defineConfig } from 'vite'

/*
 * Base public path. Locally (npm run dev / build / preview) the app is served
 * from '/'. The GitHub Pages workflow sets BASE_PATH='/MetamorphAR/' because
 * the site lives under https://hellfield.github.io/MetamorphAR/.
 * Hash routing (#/...) needs no server rewrites under any base.
 */
export default defineConfig({
  base: process.env.BASE_PATH || '/',
})
