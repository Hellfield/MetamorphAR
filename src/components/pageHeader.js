import { escapeHtml } from '../utils/html.js'
import { publicUrl } from '../utils/url.js'

/**
 * Page header with the view's main heading (h1) and optional subtitle.
 * The router focuses this h1 after navigation.
 *
 * Brand accents (brand manual, graphic elements; one per screen):
 * - `cover`: Verde suave band with the enlarged wings of the symbol and the
 *   horizontal logo at 32px (Home).
 * - `tape`: measuring tape under the title (main sections and the measuring flow).
 *
 * @param {{ title: string, subtitle?: string, cover?: boolean, tape?: boolean }} options
 * @returns {string} HTML
 */
export function pageHeader({ title, subtitle, cover = false, tape = false }) {
  const classes = ['page-header']
  if (cover) classes.push('cover')
  else if (tape) classes.push('page-header--tape')
  return `
    <header class="${classes.join(' ')}">
      ${cover ? `<img class="cover__logo" src="${escapeHtml(publicUrl('brand/silhouette-horizontal.svg'))}" alt="Silhouette" width="3080" height="740" />` : ''}
      <h1 class="page-header__title">${title}</h1>
      ${subtitle ? `<p class="page-header__subtitle">${subtitle}</p>` : ''}
    </header>
  `
}
