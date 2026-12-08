import { escapeHtml } from '../utils/html.js'

/** Stores original button markup while a button is in its loading state. */
const savedButtonContent = new WeakMap()

/**
 * Toggles a button's loading state: updates aria-busy, disabled, visible label
 * and CSS spinner. Restores original contents when loading ends.
 *
 * @param {HTMLButtonElement | null} button
 * @param {boolean} isLoading
 * @param {string} [loadingLabel]
 */
export function setButtonLoading(button, isLoading, loadingLabel) {
  if (!button) return

  if (isLoading) {
    if (!savedButtonContent.has(button)) {
      savedButtonContent.set(button, {
        html: button.innerHTML,
        text: button.textContent?.trim() ?? '',
      })
    }

    const original = savedButtonContent.get(button)
    const label = loadingLabel ?? original.text
    button.setAttribute('aria-busy', 'true')
    button.disabled = true
    button.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>${escapeHtml(label)}</span>`
  } else {
    button.removeAttribute('aria-busy')
    button.disabled = false
    const original = savedButtonContent.get(button)
    if (original) {
      button.innerHTML = original.html
      savedButtonContent.delete(button)
    }
  }
}
