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

/**
 * Reads a query parameter from the hash route, e.g. `id` from
 * `#/medidas/editar?id=abc`. The router ignores the query when matching.
 * @param {string} name
 * @returns {string | null}
 */
export function hashParam(name) {
  const queryStart = window.location.hash.indexOf('?')
  if (queryStart === -1) return null
  return new URLSearchParams(window.location.hash.slice(queryStart + 1)).get(name)
}
