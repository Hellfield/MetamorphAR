/**
 * Measurement records: create, read, update and delete in IndexedDB.
 *
 * A stored record (schema version 1):
 *   {
 *     id: string,                 // random, generated on this device
 *     schemaVersion: 1,
 *     recordedOn: 'YYYY-MM-DD',   // calendar day of the measurement, local time
 *     measurements: { weightKg, heightCm, chestCm, waistCm, hipCm, armCm, thighCm },
 *                                 // number in kg/cm, or null when not measured
 *     source: 'manual',           // typed in the form
 *     createdAt: ISO 8601 string,
 *     updatedAt: ISO 8601 string,
 *   }
 *
 * Every record keeps only what was measured that day. Values are never copied
 * from earlier records; `latestValues` combines records for display only and
 * says which date each value comes from.
 */

import { MEASUREMENTS } from './anthropometry.js'
import { STORES, runTransaction } from './storage.js'

export const RECORD_SCHEMA_VERSION = 1

const STORE = STORES.measurementRecords

/**
 * @typedef {import('./anthropometry.js').MeasurementKey} MeasurementKey
 * @typedef {Record<MeasurementKey, number | null>} MeasurementValues
 * @typedef {object} MeasurementRecord
 * @property {string} id
 * @property {number} schemaVersion
 * @property {string} recordedOn
 * @property {MeasurementValues} measurements
 * @property {'manual'} source
 * @property {string} createdAt
 * @property {string} updatedAt
 */

/**
 * Random identifier. crypto.randomUUID only exists in secure contexts (HTTPS,
 * localhost), so plain-HTTP tests on a phone over the LAN fall back to
 * crypto.getRandomValues, which is available everywhere.
 * @returns {string}
 */
function createId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/**
 * Keeps exactly the known measurement keys, each a finite number or null.
 * @param {Partial<Record<string, unknown>> | null | undefined} input
 * @returns {MeasurementValues}
 */
function cleanMeasurements(input) {
  /** @type {Record<string, number | null>} */
  const values = {}
  for (const { key } of MEASUREMENTS) {
    const value = input?.[key]
    values[key] = typeof value === 'number' && Number.isFinite(value) ? value : null
  }
  return /** @type {MeasurementValues} */ (values)
}

/**
 * @param {MeasurementValues} measurements
 * @returns {boolean}
 */
function hasAnyValue(measurements) {
  return Object.values(measurements).some((value) => value !== null)
}

/**
 * @param {{ recordedOn: string, measurements: Partial<MeasurementValues> }} input
 * @returns {{ recordedOn: string, measurements: MeasurementValues }}
 */
function checkInput({ recordedOn, measurements }) {
  if (typeof recordedOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(recordedOn)) {
    throw new TypeError('recordedOn must be a YYYY-MM-DD string')
  }
  const clean = cleanMeasurements(measurements)
  if (!hasAnyValue(clean)) {
    throw new TypeError('a record needs at least one measurement')
  }
  return { recordedOn, measurements: clean }
}

/**
 * Newest measurement day first; same day: most recently created first.
 * @param {MeasurementRecord} a
 * @param {MeasurementRecord} b
 */
function compareNewestFirst(a, b) {
  if (a.recordedOn !== b.recordedOn) return a.recordedOn < b.recordedOn ? 1 : -1
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? 1 : -1
  return 0
}

/**
 * Saves a new record. Input must already be validated with `validateEntry`.
 * @param {{ recordedOn: string, measurements: Partial<MeasurementValues> }} input
 * @returns {Promise<MeasurementRecord>}
 */
export async function createRecord(input) {
  const { recordedOn, measurements } = checkInput(input)
  const now = new Date().toISOString()
  /** @type {MeasurementRecord} */
  const record = {
    id: createId(),
    schemaVersion: RECORD_SCHEMA_VERSION,
    recordedOn,
    measurements,
    source: 'manual',
    createdAt: now,
    updatedAt: now,
  }
  await runTransaction(STORE, 'readwrite', (store) => store.add(record))
  return record
}

/**
 * Every record, newest first.
 * @returns {Promise<MeasurementRecord[]>}
 */
export async function listRecords() {
  const records = /** @type {MeasurementRecord[]} */ (
    (await runTransaction(STORE, 'readonly', (store) => store.getAll())) ?? []
  )
  return records
    .map((record) => ({ ...record, measurements: cleanMeasurements(record.measurements) }))
    .sort(compareNewestFirst)
}

/**
 * @param {string} id
 * @returns {Promise<MeasurementRecord | null>}
 */
export async function getRecord(id) {
  const record = /** @type {MeasurementRecord | undefined} */ (
    await runTransaction(STORE, 'readonly', (store) => store.get(id))
  )
  return record ? { ...record, measurements: cleanMeasurements(record.measurements) } : null
}

/**
 * Replaces the date and values of an existing record, keeping its id,
 * source and creation time. Fields left empty become null.
 * @param {string} id
 * @param {{ recordedOn: string, measurements: Partial<MeasurementValues> }} input
 * @returns {Promise<MeasurementRecord>}
 */
export async function updateRecord(id, input) {
  const { recordedOn, measurements } = checkInput(input)
  /** @type {MeasurementRecord | null} */
  let updated = null

  // Read and write in one transaction so a concurrent delete cannot be undone.
  await runTransaction(STORE, 'readwrite', (store) => {
    const request = store.get(id)
    request.onsuccess = () => {
      const existing = request.result
      if (!existing) return
      updated = {
        ...existing,
        schemaVersion: RECORD_SCHEMA_VERSION,
        recordedOn,
        measurements,
        updatedAt: new Date().toISOString(),
      }
      store.put(updated)
    }
  })

  if (!updated) throw new RecordNotFoundError(id)
  return updated
}

/**
 * @param {string} id
 * @returns {Promise<void>}
 */
export async function deleteRecord(id) {
  await runTransaction(STORE, 'readwrite', (store) => store.delete(id))
}

/** Raised when a record id no longer exists (e.g. deleted in another tab). */
export class RecordNotFoundError extends Error {
  /** @param {string} id */
  constructor(id) {
    super(`measurement record not found: ${id}`)
    this.name = 'RecordNotFoundError'
  }
}

/**
 * @typedef {object} LatestValue
 * @property {number} value
 * @property {string} recordedOn  date of the record the value comes from
 */

/**
 * For display only: the most recent recorded value of each measurement and
 * the date it was taken. A measurement never recorded is null. Nothing is
 * stored; the caller must show the date when it differs from the latest record.
 *
 * @param {MeasurementRecord[]} records  newest first, as from listRecords()
 * @returns {Record<MeasurementKey, LatestValue | null>}
 */
export function latestValues(records) {
  /** @type {Record<string, LatestValue | null>} */
  const latest = {}
  for (const { key } of MEASUREMENTS) {
    const source = records.find((record) => record.measurements[key] !== null)
    latest[key] = source ? { value: source.measurements[key], recordedOn: source.recordedOn } : null
  }
  return /** @type {Record<MeasurementKey, LatestValue | null>} */ (latest)
}

/**
 * The same combination without its dates: the measurements the avatar takes its
 * shape from. A measurement never recorded is null.
 * @param {ReturnType<typeof latestValues>} latest
 * @returns {MeasurementValues}
 */
export function withoutDates(latest) {
  return cleanMeasurements(
    Object.fromEntries(Object.entries(latest).map(([key, entry]) => [key, entry?.value])),
  )
}
