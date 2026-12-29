/** Texts that explain what the avatar reflects (src/components/avatarSummary.js). */
import test from 'node:test'
import assert from 'node:assert/strict'
import { avatarFitText, avatarLimitsText } from '../src/components/avatarSummary.js'
import { MEASUREMENTS } from '../src/services/anthropometry.js'

/** Latest values as measurementRecords.latestValues returns them; synthetic numbers. */
const latest = (values, dates = {}) =>
  Object.fromEntries(
    MEASUREMENTS.map(({ key }) => [
      key,
      key in values ? { value: values[key], recordedOn: dates[key] ?? '2026-12-20' } : null,
    ]),
  )

const zones = (changes = {}) =>
  Object.fromEntries(
    MEASUREMENTS.map(({ key }) => [key, { status: 'fitted', target: 1, reached: 1, ...changes[key] }]),
  )

test('names the measurements behind the figure', () => {
  const all = { weightKg: 70, heightCm: 170, chestCm: 95, waistCm: 80, hipCm: 98, armCm: 30, thighCm: 55 }
  assert.equal(
    avatarFitText(latest(all)),
    'Se ajusta a tus medidas más recientes: peso, estatura, pecho, cintura, cadera, brazo y muslo.',
  )
})

test('says that zones without a measurement stay as in the base model', () => {
  assert.equal(
    avatarFitText(latest({ heightCm: 170, waistCm: 80, hipCm: 98 })),
    'Se ajusta a tus medidas más recientes: estatura, cintura y cadera. Sin medir: pecho, brazo y muslo. Ahí la figura queda como en el modelo base.',
  )
})

test('says that weight guides the zones without a measurement, but not the height', () => {
  assert.equal(
    avatarFitText(latest({ weightKg: 70, chestCm: 95, waistCm: 80, hipCm: 98, armCm: 30 })),
    'Se ajusta a tus medidas más recientes: peso, pecho, cintura, cadera y brazo. Sin medir: muslo. Ahí la figura se orienta por tu peso. Sin tu estatura, conserva la del modelo base.',
  )
})

test('warns when the measurements come from different dates', () => {
  const values = { heightCm: 170, chestCm: 95, waistCm: 80, hipCm: 98, armCm: 30, thighCm: 55 }
  assert.match(
    avatarFitText(latest(values, { heightCm: '2026-11-02' })),
    /cintura, cadera, brazo y muslo\. No todas son de la misma fecha\.$/,
  )
})

test('no limits, no text', () => {
  assert.equal(avatarLimitsText(zones()), '')
})

test('reports recorded and shown values when the model does not reach', () => {
  assert.equal(
    avatarLimitsText(zones({ waistCm: { status: 'limited', target: 170, reached: 157.63 } })),
    'Cintura: registraste 170 cm y la figura muestra 157,6 cm. Es un límite del modelo: tus registros no cambian.',
  )
})

test('for weight it speaks of volume, not of kilograms the figure does not have', () => {
  assert.equal(
    avatarLimitsText(zones({ weightKg: { status: 'limited', target: 190, reached: 109.4 } })),
    'Peso: la figura no alcanza el volumen que le corresponde. Es un límite del modelo: tus registros no cambian.',
  )
})
