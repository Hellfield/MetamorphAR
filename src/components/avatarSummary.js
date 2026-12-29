import { MEASUREMENTS, formatMeasurement } from '../services/anthropometry.js'

/*
 * Plain text that says what the avatar reflects and what it does not. It never
 * judges a body: a measurement the model cannot reach is a limit of the model.
 */

const listFormat = new Intl.ListFormat('es', { style: 'long', type: 'conjunction' })
const nameList = (definitions) =>
  listFormat.format(definitions.map(({ label }) => label.toLocaleLowerCase('es')))

/**
 * Which measurements shape the avatar and what happens without the others.
 * @param {ReturnType<typeof import('../services/measurementRecords.js').latestValues>} latest
 *   with at least one value
 * @returns {string}
 */
export function avatarFitText(latest) {
  const recorded = MEASUREMENTS.filter(({ key }) => latest[key])
  const zones = MEASUREMENTS.filter(({ key }) => key !== 'weightKg' && key !== 'heightCm')
  const missingZones = zones.filter(({ key }) => !latest[key])
  const dates = new Set(recorded.map(({ key }) => latest[key].recordedOn))

  const sentences = [`Se ajusta a tus medidas más recientes: ${nameList(recorded)}.`]
  if (dates.size > 1) sentences.push('No todas son de la misma fecha.')
  if (missingZones.length > 0) {
    sentences.push(`Sin medir: ${nameList(missingZones)}.`)
    sentences.push(
      latest.weightKg
        ? 'Ahí la figura se orienta por tu peso.'
        : 'Ahí la figura queda como en el modelo base.',
    )
  }
  if (!latest.heightCm) sentences.push('Sin tu estatura, conserva la del modelo base.')
  return sentences.join(' ')
}

/**
 * Recorded values the model does not reach, or an empty string.
 * @param {import('../modules/avatarFit.js').AvatarFit['zones']} zones
 * @returns {string}
 */
export function avatarLimitsText(zones) {
  const limited = MEASUREMENTS.filter(({ key }) => zones[key].status === 'limited')
  if (limited.length === 0) return ''

  const sentences = limited.map(({ key, label, unit }) => {
    // The figure has a volume, not a weight: do not show kilograms it does not have.
    if (key === 'weightKg') return `${label}: la figura no alcanza el volumen que le corresponde.`
    const { target, reached } = zones[key]
    return `${label}: registraste ${formatMeasurement(target)} ${unit} y la figura muestra ${formatMeasurement(reached)} ${unit}.`
  })
  return `${sentences.join(' ')} Es un límite del modelo: tus registros no cambian.`
}
