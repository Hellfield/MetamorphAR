/**
 * Anthropometric measurement definitions and validation.
 *
 * Canonical storage units: kilograms (kg) and centimetres (cm).
 * Missing values are null, never 0.
 *
 * The how-to-measure texts are simplified for self-measurement at home from
 * published protocols (reviewed by the author on 2026-12-08):
 *   - WHO STEPS Surveillance Manual (World Health Organization), physical
 *     measurements section: height, weight, waist and hip circumference.
 *   - ISAK, International Standards for Anthropometric Assessment (2011):
 *     chest girth (mesosternale level), relaxed arm girth
 *     (mid-acromiale-radiale) and mid-thigh girth.
 * The mid-thigh landmark is a home-friendly approximation of the ISAK site
 * (midpoint between trochanterion and tibiale laterale).
 *
 * The min/max limits are deliberately wide bounds for adults that only catch
 * typing mistakes (e.g. metres instead of centimetres, a missing digit). They
 * are NOT health reference ranges and must never be used to judge a body.
 */

/** @typedef {'weightKg' | 'heightCm' | 'chestCm' | 'waistCm' | 'hipCm' | 'armCm' | 'thighCm'} MeasurementKey */

/**
 * @typedef {object} MeasurementDefinition
 * @property {MeasurementKey} key
 * @property {string} label
 * @property {'kg' | 'cm'} unit
 * @property {number} min  inclusive typo-catching bound
 * @property {number} max  inclusive typo-catching bound
 * @property {string} howTo  Spanish how-to-measure text
 * @property {string} source  short protocol reference shown to the user
 */

/** @type {{ id: string, label: string, measurements: MeasurementDefinition[] }[]} */
export const MEASUREMENT_GROUPS = [
  {
    id: 'general',
    label: 'Generales',
    measurements: [
      {
        key: 'weightKg',
        label: 'Peso',
        unit: 'kg',
        min: 20,
        max: 300,
        howTo:
          'Sin zapatos y con ropa ligera, sobre una báscula colocada en una superficie plana y firme. Quédate quieto y mira al frente. Para comparar mejor, pésate en condiciones parecidas cada vez, por ejemplo por la mañana.',
        source: 'Basado en el manual STEPS de la OMS.',
      },
      {
        key: 'heightCm',
        label: 'Estatura',
        unit: 'cm',
        min: 100,
        max: 250,
        howTo:
          'Sin zapatos, de pie contra una pared, con los pies juntos, los talones tocando la pared, las rodillas rectas y la mirada al frente. Pide a otra persona que apoye un objeto plano sobre tu cabeza, marque la altura en la pared y mida desde el suelo.',
        source: 'Basado en el manual STEPS de la OMS.',
      },
    ],
  },
  {
    id: 'trunk',
    label: 'Tronco',
    measurements: [
      {
        key: 'chestCm',
        label: 'Pecho',
        unit: 'cm',
        min: 50,
        max: 200,
        howTo:
          'De pie, con los brazos relajados a los lados. Pasa la cinta alrededor del pecho a la altura de la mitad del esternón, paralela al suelo, y mide al final de una espiración normal, sin apretar.',
        source: 'Adaptado de los estándares de la ISAK.',
      },
      {
        key: 'waistCm',
        label: 'Cintura',
        unit: 'cm',
        min: 40,
        max: 200,
        howTo:
          'De pie y relajado. Busca la última costilla y la parte superior del hueso de la cadera. Rodea la cintura con la cinta en el punto medio entre ambos, paralela al suelo, y mide al final de una espiración normal, sin apretar la piel.',
        source: 'Basado en el manual STEPS de la OMS.',
      },
      {
        key: 'hipCm',
        label: 'Cadera',
        unit: 'cm',
        min: 50,
        max: 200,
        howTo:
          'De pie, con los pies juntos. Rodea la cadera con la cinta por la parte más prominente de los glúteos, paralela al suelo, sin apretar.',
        source: 'Basado en el manual STEPS de la OMS.',
      },
    ],
  },
  {
    id: 'limbs',
    label: 'Extremidades',
    measurements: [
      {
        key: 'armCm',
        label: 'Brazo',
        unit: 'cm',
        min: 15,
        max: 70,
        howTo:
          'Con el brazo relajado y colgando al costado. Mide a mitad de distancia entre el hombro y el codo, con la cinta perpendicular al brazo. Usa siempre el mismo lado, por ejemplo el derecho.',
        source: 'Adaptado de los estándares de la ISAK.',
      },
      {
        key: 'thighCm',
        label: 'Muslo',
        unit: 'cm',
        min: 25,
        max: 110,
        howTo:
          'De pie, con el peso repartido entre ambas piernas. Mide a mitad de distancia entre el pliegue de la ingle y el borde superior de la rodilla, con la cinta perpendicular al muslo. Usa siempre el mismo lado.',
        source: 'Adaptado de los estándares de la ISAK.',
      },
    ],
  },
]

/** Flat list of every measurement definition, in display order. */
export const MEASUREMENTS = MEASUREMENT_GROUPS.flatMap((group) => group.measurements)

