import { chipGroup, segmentedControl } from './choice.js'
import { statList } from './cards.js'
import { icon } from './icons.js'
import { notice } from './notice.js'
import { MEASUREMENTS, formatMeasurement } from '../services/anthropometry.js'
import { evolutionOf } from '../services/evolution.js'
import { escapeHtml } from '../utils/html.js'
import { formatIsoDate } from '../utils/date.js'

/** `phrase` completes "registros de peso en…". */
const PERIODS = [
  { value: 'semana', label: 'Semana', title: 'Última semana', phrase: 'la última semana' },
  { value: 'mes', label: 'Mes', title: 'Último mes', phrase: 'el último mes' },
  { value: 'trimestre', label: 'Trimestre', title: 'Últimos tres meses', phrase: 'los últimos tres meses' },
  { value: 'todo', label: 'Todo', title: 'Todo el historial', phrase: 'tu historial' },
]
const DEFAULT_PERIOD = 'mes'
const DEFAULT_MEASURE = 'weightKg'

/**
 * @typedef {import('../services/anthropometry.js').MeasurementDefinition} MeasurementDefinition
 * @typedef {import('../services/evolution.js').Evolution} Evolution
 * @typedef {import('../services/measurementRecords.js').MeasurementRecord} MeasurementRecord
 */

/**
 * Period and measurement selectors with the card they control. Call
 * `initEvolutionPanel` after inserting it.
 * @returns {string} HTML
 */
export function evolutionPanel() {
  return `
    <div class="stack" data-evolution>
      ${segmentedControl({
        name: 'progress-period',
        legend: 'Periodo',
        value: DEFAULT_PERIOD,
        options: PERIODS,
      })}
      ${chipGroup({
        name: 'progress-measure',
        legend: 'Medida',
        selected: DEFAULT_MEASURE,
        options: MEASUREMENTS.map(({ key, label }) => ({ value: key, label })),
      })}
      <!-- Persistent live region: only its content changes. -->
      <p class="visually-hidden" role="status" data-evolution-status></p>
      <section class="card progress-chart" aria-labelledby="progress-chart-title" data-evolution-card></section>
    </div>
  `
}

/**
 * Why there is no chart with fewer than two values, and where to find more.
 * @param {Pick<Evolution, 'points' | 'total'>} evolution
 * @param {string} name  of the measurement, in lower case
 * @param {string} phrase  of the period
 * @returns {string} plain text
 */
export function fewValuesText({ points, total }, name, phrase) {
  const start =
    points.length === 0
      ? `No hay registros de ${name} en ${phrase}.`
      : `Solo hay un registro de ${name} en ${phrase}.`
  const hasMore = total > points.length
  if (hasMore && total > 1) {
    return `${start} En todo tu historial hay ${total}: elige un periodo más largo para verlos.`
  }
  return `${start}${hasMore ? ' En todo tu historial hay uno.' : ''} Para ver un cambio hacen falta al menos dos.`
}

/** The same values as the chart, for whoever cannot see it or read it exactly. */
function valuesTable({ points }, { label, unit }) {
  return `
    <table class="data-table">
      <thead>
        <tr>
          <th scope="col">Fecha</th>
          <th scope="col">${escapeHtml(label)}</th>
        </tr>
      </thead>
      <tbody class="numeric">
        ${points
          .map(
            ({ recordedOn, value }) => `
              <tr>
                <th scope="row">${escapeHtml(formatIsoDate(recordedOn, 'medium'))}</th>
                <td>${formatMeasurement(value)} ${escapeHtml(unit)}</td>
              </tr>`,
          )
          .join('')}
      </tbody>
    </table>
  `
}

/**
 * Card with the chart of the chosen measurement and period, its first and last
 * values and the difference between them. With fewer than two values it says so
 * instead of drawing a trend.
 *
 * @param {HTMLElement} root  contains the markup of `evolutionPanel`
 * @returns {{ update: (records: MeasurementRecord[] | null, failed?: boolean) => void, dispose: () => void }}
 *   `update` takes the records, newest first, or null while they load or if they cannot be read
 */
