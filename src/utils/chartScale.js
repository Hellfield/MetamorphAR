/** Scales of the evolution chart (modules/charts.js): plain numbers, no drawing. */

/**
 * Smallest height of the vertical axis, in kg or cm, so that a difference of a
 * few tenths is not drawn as a big change.
 */
const MIN_SPAN = 5

/** Room above and below the values, as a fraction of their span. */
const MARGIN = 0.15

/**
 * Range of the vertical axis. It surrounds the values instead of starting at
 * zero, where the changes of a body could not be seen.
 * @param {number[]} values  at least one
 * @returns {{ min: number, max: number }}
 */
export function valueRange(values) {
  const low = Math.min(...values)
  const high = Math.max(...values)
  const middle = (low + high) / 2
  const half = Math.max((high - low) * (0.5 + MARGIN), MIN_SPAN / 2)
  return { min: middle - half, max: middle + half }
}

/**
 * Up to `count` whole days, evenly spaced, that always include both ends.
 * @param {number} from  day number, see utils/date.js
 * @param {number} to
 * @param {number} count  at least 2
 * @returns {number[]}
 */
export function dateTicks(from, to, count) {
  const steps = Math.min(count - 1, to - from)
  if (steps < 1) return [from]
  return Array.from({ length: steps + 1 }, (_, i) => Math.round(from + (i * (to - from)) / steps))
}
