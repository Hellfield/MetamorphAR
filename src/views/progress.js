import { pageHeader } from '../components/pageHeader.js'
import { tabs, initTabs } from '../components/tabs.js'
import { statList } from '../components/cards.js'
import { emptyState } from '../components/emptyState.js'
import { notice } from '../components/notice.js'
import { evolutionPanel, initEvolutionPanel } from '../components/evolutionPanel.js'
import { comparisonPanel, initComparisonPanel } from '../components/comparisonPanel.js'
import { MEASUREMENTS } from '../services/anthropometry.js'
import { listRecords, deleteRecord } from '../services/measurementRecords.js'
import { escapeHtml } from '../utils/html.js'
import { formatIsoDate } from '../utils/date.js'
import { hashParam } from '../utils/url.js'

const TAB_IDS = ['evolucion', 'historial', 'comparar']
const listFormat = new Intl.ListFormat('es', { style: 'long', type: 'conjunction' })

/**
 * @typedef {import('../services/measurementRecords.js').MeasurementRecord} MeasurementRecord
 */

/**
 * Progress view ("Progreso") with Evolution, History and Compare tabs.
 * Evolution charts one measurement over a period; History lists, edits and
 * deletes the saved records; Compare puts two of them side by side. Nothing is
 * extrapolated or invented.
 */
export default {
  title: 'Progreso',
  render(container) {
    /** @type {MeasurementRecord[] | null} null while loading or after an error */
    let records = null
    let loadFailed = false
    let disposed = false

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

    // The status region stays in place across re-renders so deletions are announced.
    const historyPanel = `
      <div class="stack">
        <div role="status" data-history-status></div>
        <div class="stack" data-history-list>${renderHistory()}</div>
      </div>
    `

    const requestedTab = hashParam('seccion')

    container.innerHTML = `
      ${pageHeader({ title: 'Progreso', subtitle: 'Tu historial y la evolución de tus medidas.', tape: true })}

      ${tabs({
        id: 'progress-view',
        label: 'Secciones de progreso',
        selected: TAB_IDS.includes(requestedTab) ? requestedTab : 'evolucion',
        items: [
          { id: 'evolucion', label: 'Evolución', panel: evolutionPanel() },
          { id: 'historial', label: 'Historial', panel: historyPanel },
          { id: 'comparar', label: 'Comparar', panel: comparisonPanel() },
        ],
      })}
    `

    const cleanupTabs = initTabs(container)
    const evolution = initEvolutionPanel(container)
    const comparison = initComparisonPanel(container)
    const historyListEl = container.querySelector('[data-history-list]')
    const historyStatusEl = container.querySelector('[data-history-status]')

    function refreshAll() {
      evolution.update(records, loadFailed)
      comparison.update(records, loadFailed)
      historyListEl.innerHTML = renderHistory()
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

    historyListEl?.addEventListener('click', handleHistoryClick)

    loadRecords()

    return () => {
      disposed = true
      historyListEl?.removeEventListener('click', handleHistoryClick)
      evolution.dispose()
      comparison.dispose()
      cleanupTabs()
    }
  },
}
