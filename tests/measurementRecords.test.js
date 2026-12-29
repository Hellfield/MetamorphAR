/** Which values the avatar takes from the saved records (src/services/measurementRecords.js). */
import test from 'node:test'
import assert from 'node:assert/strict'
import { latestValues, withoutDates } from '../src/services/measurementRecords.js'

const nothing = {
  weightKg: null, heightCm: null, chestCm: null, waistCm: null, hipCm: null, armCm: null, thighCm: null,
}

test('the avatar uses the latest value of each measurement and null for the rest', () => {
  // Newest first, as listRecords returns them; synthetic numbers.
  const records = [
    { recordedOn: '2026-12-20', measurements: { ...nothing, weightKg: 70, waistCm: 84 } },
    { recordedOn: '2026-11-02', measurements: { ...nothing, weightKg: 72, hipCm: 99, heightCm: 168 } },
  ]
  assert.deepEqual(withoutDates(latestValues(records)), {
    ...nothing, weightKg: 70, heightCm: 168, waistCm: 84, hipCm: 99,
  })
})
