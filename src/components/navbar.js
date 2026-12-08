import { icon } from './icons.js'

/** Main sections. Recording measurements is an action, not a tab (guide 5). */
export const NAV_ITEMS = [
  { path: '/inicio', label: 'Inicio', icon: 'home' },
  { path: '/mi-cuerpo', label: 'Mi cuerpo', icon: 'body' },
  { path: '/progreso', label: 'Progreso', icon: 'progress' },
  // Short label: "Entrenamiento" does not fit a 64px tab at 320px width.
  { path: '/entrenamiento', label: 'Entrenar', icon: 'workouts' },
  { path: '/perfil', label: 'Perfil', icon: 'profile' },
]

/**
 * Renders the persistent bottom navigation bar.
 * @param {HTMLElement} container
 * @returns {{ setActive(path: string): void, setHidden(hidden: boolean): void }}
 */
export function createNavbar(container) {
  container.innerHTML = `
    <ul class="navbar__list">
      ${NAV_ITEMS.map(
        (item) => `
        <li>
          <a class="navbar__link" href="#${item.path}" data-path="${item.path}">
            ${icon(item.icon)}
            <span class="navbar__label">${item.label}</span>
          </a>
        </li>`,
      ).join('')}
    </ul>
  `

  const links = [...container.querySelectorAll('.navbar__link')]

  return {
    setActive(path) {
      for (const link of links) {
        // A section stays active for its subroutes, e.g. /progreso/comparar.
        const itemPath = link.dataset.path
        const active = path === itemPath || path.startsWith(`${itemPath}/`)
        if (active) link.setAttribute('aria-current', 'page')
        else link.removeAttribute('aria-current')
      }
    },
    setHidden(hidden) {
      container.hidden = Boolean(hidden)
    },
  }
}
