import { pageHeader } from '../components/pageHeader.js'
import { tabs, initTabs } from '../components/tabs.js'
import { segmentedControl, chipGroup } from '../components/choice.js'
import { statList } from '../components/cards.js'
import { emptyState } from '../components/emptyState.js'
import { notice } from '../components/notice.js'
import { icon } from '../components/icons.js'
import { MEASUREMENTS } from '../services/anthropometry.js'
import { escapeHtml } from '../utils/html.js'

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

/**
 * Progress view ("Progreso") with Evolution, History and Compare tabs.
 * No measurement persistence exists in this version, so every section shows
 * an explicit empty state instead of synthetic charts, trends or values.
 */
export default {
  title: 'Progreso',
  render(container) {
    const records = [] // no measurement persistence until v0.3.0

    /**
     * Renders the inner HTML of the evolution chart card for a measure and period.
     *
     * @param {import('../services/anthropometry.js').MeasurementDefinition} measure
     * @param {keyof typeof PERIOD_LABELS} period
     * @returns {string} HTML
     */
    function renderChartCard(measure, period) {
      const safePeriod = Object.hasOwn(PERIOD_LABELS, period) ? period : DEFAULT_PERIOD
      const { label, unit } = measure
      const safeUnit = escapeHtml(unit)
      const message = `Aún no hay registros de ${label.toLocaleLowerCase('es')} en ${PERIOD_PHRASES[safePeriod]}. Para ver una gráfica y un cambio hacen falta al menos dos registros.`

      return `
        <div class="card__header">
          <h2 id="progress-chart-title" class="card__title">Evolución: ${escapeHtml(label)}</h2>
          <p class="card__meta">${escapeHtml(PERIOD_LABELS[safePeriod])}</p>
        </div>
        ${
          records.length === 0
            ? `
              <div class="progress-chart__empty">
                ${icon('progress', 40)}
                <p class="card__text">${escapeHtml(message)}</p>
              </div>
            `
            : ''
        }
        ${statList([
          { label: 'Primer registro', value: null, unit: safeUnit },
          { label: 'Último registro', value: null, unit: safeUnit },
          { label: 'Cambio', value: null, unit: safeUnit },
        ])}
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

    const historyPanel =
      records.length === 0
        ? emptyState({
            iconName: 'progress',
            title: 'Todavía no hay registros',
            text: 'Cuando se puedan guardar medidas, aquí verás cada registro ordenado por fecha con las medidas tomadas ese día. El guardado llegará en una próxima versión.',
            action: '<a class="button button--primary" href="#/medidas">Registrar medidas</a>',
          })
        : ''

    const canCompare = records.length >= 2
    const compareDisabledAttr = canCompare ? '' : 'disabled aria-describedby="compare-reason"'
    const compareOptions = records.length === 0 ? '<option>Sin registros</option>' : ''

    const comparePanel = `
      <section class="card progress-compare" aria-labelledby="progress-compare-title">
        <h2 id="progress-compare-title" class="card__title">Comparar dos fechas</h2>
        <p class="card__text">Elige dos registros para ver la diferencia entre sus medidas y, cuando exista el modelo 3D, sus avatares lado a lado con la misma perspectiva.</p>
        <div class="progress-compare__fields">
          <div class="field">
            <label class="field__label" for="compare-a">Primera fecha</label>
            <select class="field__input progress-compare__select" id="compare-a" ${compareDisabledAttr}>
              ${compareOptions}
            </select>
          </div>
          <div class="field">
            <label class="field__label" for="compare-b">Segunda fecha</label>
            <select class="field__input progress-compare__select" id="compare-b" ${compareDisabledAttr}>
              ${compareOptions}
            </select>
          </div>
        </div>
        ${canCompare ? '' : '<p id="compare-reason" class="card__text">Necesitas al menos dos registros para comparar.</p>'}
        ${notice({
          tone: 'info',
          text: 'Solo se comparan registros reales: MetamorphAR no muestra cuerpos hipotéticos ni predicciones.',
        })}
      </section>
    `

    container.innerHTML = `
      ${pageHeader({ title: 'Progreso', subtitle: 'Tu historial y la evolución de tus medidas.' })}

      ${tabs({
        id: 'progress-view',
        label: 'Secciones de progreso',
        selected: 'evolucion',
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

    function handleEvolutionChange(event) {
      if (!(event.target instanceof HTMLInputElement)) return
      if (event.target.name !== 'progress-period' && event.target.name !== 'progress-measure') return
      if (!evolutionPanelEl || !chartCardEl) return

      const period =
        evolutionPanelEl.querySelector('input[name="progress-period"]:checked')?.value ??
        DEFAULT_PERIOD
      const measureKey =
        evolutionPanelEl.querySelector('input[name="progress-measure"]:checked')?.value ??
        DEFAULT_MEASURE.key
      const measure = MEASUREMENTS_BY_KEY.get(measureKey) ?? DEFAULT_MEASURE

      chartCardEl.innerHTML = renderChartCard(measure, period)
    }

    if (evolutionPanelEl) {
      evolutionPanelEl.addEventListener('change', handleEvolutionChange)
    }

    return () => {
      if (evolutionPanelEl) {
        evolutionPanelEl.removeEventListener('change', handleEvolutionChange)
      }
      cleanupTabs()
    }
  },
}
