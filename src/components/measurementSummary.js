import { statList } from './cards.js'
import { notice } from './notice.js'
import { MEASUREMENTS } from '../services/anthropometry.js'
import { listRecords, latestValues } from '../services/measurementRecords.js'
import { escapeHtml } from '../utils/html.js'
import { formatIsoDate } from '../utils/date.js'

const MEASUREMENTS_BY_KEY = new Map(MEASUREMENTS.map((item) => [item.key, item]))

/**
 * Markup of a "Tus medidas" summary: the latest recorded value of each
 * requested measurement. A value taken before the latest record carries its
 * own date, so it is never presented as measured on the latest day.
 *
 * @param {import('../services/measurementRecords.js').MeasurementRecord[]} records  newest first
 * @param {import('../services/anthropometry.js').MeasurementKey[]} keys
 * @returns {{ meta: string, stats: string }}  meta is plain text, stats is HTML
 */
export function summaryMarkup(records, keys) {
  const latestRecord = records[0] ?? null
  const latest = latestValues(records)

  const items = keys.map((key) => {
    const { label, unit } = MEASUREMENTS_BY_KEY.get(key)
    const entry = latest[key]
    const isOlder = entry && latestRecord && entry.recordedOn !== latestRecord.recordedOn
    return {
      label: escapeHtml(label),
      value: entry?.value ?? null,
      unit: escapeHtml(unit),
      note: isOlder ? `Del ${formatIsoDate(entry.recordedOn, 'medium')}` : undefined,
    }
  })

  return {
    meta: latestRecord
      ? `Último registro: ${formatIsoDate(latestRecord.recordedOn)}`
      : 'Último registro: ninguno todavía',
    stats: statList(items),
  }
}

/**
 * Reads the records and fills a summary card. Returns a function that stops a
 * late result from writing into a view that is no longer shown.
 *
 * @param {HTMLElement | null} metaElement
 * @param {HTMLElement | null} statsElement
 * @param {import('../services/anthropometry.js').MeasurementKey[]} keys
 * @returns {() => void}
 */
export function loadSummary(metaElement, statsElement, keys) {
  let cancelled = false

  listRecords()
    .then((records) => {
      if (cancelled) return
      const { meta, stats } = summaryMarkup(records, keys)
      if (metaElement) metaElement.textContent = meta
      if (statsElement) statsElement.innerHTML = stats
    })
    .catch((error) => {
      if (cancelled) return
      console.error('Could not read measurement records:', error)
      if (metaElement) metaElement.textContent = 'Último registro: no disponible'
      if (statsElement) {
        statsElement.innerHTML = notice({
          tone: 'error',
          text: 'No se pudieron leer tus medidas guardadas en este navegador. Recarga la página e inténtalo de nuevo.',
        })
      }
    })

  return () => {
    cancelled = true
  }
}
