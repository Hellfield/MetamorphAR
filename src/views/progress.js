import { pageHeader } from '../components/pageHeader.js'
import { tabs, initTabs } from '../components/tabs.js'
import { segmentedControl, chipGroup } from '../components/choice.js'
import { statList } from '../components/cards.js'
import { emptyState } from '../components/emptyState.js'
import { notice } from '../components/notice.js'
import { icon } from '../components/icons.js'
import { MEASUREMENTS, todayIsoDate } from '../services/anthropometry.js'
import { listRecords, deleteRecord } from '../services/measurementRecords.js'
import { escapeHtml } from '../utils/html.js'
import { formatIsoDate } from '../utils/date.js'
import { hashParam } from '../utils/url.js'

const PERIOD_OPTIONS = [
  { value: 'semana', label: 'Semana' },
  { value: 'mes', label: 'Mes' },
  { value: 'trimestre', label: 'Trimestre' },
  { value: 'todo', label: 'Todo' },
]

const PERIOD_LABELS = {
  semana: 'Última semana',
  mes: 'Último mes',
  trimestre: 'Últimos tres meses',
  todo: 'Todo el historial',
}

const PERIOD_PHRASES = {
  semana: 'la última semana',
  mes: 'el último mes',
  trimestre: 'los últimos tres meses',
  todo: 'tu historial',
}

const DEFAULT_PERIOD = 'mes'
const MEASUREMENTS_BY_KEY = new Map(MEASUREMENTS.map((item) => [item.key, item]))
const DEFAULT_MEASURE = MEASUREMENTS_BY_KEY.get('weightKg') ?? MEASUREMENTS[0]
const TAB_IDS = ['evolucion', 'historial', 'comparar']
const listFormat = new Intl.ListFormat('es', { style: 'long', type: 'conjunction' })

/**
 * @typedef {import('../services/measurementRecords.js').MeasurementRecord} MeasurementRecord
 */

/**
 * First calendar day (YYYY-MM-DD) included in a period, counting back from
 * today in local time; null for the whole history. Month arithmetic uses the
 * Date constructor, which rolls over short months (e.g. 31 March − 1 month →
 * 3 March), an acceptable approximation for a filter.
 *
 * @param {keyof typeof PERIOD_LABELS} period
 * @param {Date} [now]
 * @returns {string | null}
 */
export function periodStart(period, now = new Date()) {
  const y = now.getFullYear()
  const m = now.getMonth()
  const d = now.getDate()
  if (period === 'semana') return todayIsoDate(new Date(y, m, d - 6))
  if (period === 'mes') return todayIsoDate(new Date(y, m - 1, d))
  if (period === 'trimestre') return todayIsoDate(new Date(y, m - 3, d))
  return null
}

/**
 * Records with a value for `key` inside the period, oldest first.
 * @param {MeasurementRecord[]} records  newest first
 * @param {import('../services/anthropometry.js').MeasurementKey} key
 * @param {keyof typeof PERIOD_LABELS} period
 * @returns {MeasurementRecord[]}
 */
function seriesFor(records, key, period) {
  const start = periodStart(period)
  return records
    .filter((record) => record.measurements[key] !== null && (!start || record.recordedOn >= start))
    .reverse()
}

/**
 * Progress view ("Progreso") with Evolution, History and Compare tabs.
 * Evolution shows real first/last values and their difference (charts arrive
 * in v0.6.0); History lists, edits and deletes saved records; Compare stays
 * disabled until v0.6.0. Nothing is extrapolated or invented.
 */
