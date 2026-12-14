/**
 * Temporary, in-memory UI state shared between the steps of a flow
 * (form → review). Nothing here is persisted: a reload discards it.
 * Saved records live in IndexedDB (src/services/measurementRecords.js).
 */

/**
 * @typedef {object} MeasurementDraft
 * @property {string} date  YYYY-MM-DD as typed
 * @property {Record<string, string>} values  raw text per measurement key, kept
 *   so the form can be shown again exactly as the person left it
 * @property {string | null} [recordId]  id of the saved record being edited;
 *   null or absent for a new record
 */

/** @type {MeasurementDraft | null} */
let measurementDraft = null

/** Alias typed in the local profile setup; kept only until setup ends. */
let profileAlias = null

/** @returns {MeasurementDraft | null} */
export function getMeasurementDraft() {
  return measurementDraft
}

/** @param {MeasurementDraft} draft */
export function setMeasurementDraft(draft) {
  measurementDraft = {
    date: draft.date,
    values: { ...draft.values },
    recordId: draft.recordId ?? null,
  }
}

export function clearMeasurementDraft() {
  measurementDraft = null
}

/** @returns {string | null} */
export function getProfileAlias() {
  return profileAlias
}

/** @param {string | null} alias */
export function setProfileAlias(alias) {
  profileAlias = alias
}

/** Discards every draft, e.g. when a flow is confirmed or abandoned. */
export function clearDrafts() {
  measurementDraft = null
  profileAlias = null
}
