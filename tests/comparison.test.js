/**
 * Comparing two records (src/services/comparison.js) and the texts that say
 * what their avatars show (src/components/avatarSummary.js). Synthetic numbers.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { changePair, compareRecords, initialPair, recordLabels } from '../src/services/comparison.js'
import { comparedAvatarsText } from '../src/components/avatarSummary.js'
import { formatChange } from '../src/services/anthropometry.js'

const nothing = {
  weightKg: null, heightCm: null, chestCm: null, waistCm: null, hipCm: null, armCm: null, thighCm: null,
}
const record = (id, recordedOn, values = {}) => ({ id, recordedOn, measurements: { ...nothing, ...values } })
const pair = (first, second) => ({ first, second })

/** Newest first, as listRecords returns them: d is the newest and a the oldest. */
const DATES = [
  record('d', '2026-12-28'),
  record('c', '2026-12-01'),
  record('b', '2026-11-01'),
  record('a', '2026-10-01'),
]

test('starts with the oldest and the newest record', () => {
  assert.deepEqual(initialPair(DATES), pair('a', 'd'))
  assert.equal(initialPair(DATES.slice(0, 1)), null)
  assert.equal(initialPair([]), null)
})

test('choosing a record that keeps the order moves only that side', () => {
  assert.deepEqual(changePair(DATES, pair('a', 'd'), 'first', 'c'), pair('c', 'd'))
  assert.deepEqual(changePair(DATES, pair('a', 'd'), 'second', 'b'), pair('a', 'b'))
})

test('the other side gives way so that the first record is always the older one', () => {
  assert.deepEqual(changePair(DATES, pair('a', 'b'), 'first', 'c'), pair('c', 'd'))
  assert.deepEqual(changePair(DATES, pair('a', 'b'), 'first', 'b'), pair('b', 'c'))
  assert.deepEqual(changePair(DATES, pair('c', 'd'), 'second', 'b'), pair('a', 'b'))
})

test('tells apart the records of the same day, in the order they were saved', () => {
  const labels = recordLabels([record('z', '2026-12-28'), record('y', '2026-12-28'), record('x', '2026-12-01')])
  assert.equal(labels.get('x'), '1 dic 2026')
  assert.equal(labels.get('y'), '28 dic 2026, registro 1')
  assert.equal(labels.get('z'), '28 dic 2026, registro 2')
})

test('lists the measurements taken on either date and subtracts only those taken on both', () => {
  const records = [
    record('new', '2026-12-28', { weightKg: 78.3, waistCm: 88, armCm: 31 }),
    record('old', '2026-10-02', { weightKg: 81.2, waistCm: 88, heightCm: 172 }),
  ]
  const { rows, unmeasured } = compareRecords(records, pair('old', 'new'))
  assert.deepEqual(
    rows.map(({ measurement, first, second, change }) => [measurement.key, first, second, change]),
    [
      ['weightKg', 81.2, 78.3, -2.9],
      ['heightCm', 172, null, null],
      ['waistCm', 88, 88, 0],
      ['armCm', null, 31, null],
    ],
  )
  assert.deepEqual(unmeasured.map(({ key }) => key), ['chestCm', 'hipCm', 'thighCm'])
})

test('a change is written with its sign, and no change without one', () => {
  assert.equal(formatChange(1.5), '+1,5')
  assert.equal(formatChange(-6.1), '−6,1')
  assert.equal(formatChange(0), '0')
})

test('both avatars take their shape from the measurements taken on both dates', () => {
  const records = [
    record('new', '2026-12-28', { weightKg: 78, heightCm: 172, waistCm: 88, armCm: 31 }),
    record('old', '2026-10-02', { weightKg: 81, heightCm: 171, waistCm: 92, hipCm: 104 }),
  ]
  const { avatars } = compareRecords(records, pair('old', 'new'))
  assert.deepEqual(avatars.first, { ...nothing, weightKg: 81, heightCm: 171, waistCm: 92 })
  assert.deepEqual(avatars.second, { ...nothing, weightKg: 78, heightCm: 172, waistCm: 88 })
  assert.equal(avatars.stature, null)
})

test('a stature recorded on only one of the dates is used for both', () => {
  const records = [
    record('new', '2026-12-28', { waistCm: 88 }),
    record('old', '2026-10-02', { waistCm: 92, heightCm: 171 }),
  ]
  const { avatars } = compareRecords(records, pair('old', 'new'))
  assert.equal(avatars.first.heightCm, 171)
  assert.equal(avatars.second.heightCm, 171)
  assert.deepEqual(avatars.stature, { value: 171, recordedOn: '2026-10-02' })
})

test('without a stature on either date, both use the latest one of the history', () => {
  const records = [
    record('new', '2026-12-28', { waistCm: 88 }),
    record('old', '2026-10-02', { waistCm: 92 }),
    record('older', '2026-05-02', { heightCm: 170 }),
    record('oldest', '2026-01-02', { heightCm: 169 }),
  ]
  const { avatars } = compareRecords(records, pair('old', 'new'))
  assert.equal(avatars.first.heightCm, 170)
  assert.equal(avatars.second.heightCm, 170)
  assert.deepEqual(avatars.stature, { value: 170, recordedOn: '2026-05-02' })
})

test('there are no avatars to compare without a measurement other than stature on both dates', () => {
  const records = [
    record('new', '2026-12-28', { heightCm: 172, waistCm: 88 }),
    record('old', '2026-10-02', { heightCm: 172, weightKg: 81 }),
  ]
  assert.equal(compareRecords(records, pair('old', 'new')).avatars, null)
})

test('names what shapes the avatars and what guides the rest', () => {
  const records = [
    record('new', '2026-12-28', { weightKg: 78, heightCm: 172, waistCm: 88, armCm: 31 }),
    record('old', '2026-10-02', { weightKg: 81, heightCm: 171, waistCm: 92, hipCm: 104 }),
  ]
  assert.equal(
    comparedAvatarsText(compareRecords(records, pair('old', 'new')).avatars),
    'Los dos se ajustan a lo que mediste en ambas fechas: peso, estatura y cintura. El resto de la figura (pecho, cadera, brazo y muslo) se orienta por tu peso.',
  )
})

test('says where a shared stature comes from', () => {
  const measured = { chestCm: 100, waistCm: 90, hipCm: 100, armCm: 30, thighCm: 55 }
  const records = [
    record('new', '2026-12-28', measured),
    record('old', '2026-10-02', { ...measured, heightCm: 171 }),
  ]
  assert.equal(
    comparedAvatarsText(compareRecords(records, pair('old', 'new')).avatars),
    'Los dos se ajustan a lo que mediste en ambas fechas: pecho, cintura, cadera, brazo y muslo. Los dos usan tu estatura del 2 oct 2026.',
  )
})

test('says that zones without weight, and an unknown stature, stay as in the base model', () => {
  const records = [record('new', '2026-12-28', { waistCm: 88 }), record('old', '2026-10-02', { waistCm: 92 })]
  assert.equal(
    comparedAvatarsText(compareRecords(records, pair('old', 'new')).avatars),
    'Los dos se ajustan a lo que mediste en ambas fechas: cintura. El resto de la figura (pecho, cadera, brazo y muslo) queda como en el modelo base. Sin tu estatura, conservan la del modelo base.',
  )
})