export default {
  title: 'Progreso',
  render(container) {
    /** @type {MeasurementRecord[] | null} null while loading or after an error */
    let records = null
    let loadFailed = false
    let disposed = false

    /**
     * Inner HTML of the evolution card for a measure and period.
     * @param {import('../services/anthropometry.js').MeasurementDefinition} measure
     * @param {keyof typeof PERIOD_LABELS} period
     * @returns {string} HTML
     */
    function renderChartCard(measure, period) {
      const safePeriod = Object.hasOwn(PERIOD_LABELS, period) ? period : DEFAULT_PERIOD
      const { key, label, unit } = measure
      const safeUnit = escapeHtml(unit)
      const lowerLabel = label.toLocaleLowerCase('es')
      const phrase = PERIOD_PHRASES[safePeriod]

      const header = `
        <div class="card__header">
          <h2 id="progress-chart-title" class="card__title">Evolución: ${escapeHtml(label)}</h2>
          <p class="card__meta">${escapeHtml(PERIOD_LABELS[safePeriod])}</p>
        </div>
      `

      if (records === null) {
        const text = loadFailed
          ? 'No se pudieron leer tus registros guardados en este navegador.'
          : 'Consultando tus registros…'
        return `${header}<p class="card__text">${escapeHtml(text)}</p>`
      }

      const series = seriesFor(records, key, safePeriod)
      const first = series[0] ?? null
      const last = series.length >= 2 ? series[series.length - 1] : null

      let message
      if (series.length === 0) {
        message = `Aún no hay registros de ${lowerLabel} en ${phrase}. Para ver un cambio hacen falta al menos dos registros.`
      } else if (series.length === 1) {
        message = `Solo hay un registro de ${lowerLabel} en ${phrase}. Para ver un cambio hace falta al menos otro.`
      } else {
        message = `${series.length} registros de ${lowerLabel} en ${phrase}. La gráfica llegará en una próxima versión.`
      }

      const firstValue = first ? first.measurements[key] : null
      const lastValue = last ? last.measurements[key] : null
      // Round the difference to one decimal so 0.1 + 0.2 style artefacts never show.
      const change =
        firstValue !== null && lastValue !== null
          ? Math.round((lastValue - firstValue) * 10) / 10
          : null

      return `
        ${header}
        <div class="progress-chart__empty">
          ${icon('progress', 40)}
          <p class="card__text">${escapeHtml(message)}</p>
        </div>
        ${statList([
          {
            label: 'Primer registro',
            value: firstValue,
            unit: safeUnit,
            note: first ? formatIsoDate(first.recordedOn, 'medium') : undefined,
          },
          {
            label: 'Último registro',
            value: lastValue,
            unit: safeUnit,
            note: last ? formatIsoDate(last.recordedOn, 'medium') : undefined,
          },
          { label: 'Cambio', value: change, unit: safeUnit, signed: true },
        ])}
      `
    }

    /**
     * One history entry: date, the values measured that day and actions.
     * @param {MeasurementRecord} record
     * @returns {string} HTML
     */
    function renderHistoryItem(record) {
      const dateText = formatIsoDate(record.recordedOn)
      const measured = MEASUREMENTS.filter(({ key }) => record.measurements[key] !== null)
      const missing = MEASUREMENTS.filter(({ key }) => record.measurements[key] === null)
      const safeId = escapeHtml(record.id)
      const titleId = `history-item-${safeId}`

      return `
        <li class="card history-item" aria-labelledby="${titleId}">
          <h3 id="${titleId}" class="card__title">${escapeHtml(dateText)}</h3>
          ${statList(
            measured.map(({ key, label, unit }) => ({
              label: escapeHtml(label),
              value: record.measurements[key],
              unit: escapeHtml(unit),
            })),
          )}
          ${
            missing.length > 0
              ? `<p class="card__text">Sin medir: ${escapeHtml(listFormat.format(missing.map(({ label }) => label.toLocaleLowerCase('es'))))}.</p>`
              : ''
          }
          <div class="button-row">
            <a class="button button--secondary" href="#/medidas/editar?id=${encodeURIComponent(record.id)}">
              Editar<span class="visually-hidden"> el registro del ${escapeHtml(dateText)}</span>
            </a>
            <button class="button button--secondary" type="button" data-delete-record="${safeId}">
              Borrar<span class="visually-hidden"> el registro del ${escapeHtml(dateText)}</span>
            </button>
          </div>
        </li>
      `
    }

    /** @returns {string} HTML of the history panel content */
    function renderHistory() {
      if (records === null) {
        return loadFailed
          ? notice({
              tone: 'error',
              text: 'No se pudieron leer tus registros guardados en este navegador. Recarga la página e inténtalo de nuevo.',
            })
          : '<p class="card__text">Consultando tus registros…</p>'
      }

      if (records.length === 0) {
        return emptyState({
          iconName: 'progress',
          title: 'Todavía no hay registros',
          text: 'Cuando guardes tus medidas, aquí verás cada registro ordenado por fecha con las medidas tomadas ese día.',
          action: '<a class="button button--primary" href="#/medidas">Registrar medidas</a>',
        })
      }

      const count = records.length === 1 ? '1 registro' : `${records.length} registros`
      return `
        <h2 id="history-title" class="section-title" tabindex="-1">Historial: ${count}</h2>
        <ol class="history-list" aria-labelledby="history-title">
          ${records.map(renderHistoryItem).join('')}
        </ol>
      `
    }

    const evolutionPanel = `
      <div class="stack" data-progress-evolution>
        ${segmentedControl({
          name: 'progress-period',
          legend: 'Periodo',
          value: DEFAULT_PERIOD,
          options: PERIOD_OPTIONS,
        })}
        ${chipGroup({
          name: 'progress-measure',
          legend: 'Medida',
          selected: DEFAULT_MEASURE.key,
          options: MEASUREMENTS.map(({ key, label }) => ({ value: key, label })),
        })}
        <section class="card progress-chart" aria-labelledby="progress-chart-title" data-progress-chart>
          ${renderChartCard(DEFAULT_MEASURE, DEFAULT_PERIOD)}
        </section>
      </div>
    `

    // The status region stays in place across re-renders so deletions are announced.
    const historyPanel = `
      <div class="stack">
        <div role="status" data-history-status></div>
        <div class="stack" data-history-list>${renderHistory()}</div>
      </div>
    `

    const comparePanel = `
      <section class="card progress-compare" aria-labelledby="progress-compare-title">
        <h2 id="progress-compare-title" class="card__title">Comparar dos fechas</h2>
        <p class="card__text">Elige dos registros para ver la diferencia entre sus medidas y, cuando el modelo 3D refleje las medidas, sus avatares lado a lado con la misma perspectiva.</p>
        <div class="progress-compare__fields">
          <div class="field">
            <label class="field__label" for="compare-a">Primera fecha</label>
            <select class="field__input progress-compare__select" id="compare-a" disabled aria-describedby="compare-reason">
              <option>No disponible</option>
            </select>
          </div>
          <div class="field">
            <label class="field__label" for="compare-b">Segunda fecha</label>
            <select class="field__input progress-compare__select" id="compare-b" disabled aria-describedby="compare-reason">
              <option>No disponible</option>
            </select>
          </div>
        </div>
        <p id="compare-reason" class="card__text">La comparación entre fechas llegará en una próxima versión.</p>
        ${notice({
          tone: 'info',
          text: 'Solo se comparan registros reales: MetamorphAR no muestra cuerpos hipotéticos ni predicciones.',
        })}
      </section>
    `

    const requestedTab = hashParam('seccion')

    container.innerHTML = `
      ${pageHeader({ title: 'Progreso', subtitle: 'Tu historial y la evolución de tus medidas.', tape: true })}

      ${tabs({
        id: 'progress-view',
        label: 'Secciones de progreso',
        selected: TAB_IDS.includes(requestedTab) ? requestedTab : 'evolucion',
        items: [
          { id: 'evolucion', label: 'Evolución', panel: evolutionPanel },
          { id: 'historial', label: 'Historial', panel: historyPanel },
          { id: 'comparar', label: 'Comparar', panel: comparePanel },
        ],
      })}
    `

    const cleanupTabs = initTabs(container)
    const evolutionPanelEl = container.querySelector('[data-progress-evolution]')
    const chartCardEl = container.querySelector('[data-progress-chart]')
    const historyListEl = container.querySelector('[data-history-list]')
    const historyStatusEl = container.querySelector('[data-history-status]')

    function selectedMeasureAndPeriod() {
      const period =
        evolutionPanelEl?.querySelector('input[name="progress-period"]:checked')?.value ??
        DEFAULT_PERIOD
      const measureKey =
        evolutionPanelEl?.querySelector('input[name="progress-measure"]:checked')?.value ??
        DEFAULT_MEASURE.key
      return { period, measure: MEASUREMENTS_BY_KEY.get(measureKey) ?? DEFAULT_MEASURE }
    }

    function refreshChart() {
      if (!chartCardEl) return
      const { period, measure } = selectedMeasureAndPeriod()
      chartCardEl.innerHTML = renderChartCard(measure, period)
    }

    function refreshAll() {
      refreshChart()
      if (historyListEl) historyListEl.innerHTML = renderHistory()
    }

    async function loadRecords() {
      try {
        records = await listRecords()
        loadFailed = false
      } catch (error) {
        console.error('Could not read measurement records:', error)
        records = null
        loadFailed = true
      }
      if (!disposed) refreshAll()
    }

    function handleEvolutionChange(event) {
      if (!(event.target instanceof HTMLInputElement)) return
      if (event.target.name !== 'progress-period' && event.target.name !== 'progress-measure') return
      refreshChart()
    }

    async function handleHistoryClick(event) {
      const button =
        event.target instanceof Element ? event.target.closest('[data-delete-record]') : null
      if (!(button instanceof HTMLButtonElement) || !records) return

      const id = button.dataset.deleteRecord
      const record = records.find((item) => item.id === id)
      if (!record) return

      const dateText = formatIsoDate(record.recordedOn)
      const confirmed = window.confirm(
        `¿Borrar el registro del ${dateText}? Esta acción no se puede deshacer.`,
      )
      if (!confirmed) return

      button.disabled = true
      try {
        await deleteRecord(id)
      } catch (error) {
        console.error('Could not delete the measurement record:', error)
        if (disposed) return
        button.disabled = false
        if (historyStatusEl) {
          historyStatusEl.innerHTML = notice({
            tone: 'error',
            text: 'No se pudo borrar el registro. Inténtalo de nuevo.',
          })
        }
        return
      }

      await loadRecords()
      if (disposed) return
      if (historyStatusEl) {
        historyStatusEl.innerHTML = notice({
          tone: 'success',
          text: `Registro del ${dateText} borrado.`,
        })
      }
      // The deleted item's button no longer exists: move focus to a stable place.
      const target =
        historyListEl?.querySelector('#history-title') ??
        historyListEl?.querySelector('.empty-state__title') ??
        historyListEl?.querySelector('a, button')
      if (target instanceof HTMLElement) {
        if (!target.hasAttribute('tabindex') && !target.matches('a, button')) {
          target.setAttribute('tabindex', '-1')
        }
        target.focus()
      }
    }

    evolutionPanelEl?.addEventListener('change', handleEvolutionChange)
    historyListEl?.addEventListener('click', handleHistoryClick)

    loadRecords()

    return () => {
      disposed = true
      evolutionPanelEl?.removeEventListener('change', handleEvolutionChange)
      historyListEl?.removeEventListener('click', handleHistoryClick)
      cleanupTabs()
    }
  },
}
