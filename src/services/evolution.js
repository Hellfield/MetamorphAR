/**
 * What the evolution of one measurement shows for a period: its real values,
 * the span of time they are drawn on and the difference between the first and
 * the last. Nothing is extrapolated and no missing value is filled in.
 */

import { measurementChange, todayIsoDate } from './anthropometry.js'

/**
 * @typedef {'semana' | 'mes' | 'trimestre' | 'todo'} Period
 * @typedef {import('./anthropometry.js').MeasurementKey} MeasurementKey
 * @typedef {import('./measurementRecords.js').MeasurementRecord} MeasurementRecord
 *
 * @typedef {object} EvolutionPoint
 * @property {string} recordedOn  YYYY-MM-DD
 * @property {number} value  kg or cm
 *
 * @typedef {object} Evolution
 * @property {EvolutionPoint[]} points  values inside the period, oldest first
 * @property {number | null} change  last minus first; null with fewer than two values
 * @property {string} from  first day of the time axis
 * @property {string} to  last day of the time axis
 * @property {number} total  values in the whole history
 */

/**
 * First calendar day (YYYY-MM-DD) included in a period, counting back from
 * today in local time; null for the whole history. Month arithmetic uses the
 * Date constructor, which rolls over short months (e.g. 31 March − 1 month →
 * 3 March), an acceptable approximation for a filter.
 *
 * @param {Period} period
 * @param {Date} now
 * @returns {string | null}
 */
function periodStart(period, now) {
  const y = now.getFullYear()
  const m = now.getMonth()
  const d = now.getDate()
  if (period === 'semana') return todayIsoDate(new Date(y, m, d - 6))
  if (period === 'mes') return todayIsoDate(new Date(y, m - 1, d))
  if (period === 'trimestre') return todayIsoDate(new Date(y, m - 3, d))
  return null
}

/**
 * @param {MeasurementRecord[]} records  newest first, as from listRecords()
 * @param {MeasurementKey} key
 * @param {Period} period
 * @param {Date} [now]
 * @returns {Evolution}
 */
export function evolutionOf(records, key, period, now = new Date()) {
  const history = records
    .filter((record) => record.measurements[key] !== null)
    .map(({ recordedOn, measurements }) => ({ recordedOn, value: measurements[key] }))
    .reverse()

  const start = periodStart(period, now)
  const points = start ? history.filter(({ recordedOn }) => recordedOn >= start) : history
  const today = todayIsoDate(now)
  const firstDay = points[0]?.recordedOn ?? today
  const lastDay = points.at(-1)?.recordedOn ?? today

  return {
    points,
    change: points.length > 1 ? measurementChange(points[0].value, points.at(-1).value) : null,
    from: start ?? firstDay,
    // Up to today, so that an old value is not drawn as if it were recent.
    to: start && today > lastDay ? today : lastDay,
    total: history.length,
  }
}