const DECIMAL_PATTERN = /^\d+(?:[.,]\d)?$/
const ANY_NUMBER_PATTERN = /^\d+(?:[.,]\d+)?$/
const EARLIEST_DATE = '1900-01-01'

const numberFormat = new Intl.NumberFormat('es', { maximumFractionDigits: 1 })
const changeFormat = new Intl.NumberFormat('es', { maximumFractionDigits: 1, signDisplay: 'exceptZero' })

/**
 * Formats a measurement value for display (Spanish decimal comma).
 * @param {number} value
 * @returns {string}
 */
export function formatMeasurement(value) {
  return numberFormat.format(value)
}

/**
 * Formats a difference between two measurements with its sign (+1,2 / −0,5).
 * @param {number} value
 * @returns {string}
 */
export function formatChange(value) {
  return changeFormat.format(value).replace('-', '−') // the minus sign, not a hyphen
}

/**
 * Difference between two recorded values, rounded to the one decimal they are
 * recorded with, so that 0.1 + 0.2 style leftovers never show.
 * @param {number} from
 * @param {number} to
 * @returns {number} to minus from
 */
export function measurementChange(from, to) {
  return Math.round((to - from) * 10) / 10
}

/**
 * Today's date in the device's local time zone, as YYYY-MM-DD.
 * @param {Date} [now]
 * @returns {string}
 */
export function todayIsoDate(now = new Date()) {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Validates one measurement as typed by the user.
 * Empty input is valid and means "not measured on this date".
 * @param {MeasurementDefinition} definition
 * @param {string} rawText
 * @returns {{ value: number | null, error: string | null }}
 */
export function validateMeasurement(definition, rawText) {
  const text = typeof rawText === 'string' ? rawText.trim() : ''
  if (!text) return { value: null, error: null }

  if (!ANY_NUMBER_PATTERN.test(text)) {
    return { value: null, error: 'Escribe solo números, por ejemplo 72,5.' }
  }
  // Range before precision: "1,75" for height (metres) should say "between
  // 100 and 250 cm", not "use one decimal", which would lead to a second error.
  const value = Number(text.replace(',', '.'))
  const { min, max, unit } = definition
  if (!Number.isFinite(value) || value < min || value > max) {
    return {
      value: null,
      error: `Revisa el valor: se esperan entre ${formatMeasurement(min)} y ${formatMeasurement(max)} ${unit}.`,
    }
  }
  if (!DECIMAL_PATTERN.test(text)) {
    return { value: null, error: 'Usa como máximo un decimal, por ejemplo 72,5.' }
  }
  return { value, error: null }
}

/**
 * True for an existing calendar day in YYYY-MM-DD form (rejects e.g. 2026-02-31,
 * which Date.parse silently accepts).
 * @param {string} text
 * @returns {boolean}
 */
function isRealCalendarDate(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)
  if (!match) return false
  const [year, month, day] = match.slice(1).map(Number)
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

/**
 * Validates the measurement date (YYYY-MM-DD, local time zone).
 * @param {string} rawDate
 * @param {Date} [now]
 * @returns {string | null} Spanish error message, or null when valid
 */
export function validateMeasurementDate(rawDate, now = new Date()) {
  const date = typeof rawDate === 'string' ? rawDate.trim() : ''
  if (!date) return 'Indica la fecha de la medición.'
  if (!isRealCalendarDate(date)) return 'Escribe una fecha válida.'
  if (date > todayIsoDate(now)) return 'La fecha no puede ser posterior a hoy.'
  if (date < EARLIEST_DATE) return 'Escribe una fecha válida.'
  return null
}

/**
 * Validates a whole entry. At least one measurement is required; empty fields
 * stay null and are never filled with previous values.
 *
 * @param {{ date: string, values: Partial<Record<MeasurementKey, string>> }} input  raw text
 * @param {Date} [now]
 * @returns {{
 *   valid: boolean,
 *   record: { recordedOn: string, measurements: Record<MeasurementKey, number | null> } | null,
 *   errors: Partial<Record<MeasurementKey | 'date', string>>,
 *   formError: string | null,
 * }}
 */
export function validateEntry({ date, values }, now = new Date()) {
  /** @type {Partial<Record<MeasurementKey | 'date', string>>} */
  const errors = {}
  /** @type {Record<string, number | null>} */
  const measurements = {}

  const dateError = validateMeasurementDate(date, now)
  if (dateError) errors.date = dateError

  for (const definition of MEASUREMENTS) {
    const { value, error } = validateMeasurement(definition, values?.[definition.key] ?? '')
    measurements[definition.key] = value
    if (error) errors[definition.key] = error
  }

  const hasErrors = Object.keys(errors).length > 0
  const measuredCount = Object.values(measurements).filter((value) => value !== null).length
  const formError =
    !hasErrors && measuredCount === 0 ? 'Escribe al menos una medida para continuar.' : null

  const valid = !hasErrors && !formError
  return {
    valid,
    record: valid ? { recordedOn: date.trim(), measurements } : null,
    errors,
    formError,
  }
}
