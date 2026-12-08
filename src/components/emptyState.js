import { icon } from './icons.js'

/**
 * Explicit empty or pending state. Used instead of fabricated data when a
 * feature is not implemented yet or there are no records.
 * @param {object} options
 * @param {string} options.title
 * @param {string} options.text
 * @param {string} [options.badge]  short status label, e.g. 'En desarrollo'
 * @param {string} [options.iconName='info']
 * @param {string} [options.action]  optional HTML for an action (link or button)
 * @returns {string} HTML
 */
export function emptyState({ title, text, badge, iconName = 'info', action = '' }) {
  return `
    <section class="empty-state">
      <span class="empty-state__icon">${icon(iconName, 32)}</span>
      ${badge ? `<span class="badge">${badge}</span>` : ''}
      <h2 class="empty-state__title">${title}</h2>
      <p class="empty-state__text">${text}</p>
      ${action}
    </section>
  `
}
