/**
 * Comparison of two saved records: which two, what changed between them and
 * the shape of their avatars. Only recorded values are compared.
 */

import { MEASUREMENTS, measurementChange } from './anthropometry.js'
import { latestValues } from './measurementRecords.js'
import { formatIsoDate } from '../utils/date.js'

/**
 * @typedef {import('./anthropometry.js').MeasurementDefinition} MeasurementDefinition
 * @typedef {import('./measurementRecords.js').MeasurementRecord} MeasurementRecord
 * @typedef {import('./measurementRecords.js').MeasurementValues} MeasurementValues
 *
 * @typedef {{ first: string, second: string }} RecordPair  record ids; the first is always the older one
 *
 * @typedef {object} ComparedMeasurement
 * @property {MeasurementDefinition} measurement
 * @property {number | null} first
 * @property {number | null} second
 * @property {number | null} change  second minus first; null unless both were recorded
 *
 * @typedef {object} ComparedAvatars
 * @property {MeasurementValues} first  shape of the older avatar
 * @property {MeasurementValues} second  shape of the newer one
 * @property {MeasurementDefinition[]} shared  measurements recorded on both dates
 * @property {import('./measurementRecords.js').LatestValue | null} stature
 *   the stature both use when it was not recorded on both dates
 *
 * @typedef {object} RecordComparison
 * @property {MeasurementRecord} first
 * @property {MeasurementRecord} second
 * @property {ComparedMeasurement[]} rows  measurements recorded on at least one of the dates
 * @property {MeasurementDefinition[]} unmeasured  recorded on neither
 * @property {ComparedAvatars | null} avatars  null when nothing that shapes them was recorded on both
 */

/** @param {MeasurementRecord[]} records  @param {string} id */
const position = (records, id) => records.findIndex((record) => record.id === id)

/**
 * The widest comparison: the oldest record and the newest.
 * @param {MeasurementRecord[]} records  newest first, as from listRecords()
 * @returns {RecordPair | null} null with fewer than two records
 */
export function initialPair(records) {
  if (records.length < 2) return null
  return { first: records.at(-1).id, second: records[0].id }
}

/**
 * Puts another record on one side. The other side only moves when the first
 * record would no longer be the older one, and then to the nearest record that
 * restores the order. Every record except the newest can be the first, and
 * every one except the oldest can be the second.
 *
 * @param {MeasurementRecord[]} records  newest first
 * @param {RecordPair} pair
 * @param {'first' | 'second'} side
 * @param {string} id
 * @returns {RecordPair}
 */
export function changePair(records, pair, side, id) {
  const chosen = position(records, id)
  if (side === 'first') {
    const second = Math.min(position(records, pair.second), chosen - 1)
    return { first: id, second: records[second].id }
  }
  const first = Math.max(position(records, pair.first), chosen + 1)
  return { first: records[first].id, second: id }
}

/**
 * Date of each record; those of the same day are numbered in the order they
 * were saved.
 * @param {MeasurementRecord[]} records  newest first
 * @returns {Map<string, string>} plain text by record id
 */
export function recordLabels(records) {
  const labels = new Map()
  for (const { id, recordedOn } of records) {
    const sameDay = records.filter((record) => record.recordedOn === recordedOn)
    const date = formatIsoDate(recordedOn, 'medium')
    const order = sameDay.length - position(sameDay, id)
    labels.set(id, sameDay.length > 1 ? `${date}, registro ${order}` : date)
  }
  return labels
}

/**
 * @param {MeasurementRecord[]} records  newest first
 * @param {RecordPair} pair
 * @returns {RecordComparison}
 */
export function compareRecords(records, pair) {
  const first = records[position(records, pair.first)]
  const second = records[position(records, pair.second)]
  const all = MEASUREMENTS.map((measurement) => {
    const a = first.measurements[measurement.key]
    const b = second.measurements[measurement.key]
    const change = a !== null && b !== null ? measurementChange(a, b) : null
    return { measurement, first: a, second: b, change }
  })
  const recorded = (row) => row.first !== null || row.second !== null
  return {
    first,
    second,
    rows: all.filter(recorded),
    unmeasured: all.filter((row) => !recorded(row)).map(({ measurement }) => measurement),
    avatars: compareAvatars(records, first, second),
  }
}

/**
 * Both avatars are shaped by the same measurements: those recorded on both
 * dates. A zone recorded only once would look different just because the other
 * figure lacks it, as if it had changed. Stature is the exception, since an
 * adult's hardly changes: if it is missing on either date, both use one.
 */
function compareAvatars(records, first, second) {
  const shared = MEASUREMENTS.filter(
    ({ key }) => first.measurements[key] !== null && second.measurements[key] !== null,
  )
  if (!shared.some(({ key }) => key !== 'heightCm')) return null

  const common = shared.some(({ key }) => key === 'heightCm')
    ? null
    : (latestValues([second, first]).heightCm ?? latestValues(records).heightCm)
  const shape = ({ measurements }) => {
    const values = MEASUREMENTS.map(({ key }) => [
      key,
      shared.some((item) => item.key === key) ? measurements[key] : null,
    ])
    return { ...Object.fromEntries(values), ...(common && { heightCm: common.value }) }
  }
  return { first: shape(first), second: shape(second), shared, stature: common }
}
