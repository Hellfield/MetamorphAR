import { icon } from './icons.js'
import { escapeHtml } from '../utils/html.js'

const TONE_ICONS = {
  info: 'info',
  success: 'check',
  warning: 'alert',
  error: 'alert',
}

/**
 * Inline status notice with icon, optional title and message.
 * Pass `live: true` only for messages inserted dynamically after user actions.
 *
 * @param {object} options
 * @param {'info' | 'success' | 'warning' | 'error'} [options.tone='info']
 * @param {string} [options.title]
 * @param {string} options.text
 * @param {boolean} [options.live=false]
 * @returns {string} HTML
 */
export function notice({ tone = 'info', title, text, live = false }) {
  const safeTone = Object.hasOwn(TONE_ICONS, tone) ? tone : 'info'
  const roleAttr = live ? (safeTone === 'error' ? ' role="alert"' : ' role="status"') : ''

  return `
    <div class="notice notice--${safeTone}"${roleAttr}>
      <span class="notice__icon" aria-hidden="true">${icon(TONE_ICONS[safeTone], 20)}</span>
      <div class="notice__body">
        ${title ? `<p class="notice__title">${escapeHtml(title)}</p>` : ''}
        ${text ? `<p class="notice__text">${escapeHtml(text)}</p>` : ''}
      </div>
    </div>
  `
}
