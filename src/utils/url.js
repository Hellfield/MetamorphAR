/**
 * Builds a URL for a file in public/ that keeps working when the app is
 * deployed under a subdirectory (GitHub Pages sets BASE_PATH=/MetamorphAR/).
 *
 * @param {string} relativePath  path inside public/, e.g. 'brand/logo.svg'
 * @returns {string}
 */
export function publicUrl(relativePath) {
  const rawBase = import.meta.env.BASE_URL ?? '/'
  const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`
  return `${normalizedBase}${relativePath.replace(/^\/+/, '')}`
}