export function initEvolutionPanel(root) {
  const panel = root.querySelector('[data-evolution]')
  const card = root.querySelector('[data-evolution-card]')
  const status = root.querySelector('[data-evolution-status]')

  /** @type {MeasurementRecord[] | null} */
  let records = null
  let loadFailed = false
  /** @type {typeof import('../modules/charts.js') | null} */
  let charts = null
  /** @type {{ destroy: () => void } | null} */
  let chart = null
  let isTableOpen = false
  let disposed = false

  function chosen(name) {
    return panel.querySelector(`input[name="${name}"]:checked`)?.value
  }

  function render() {
    chart?.destroy()
    chart = null
    isTableOpen = card.querySelector('details')?.open ?? isTableOpen
    const period = PERIODS.find(({ value }) => value === chosen('progress-period'))
    const measure = MEASUREMENTS.find(({ key }) => key === chosen('progress-measure'))
    const header = (meta) => `
      <div class="card__header">
        <h2 id="progress-chart-title" class="card__title">Evolución: ${escapeHtml(measure.label)}</h2>
        <p class="card__meta">${escapeHtml(meta)}</p>
      </div>
    `

    if (!records) {
      const text = loadFailed
        ? 'No se pudieron leer tus registros guardados en este navegador.'
        : 'Consultando tus registros…'
      card.innerHTML = `${header(period.title)}<p class="card__text">${escapeHtml(text)}</p>`
      return
    }

    const evolution = evolutionOf(records, measure.key, period.value)
    const { points, change } = evolution
    const name = measure.label.toLocaleLowerCase('es')
    const [first] = points
    const last = points.at(-1)
    const unit = escapeHtml(measure.unit)
    const stat = (label, { value, recordedOn }) => ({
      label,
      value,
      unit,
      note: formatIsoDate(recordedOn, 'medium'),
    })

    if (points.length < 2) {
      const text = fewValuesText(evolution, name, period.phrase)
      card.innerHTML = `
        ${header(period.title)}
        <div class="progress-chart__empty">
          ${icon('progress', 40)}
          <p class="card__text">${escapeHtml(text)}</p>
        </div>
        ${first ? statList([stat('Registro', first)]) : ''}
      `
      status.textContent = text
      return
    }

    const amount = (value) => `${formatMeasurement(value)} ${measure.unit}`
    card.innerHTML = `
      ${header(`${period.title} · ${points.length} registros`)}
      <div class="progress-chart__plot" data-evolution-plot>
        <canvas role="img" aria-label="${escapeHtml(
          `Gráfica de líneas de ${name} en ${period.phrase}. Los mismos valores están en la tabla.`,
        )}"></canvas>
      </div>
      ${statList([
        stat('Primero', first),
        stat('Último', last),
        { label: 'Cambio', value: change, unit, signed: true },
      ])}
      <details class="measure-guide"${isTableOpen ? ' open' : ''}>
        <summary class="measure-guide__summary">Ver los valores en una tabla</summary>
        ${valuesTable(evolution, measure)}
      </details>
    `
    status.textContent = `${measure.label} en ${period.phrase}: ${points.length} registros, de ${amount(first.value)} a ${amount(last.value)}.`
    draw(evolution, measure.unit)
  }

  /** Draws at once when Chart.js is already loaded, so that changing the selection does not flicker. */
  async function draw(evolution, unit) {
    const plot = card.querySelector('[data-evolution-plot]')
    const canvas = plot.querySelector('canvas')
    try {
      if (!charts) {
        const loaded = await import('../modules/charts.js')
        await loaded.loadChartFont()
        charts = loaded
      }
      if (canvas.isConnected) chart = charts.drawEvolution(canvas, evolution, unit)
    } catch (error) {
      console.error('Could not draw the evolution chart:', error)
      if (!canvas.isConnected) return
      plot.outerHTML = notice({
        tone: 'error',
        title: 'No se pudo dibujar la gráfica',
        text: 'Revisa tu conexión y recarga la página. Los valores están en la tabla.',
      })
      card.querySelector('details').open = true
    }
  }

  panel.addEventListener('change', render)
  render()

  return {
    update(next, failed = false) {
      if (disposed) return
      records = next
      loadFailed = failed
      render()
    },
    dispose() {
      disposed = true
      panel.removeEventListener('change', render)
      chart?.destroy()
      chart = null
    },
  }
}
