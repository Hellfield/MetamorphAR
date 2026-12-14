import {
  MEASUREMENT_GROUPS,
  MEASUREMENTS,
  formatMeasurement,
  todayIsoDate,
  validateMeasurement,
  validateMeasurementDate,
} from '../services/anthropometry.js'
import { formField, setFieldError } from './formField.js'
import { escapeHtml } from '../utils/html.js'
import { formatIsoDate } from '../utils/date.js'

/** Hint shown until the previous values have been read from storage. */
const PREVIOUS_PENDING_HINT = 'Anterior: consultando…'

const MEASUREMENTS_BY_KEY = new Map(
  MEASUREMENTS.map((definition) => [definition.key, definition]),
)

/**
 * Renders the measurement date field and grouped anthropometric inputs with
 * collapsible how-to-measure guides.
 *
 * Empty fields represent "not measured on this date" and are never prefilled
 * with 0 or fabricated previous values. Each field's hint shows the previous
 * recorded value once `setPreviousHints` has been called.
 *
 * @param {{ draft?: { date?: string, values?: Record<string, string> } | null }} [options]
 * @returns {string} HTML
 */
export function measurementFields({ draft = null } = {}) {
  const dateField = `
    <div class="card">
      ${formField({
        id: 'm-date',
        name: 'date',
        label: 'Fecha de la medición',
        type: 'date',
        value: draft?.date ?? todayIsoDate(),
        required: true,
      })}
    </div>
  `

  const groups = MEASUREMENT_GROUPS.map((group) => {
    const items = group.measurements
      .map(({ key, label, unit, howTo, source }) => {
        const lowerLabel = label.toLocaleLowerCase('es')
        return `
          <div class="measure-item">
            ${formField({
              id: `m-${key}`,
              name: key,
              label,
              type: 'decimal',
              unit,
              hint: PREVIOUS_PENDING_HINT,
              value: draft?.values?.[key] ?? '',
            })}
            <details class="measure-guide">
              <summary class="measure-guide__summary">Cómo medir: ${escapeHtml(lowerLabel)}</summary>
              <p>${escapeHtml(howTo)}</p>
              <p class="measure-guide__source">${escapeHtml(source)}</p>
            </details>
          </div>
        `
      })
      .join('')

    return `
      <fieldset class="card measure-group">
        <legend class="measure-group__legend">${escapeHtml(group.label)}</legend>
        ${items}
      </fieldset>
    `
  }).join('')

  return `${dateField}${groups}`
}

/**
 * Sets dynamic constraints on rendered measurement fields (e.g. max date = today).
 * @param {HTMLFormElement | null} form
 */
export function initMeasurementFields(form) {
  const dateInput = form?.querySelector('#m-date')
  if (dateInput) {
    dateInput.setAttribute('max', todayIsoDate())
  }
}

/**
 * Reads the raw text values currently entered in the measurement form.
 * @param {HTMLFormElement | null} form
 * @returns {{ date: string, values: Record<string, string> }}
 */
export function readMeasurementFields(form) {
  const dateInput = form?.querySelector('[name="date"]')
  /** @type {Record<string, string>} */
  const values = {}

  for (const { key } of MEASUREMENTS) {
    const input = form?.querySelector(`[name="${key}"]`)
    values[key] = input?.value ?? ''
  }

  return {
    date: dateInput?.value ?? '',
    values,
  }
}

/**
 * Displays validation errors for the date and every measurement field, clearing
 * fields that have no error. Returns the first invalid input in DOM order.
 *
 * @param {HTMLFormElement | null} form
 * @param {Record<string, string | undefined>} errors
 * @returns {HTMLElement | null}
 */
export function showMeasurementErrors(form, errors = {}) {
  if (!form) return null

  let firstInvalid = null
  const keys = ['date', ...MEASUREMENTS.map(({ key }) => key)]

  for (const key of keys) {
    const input = form.querySelector(`[name="${key}"]`)
    const message = errors?.[key] ?? null
    setFieldError(input?.closest('.field') ?? null, message)
    if (message && input && !firstInvalid) {
      firstInvalid = input
    }
  }

  return firstInvalid
}

/**
 * Clears an existing field error as soon as the user fixes its value.
 * Never adds new errors while typing.
 *
 * @param {HTMLFormElement | null} form
 * @returns {() => void} cleanup function
 */
export function bindLiveErrorClearing(form) {
  if (!form) return () => {}

  function handleFieldChange(event) {
    const target = event.target
    if (!(target instanceof HTMLInputElement)) return

    const field = target.closest('.field')
    if (!field?.classList.contains('field--error')) return

    if (target.name === 'date') {
      if (!validateMeasurementDate(target.value)) {
        setFieldError(field, null)
      }
      return
    }

    const definition = MEASUREMENTS_BY_KEY.get(target.name)
    if (!definition) return

    const { error } = validateMeasurement(definition, target.value)
    if (!error) {
      setFieldError(field, null)
    }
  }

  form.addEventListener('input', handleFieldChange)
  form.addEventListener('change', handleFieldChange)

  return () => {
    form.removeEventListener('input', handleFieldChange)
    form.removeEventListener('change', handleFieldChange)
  }
}

/**
 * Text of the "previous value" hint for one measurement.
 * @param {import('../services/anthropometry.js').MeasurementDefinition} definition
 * @param {{ value: number, recordedOn: string } | null | undefined} previous
 * @returns {string}
 */
export function previousHint({ unit }, previous) {
  if (!previous) return 'Anterior: sin registro'
  return `Anterior: ${formatMeasurement(previous.value)} ${unit} (${formatIsoDate(previous.recordedOn, 'medium')})`
}

/**
 * Replaces the pending hints with the previous recorded value of each
 * measurement, or "sin registro". Pass null when storage could not be read.
 *
 * @param {HTMLFormElement | null} form
 * @param {Record<string, { value: number, recordedOn: string } | null> | null} previousByKey
 */
export function setPreviousHints(form, previousByKey) {
  for (const definition of MEASUREMENTS) {
    const hint = form?.querySelector(`#m-${definition.key}-hint`)
    if (!hint) continue
    hint.textContent = previousByKey
      ? previousHint(definition, previousByKey[definition.key])
      : 'Anterior: no disponible'
  }
}

/**
 * Raw form text for a stored value (Spanish decimal comma), so an edited
 * record shows and validates exactly like typed input.
 * @param {number | null} value
 * @returns {string}
 */
export function valueToFieldText(value) {
  return value === null ? '' : String(value).replace('.', ',')
}
