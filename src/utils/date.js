const longDateFormat = new Intl.DateTimeFormat('es', { dateStyle: 'long' })
const mediumDateFormat = new Intl.DateTimeFormat('es', { dateStyle: 'medium' })
const shortDateFormat = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' })
const DATE_FORMATS = { long: longDateFormat, medium: mediumDateFormat, short: shortDateFormat }

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Formats a YYYY-MM-DD calendar day in Spanish. Builds a local Date so the
 * time-zone offset never shifts the day (new Date('2026-12-14') would be UTC).
 *
 * @param {string} isoDate
 * @param {'long' | 'medium' | 'short'} [style='long']  long: "14 de diciembre de 2026";
 *   medium: "14 dic 2026"; short: "14 dic", where the context gives the year
 * @returns {string}
 */
export function formatIsoDate(isoDate, style = 'long') {
  const [year, month, day] = isoDate.split('-').map(Number)
  return DATE_FORMATS[style].format(new Date(year, month - 1, day))
}

/**
 * A calendar day as a number (days since 1970-01-01), to place dates on an
 * axis: every day measures the same, also when the clocks change.
 * @param {string} isoDate  YYYY-MM-DD
 * @returns {number}
 */
export function dayNumber(isoDate) {
  return Date.parse(isoDate) / DAY_MS // a date without a time is read as UTC
}

/**
 * @param {number} day  from dayNumber
 * @returns {string} YYYY-MM-DD
 */
export function isoFromDayNumber(day) {
  return new Date(day * DAY_MS).toISOString().slice(0, 10)
}
