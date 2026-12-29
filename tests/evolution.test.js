/**
 * What the evolution of a measurement shows and how its chart is scaled
 * (src/services/evolution.js, src/utils/chartScale.js). Synthetic numbers.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { evolutionOf } from '../src/services/evolution.js'
import { fewValuesText } from '../src/components/evolutionPanel.js'
import { dateTicks, valueRange } from '../src/utils/chartScale.js'
import { dayNumber, isoFromDayNumber } from '../src/utils/date.js'

const NOW = new Date(2026, 11, 28, 23, 30) // local time, late in the day
const nothing = {
  weightKg: null, heightCm: null, chestCm: null, waistCm: null, hipCm: null, armCm: null, thighCm: null,
}
const record = (recordedOn, values) => ({ recordedOn, measurements: { ...nothing, ...values } })

/** Newest first, as listRecords returns them. */
const RECORDS = [
  record('2026-12-28', { weightKg: 78.3, waistCm: 88 }),
  record('2026-12-20', { waistCm: 89 }),
  record('2026-12-10', { weightKg: 79.1 }),
  record('2026-10-02', { weightKg: 81.2, waistCm: 92, heightCm: 172 }),
  record('2026-03-15', { weightKg: 84 }),
]
const dates = ({ points }) => points.map(({ recordedOn }) => recordedOn)

test('keeps the real values of one measurement inside the period, oldest first', () => {
  const { points } = evolutionOf(RECORDS, 'weightKg', 'mes', NOW)
  assert.deepEqual(points, [
    { recordedOn: '2026-12-10', value: 79.1 },
    { recordedOn: '2026-12-28', value: 78.3 },
  ])
})

test('each period goes back from today, both days included', () => {
  assert.deepEqual(dates(evolutionOf(RECORDS, 'waistCm', 'semana', NOW)), ['2026-12-28'])
  assert.deepEqual(dates(evolutionOf(RECORDS, 'weightKg', 'trimestre', NOW)), ['2026-10-02', '2026-12-10', '2026-12-28'])
  assert.deepEqual(dates(evolutionOf(RECORDS, 'weightKg', 'todo', NOW)), ['2026-03-15', '2026-10-02', '2026-12-10', '2026-12-28'])
  const edge = [record('2026-12-22', { weightKg: 70 }), record('2026-12-21', { weightKg: 71 })]
  assert.deepEqual(dates(evolutionOf(edge, 'weightKg', 'semana', NOW)), ['2026-12-22'])
})

test('the change is last minus first, without floating point leftovers', () => {
  assert.equal(evolutionOf(RECORDS, 'weightKg', 'mes', NOW).change, -0.8)
})

test('there is no change without two values', () => {
  assert.equal(evolutionOf(RECORDS, 'heightCm', 'todo', NOW).change, null)
  assert.equal(evolutionOf(RECORDS, 'hipCm', 'todo', NOW).change, null)
})

test('counts the values outside the period too, to suggest a longer one', () => {
  assert.equal(evolutionOf(RECORDS, 'weightKg', 'semana', NOW).total, 4)
})

test('the time axis covers the whole period, up to today', () => {
  const { from, to } = evolutionOf(RECORDS, 'weightKg', 'mes', NOW)
  assert.deepEqual([from, to], ['2026-11-28', '2026-12-28'])
})

test('for the whole history the time axis goes from the first value to the last', () => {
  const { from, to } = evolutionOf(RECORDS.slice(2), 'weightKg', 'todo', NOW)
  assert.deepEqual([from, to], ['2026-03-15', '2026-12-10'])
})

test('a value dated after today, with the clock set back, stays inside the axis', () => {
  const early = new Date(2026, 11, 15)
  assert.equal(evolutionOf(RECORDS, 'weightKg', 'mes', early).to, '2026-12-28')
})

test('calendar days as numbers: one per day, also across a clock change', () => {
  assert.equal(dayNumber('2026-03-30') - dayNumber('2026-03-28'), 2)
  assert.equal(isoFromDayNumber(dayNumber('2028-02-29')), '2028-02-29')
})

test('date ticks are whole days, evenly spaced, with both ends', () => {
  const iso = (ticks) => ticks.map(isoFromDayNumber)
  assert.deepEqual(iso(dateTicks(dayNumber('2026-11-28'), dayNumber('2026-12-28'), 4)), [
    '2026-11-28', '2026-12-08', '2026-12-18', '2026-12-28',
  ])
  assert.deepEqual(iso(dateTicks(dayNumber('2026-12-27'), dayNumber('2026-12-28'), 4)), ['2026-12-27', '2026-12-28'])
  assert.deepEqual(iso(dateTicks(dayNumber('2026-12-28'), dayNumber('2026-12-28'), 4)), ['2026-12-28'])
})

test('the vertical axis surrounds the values', () => {
  const { min, max } = valueRange([78, 90])
  assert.ok(min < 78 && max > 90)
  assert.equal((min + max) / 2, 84)
})

test('a few tenths never fill the vertical axis', () => {
  const { min, max } = valueRange([70, 70.4])
  assert.ok(max - min >= 5, `${max - min}`)
})

test('without enough values it says what is missing and where there are more', () => {
  const text = (count, total) =>
    fewValuesText({ points: Array(count).fill({}), total }, 'peso', 'el último mes')
  assert.equal(text(0, 0), 'No hay registros de peso en el último mes. Para ver un cambio hacen falta al menos dos.')
  assert.equal(text(1, 1), 'Solo hay un registro de peso en el último mes. Para ver un cambio hacen falta al menos dos.')
  assert.equal(
    text(0, 1),
    'No hay registros de peso en el último mes. En todo tu historial hay uno. Para ver un cambio hacen falta al menos dos.',
  )
  assert.equal(
    text(1, 5),
    'Solo hay un registro de peso en el último mes. En todo tu historial hay 5: elige un periodo más largo para verlos.',
  )
})
