import { icon } from './icons.js'
import { escapeHtml } from '../utils/html.js'

const DECIMAL_PATTERN = /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/

/**
 * Accessible form field with label, optional unit suffix, hint and error slot.
 * For decimal inputs, renders a text input with inputmode="decimal" so Spanish
 * users can enter commas or dots.
 *
 * @param {object} options
 * @param {string} options.id
 * @param {string} [options.name]
 * @param {string} options.label
 * @param {'text' | 'decimal'} [options.type='text']
 * @param {string} [options.unit]
 * @param {string} [options.hint]
 * @param {string | number} [options.value]
 * @param {string | null} [options.error]
 * @param {boolean} [options.required=false]
 * @param {string} [options.autocomplete]
 * @returns {string} HTML
 */
export function formField({
  id,
  name,
  label,
  type = 'text',
  unit,
  hint,
  value = '',
  error = null,
  required = false,
  autocomplete,
}) {
  const safeId = escapeHtml(id)
  const safeName = escapeHtml(name ?? id)
  const hintId = hint ? `${safeId}-hint` : ''
  const errorId = `${safeId}-error`
  const describedBy = [hintId, errorId].filter(Boolean).join(' ')
  const errorText = typeof error === 'string' ? error.trim() : ''
  const hasError = errorText.length > 0
  const isDecimal = type === 'decimal'
  const inputType = isDecimal ? 'text' : escapeHtml(type)

  return `
    <div class="field${hasError ? ' field--error' : ''}">
      <label class="field__label" for="${safeId}">
        <span>${escapeHtml(label)}</span>${unit ? `<span class="visually-hidden"> (${escapeHtml(unit)})</span>` : ''}${required ? '<span class="field__required"> (obligatorio)</span>' : ''}
      </label>
      <div class="field__control">
        <input
          class="field__input${isDecimal ? ' numeric' : ''}"
          id="${safeId}"
          name="${safeName}"
          type="${inputType}"
          ${isDecimal ? 'inputmode="decimal"' : ''}
          value="${escapeHtml(value)}"
          aria-describedby="${describedBy}"
          ${hasError ? 'aria-invalid="true"' : ''}
          ${required ? 'required' : ''}
          ${autocomplete ? `autocomplete="${escapeHtml(autocomplete)}"` : ''}
        />
        ${unit ? `<span class="field__unit" aria-hidden="true">${escapeHtml(unit)}</span>` : ''}
      </div>
      ${hint ? `<p class="field__hint" id="${hintId}">${escapeHtml(hint)}</p>` : ''}
      <p class="field__error" id="${errorId}" aria-live="polite"${hasError ? '' : ' hidden'}>
        ${hasError ? `${icon('alert', 18)}<span>${escapeHtml(errorText)}</span>` : ''}
      </p>
    </div>
  `
}

/**
 * Parses a decimal string accepting either comma or dot as separator.
 * Returns null for empty or invalid input (never 0 for empty).
 * @param {string} text
 * @returns {number | null}
 */
export function parseDecimal(text) {
  if (typeof text !== 'string') return null
  const trimmed = text.trim()
  if (!trimmed || !DECIMAL_PATTERN.test(trimmed)) return null

  const normalized = trimmed.replace(',', '.')
  const num = Number(normalized)
  if (!Number.isFinite(num)) return null
  return Object.is(num, -0) ? 0 : num
}

/**
 * Updates a rendered `.field` element's error state, aria-invalid and message slot.
 * @param {HTMLElement | null} fieldElement
 * @param {string | null | undefined} message
 */
export function setFieldError(fieldElement, message) {
  if (!fieldElement) return

  const input = fieldElement.querySelector('.field__input')
  const errorSlot = fieldElement.querySelector('.field__error')
  const text = typeof message === 'string' ? message.trim() : ''

  if (text) {
    fieldElement.classList.add('field--error')
    input?.setAttribute('aria-invalid', 'true')
    if (errorSlot) {
      errorSlot.hidden = false
      errorSlot.innerHTML = `${icon('alert', 18)}<span>${escapeHtml(text)}</span>`
    }
  } else {
    fieldElement.classList.remove('field--error')
    input?.removeAttribute('aria-invalid')
    if (errorSlot) {
      errorSlot.hidden = true
      errorSlot.textContent = ''
    }
  }
}
