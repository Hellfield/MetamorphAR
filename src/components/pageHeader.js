/**
 * Page header with the view's main heading (h1) and optional subtitle.
 * The router focuses this h1 after navigation.
 * @param {{ title: string, subtitle?: string }} options
 * @returns {string} HTML
 */
export function pageHeader({ title, subtitle }) {
  return `
    <header class="page-header">
      <h1 class="page-header__title">${title}</h1>
      ${subtitle ? `<p class="page-header__subtitle">${subtitle}</p>` : ''}
    </header>
  `
}
