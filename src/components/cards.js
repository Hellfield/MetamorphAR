import { icon } from './icons.js'
import { escapeHtml } from '../utils/html.js'

const numberFormat = new Intl.NumberFormat('es', { maximumFractionDigits: 1 })
const signedNumberFormat = new Intl.NumberFormat('es', {
  maximumFractionDigits: 1,
  signDisplay: 'exceptZero',
})

/**
 * Group of measurement values as a description list.
 * Missing values (null/undefined) are shown as "Sin registro", never as 0.
 * `note` is optional plain text under the value, e.g. the date of an older
 * record the value comes from (escaped here).
 * `signed: true` shows the sign of a difference (+1,2 / −0,5).
 * @param {{ label: string, value: number | null | undefined, unit: string, note?: string, signed?: boolean }[]} items
 * @returns {string} HTML
 */
export function statList(items) {
  return `
    <dl class="stat-list">
      ${items
        .map(({ label, value, unit, note, signed = false }) => {
          const hasValue = typeof value === 'number' && Number.isFinite(value)
          return `
          <div class="stat">
            <dt class="stat__label">${label}</dt>
            <dd class="stat__value numeric">
              ${
                hasValue
                  ? `${(signed ? signedNumberFormat : numberFormat).format(value)}<span class="stat__unit"> ${unit}</span>`
                  : `<span class="stat__empty-mark" aria-hidden="true">—</span><span class="stat__empty">Sin registro</span>`
              }
              ${hasValue && note ? `<span class="stat__note">${escapeHtml(note)}</span>` : ''}
            </dd>
          </div>`
        })
        .join('')}
    </dl>
  `
}

/**
 * Shortcut card: the whole card is one link.
 * @param {object} options
 * @param {string} options.href
 * @param {string} options.iconName
 * @param {string} options.title
 * @param {string} options.text
 * @param {'default' | 'primary' | 'ar'} [options.tone='default']
 * @returns {string} HTML
 */
export function shortcutCard({ href, iconName, title, text, tone = 'default' }) {
  return `
    <a class="shortcut shortcut--${tone}" href="${href}">
      <span class="shortcut__icon">${icon(iconName)}</span>
      <span class="shortcut__title">${title}</span>
      <span class="shortcut__text">${text}</span>
    </a>
  `
}
