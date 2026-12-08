import { icon } from './icons.js'
import { escapeHtml } from '../utils/html.js'

/**
 * Native checkbox or radio group styled as selectable pill chips.
 * @param {object} options
 * @param {string} options.name
 * @param {string} [options.legend]
 * @param {{ value: string, label: string, disabled?: boolean }[]} options.options
 * @param {boolean} [options.multiple=false]
 * @param {string | string[]} [options.selected=[]]
 * @param {boolean} [options.hideLegend=false]
 * @returns {string} HTML
 */
export function chipGroup({
  name,
  legend,
  options = [],
  multiple = false,
  selected = [],
  hideLegend = false,
}) {
  const safeName = escapeHtml(name)
  const inputType = multiple ? 'checkbox' : 'radio'
  const selectedValues = Array.isArray(selected)
    ? selected.map(String)
    : selected !== null && selected !== undefined
      ? [String(selected)]
      : []
  const selectedSet = new Set(selectedValues)

  return `
    <fieldset class="chip-group">
      ${legend ? `<legend class="chip-group__legend${hideLegend ? ' visually-hidden' : ''}">${escapeHtml(legend)}</legend>` : ''}
      <div class="chip-group__list">
        ${options
          .map((option) => {
            const isChecked = selectedSet.has(String(option.value))
            return `
              <label class="chip">
                <input
                  class="chip__input visually-hidden"
                  type="${inputType}"
                  name="${safeName}"
                  value="${escapeHtml(option.value)}"
                  ${isChecked ? 'checked' : ''}
                  ${option.disabled ? 'disabled' : ''}
                />
                <span class="chip__surface">
                  <span class="chip__icon" aria-hidden="true">${icon('check', 16)}</span>
                  <span class="chip__label">${escapeHtml(option.label)}</span>
                </span>
              </label>
            `
          })
          .join('')}
      </div>
    </fieldset>
  `
}

/**
 * Native radio group styled as a single-row segmented control.
 * @param {object} options
 * @param {string} options.name
 * @param {string} [options.legend]
 * @param {{ value: string, label: string, disabled?: boolean, iconName?: string }[]} options.options
 * @param {string} [options.value]
 * @param {boolean} [options.hideLegend=false]
 * @returns {string} HTML
 */
export function segmentedControl({
  name,
  legend,
  options = [],
  value,
  hideLegend = false,
}) {
  const safeName = escapeHtml(name)
  const selectedValue = value !== null && value !== undefined ? String(value) : null

  return `
    <fieldset class="segmented">
      ${legend ? `<legend class="segmented__legend${hideLegend ? ' visually-hidden' : ''}">${escapeHtml(legend)}</legend>` : ''}
      <div class="segmented__track">
        ${options
          .map((option) => {
            const isChecked = selectedValue !== null && String(option.value) === selectedValue
            return `
              <label class="segmented__option">
                <input
                  class="segmented__input visually-hidden"
                  type="radio"
                  name="${safeName}"
                  value="${escapeHtml(option.value)}"
                  ${isChecked ? 'checked' : ''}
                  ${option.disabled ? 'disabled' : ''}
                />
                <span class="segmented__surface">
                  ${option.iconName ? `<span class="segmented__icon" aria-hidden="true">${icon(option.iconName, 18)}</span>` : ''}
                  <span class="segmented__label">${escapeHtml(option.label)}</span>
                </span>
              </label>
            `
          })
          .join('')}
      </div>
    </fieldset>
  `
}
