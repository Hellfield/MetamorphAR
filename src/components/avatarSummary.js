import { MEASUREMENTS, formatMeasurement } from '../services/anthropometry.js'
import { formatIsoDate } from '../utils/date.js'

/*
 * Plain text that says what the avatar reflects and what it does not. It never
 * judges a body: a measurement the model cannot reach is a limit of the model.
 */

const listFormat = new Intl.ListFormat('es', { style: 'long', type: 'conjunction' })
const nameList = (definitions) =>
  listFormat.format(definitions.map(({ label }) => label.toLocaleLowerCase('es')))

/** Measurements of one part of the body, unlike weight and stature. */
const ZONES = MEASUREMENTS.filter(({ key }) => key !== 'weightKg' && key !== 'heightCm')

/**
 * Which measurements shape the avatar and what happens without the others.
 * @param {ReturnType<typeof import('../services/measurementRecords.js').latestValues>} latest
 *   with at least one value
 * @returns {string}
 */
export function avatarFitText(latest) {
  const recorded = MEASUREMENTS.filter(({ key }) => latest[key])
  const missingZones = ZONES.filter(({ key }) => !latest[key])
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
 * Which measurements shape two avatars shown side by side, what happens with
 * the rest of the figure and where a stature they share comes from.
 * @param {import('../services/comparison.js').ComparedAvatars} avatars
 * @returns {string}
 */
export function comparedAvatarsText({ first, shared, stature }) {
  const has = (key) => shared.some((measurement) => measurement.key === key)
  const rest = ZONES.filter(({ key }) => !has(key))

  const sentences = [`Los dos se ajustan a lo que mediste en ambas fechas: ${nameList(shared)}.`]
  if (rest.length > 0) {
    sentences.push(
      `El resto de la figura (${nameList(rest)}) ${has('weightKg') ? 'se orienta por tu peso' : 'queda como en el modelo base'}.`,
    )
  }
  if (stature) sentences.push(`Los dos usan tu estatura del ${formatIsoDate(stature.recordedOn, 'medium')}.`)
  if (first.heightCm === null) sentences.push('Sin tu estatura, conservan la del modelo base.')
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
