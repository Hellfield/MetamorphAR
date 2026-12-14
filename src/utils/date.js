const longDateFormat = new Intl.DateTimeFormat('es', { dateStyle: 'long' })
const mediumDateFormat = new Intl.DateTimeFormat('es', { dateStyle: 'medium' })

/**
 * Formats a YYYY-MM-DD calendar day in Spanish. Builds a local Date so the
 * time-zone offset never shifts the day (new Date('2026-12-14') would be UTC).
 *
 * @param {string} isoDate
 * @param {'long' | 'medium'} [style='long']  long: "14 de diciembre de 2026"; medium: "14 dic 2026"
 * @returns {string}
 */
export function formatIsoDate(isoDate, style = 'long') {
  const [year, month, day] = isoDate.split('-').map(Number)
  const format = style === 'medium' ? mediumDateFormat : longDateFormat
  return format.format(new Date(year, month - 1, day))
}
