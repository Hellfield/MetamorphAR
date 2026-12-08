/**
 * Minimal hash-based router.
 *
 * Hash routing keeps the app working on static hosting (GitHub Pages, Capacitor)
 * without server rewrites. Browser back/forward work through the native
 * `hashchange` event.
 *
 * A view is an object: { title: string, layout?: 'fullscreen', render(container): (() => void) | void }.
 * `render` may return a cleanup function, called before the next view renders,
 * to release listeners, timers, canvases, charts or AR sessions.
 */

/**
 * @param {object} options
 * @param {Record<string, {title: string, layout?: string, render: Function}>} options.routes  path -> view, e.g. '/inicio'
 * @param {string} options.defaultPath  path used when the hash is empty, e.g. '/inicio'
 * @param {{title: string, layout?: string, render: Function}} options.notFound  view for unknown paths
 * @param {HTMLElement} options.outlet  element where views render
 * @param {string} options.appName  suffix for document.title
 * @param {(path: string) => string | null} [options.guard]  optional redirect hook run before
 *   route matching; return a target path to redirect via location.replace, or null to continue
 * @param {(path: string, matched: boolean, view: {title: string, layout?: string, render: Function}) => void} [options.onChange]  called after each
 *   navigation; `matched` is false when the not-found view was rendered, `view` is the rendered view
 */
export function createRouter({ routes, defaultPath, notFound, outlet, appName, guard, onChange }) {
  let cleanup = null
  let isFirstRender = true

  function currentPath() {
    // '#/inicio?x=1' -> '/inicio'
    const raw = window.location.hash.slice(1).split('?')[0]
    return raw || ''
  }

  function render() {
    const path = currentPath()

    if (!path) {
      // Replace instead of push so "back" doesn't return to an empty hash.
      window.location.replace(`#${defaultPath}`)
      return
    }

    if (typeof guard === 'function') {
      const target = guard(path)
      if (target && target !== path) {
        window.location.replace(`#${target}`)
        return
      }
    }

    const matched = Object.hasOwn(routes, path)
    const view = matched ? routes[path] : notFound

    if (typeof cleanup === 'function') cleanup()
    cleanup = null

    outlet.replaceChildren()
    cleanup = view.render(outlet) ?? null

    document.title = view.title ? `${view.title} · ${appName}` : appName

    if (!isFirstRender) {
      // Announce the new view: move focus to its main heading and reset scroll.
      window.scrollTo(0, 0)
      const heading = outlet.querySelector('h1')
      if (heading) {
        heading.setAttribute('tabindex', '-1')
        heading.focus({ preventScroll: true })
      }
    }
    isFirstRender = false

    onChange?.(path, matched, view)
  }

  return {
    start() {
      window.addEventListener('hashchange', render)
      render()
    },
    stop() {
      window.removeEventListener('hashchange', render)
      if (typeof cleanup === 'function') cleanup()
      cleanup = null
    },
  }
}
