/**
 * Measurement-driven deformation of the avatar. Pure math: it knows nothing
 * about Three.js or the interface.
 *
 * There is no table of coefficients. The avatar's own mesh is measured with a
 * virtual tape, at the levels where the app asks people to measure themselves,
 * and the morph influences are searched (least squares) until those girths
 * match the recorded centimetres. If the model changes, the measuring changes
 * with it.
 *
 *   - Height sets the height keys directly.
 *   - Each girth moves only the keys of its own zone. A zone without a
 *     measurement keeps the shape of the base model, except for the smooth
 *     transition with its neighbours.
 *   - Weight, only when recorded, guides the general volume of the figure
 *     (volume of the mesh times an average body density). Girths win over it.
 *   - A girth beyond the model leaves its zone at the limit; the others are
 *     still matched.
 *
 * The result is an approximate representation: five girths do not determine a
 * body, and this is not a validated anthropometric model. Method, error and
 * limits are documented in docs/DEVELOPMENT.md.
 */

/**
 * Average density used to turn the volume of the mesh into a weight. Rounded on
 * purpose: a person's density changes with breathing and body composition, and
 * the weight only guides the figure.
 */
export const BODY_DENSITY_KG_PER_L = 1

const UP = [0, 1, 0]

/**
 * Where the tape goes on the base model, in metres (Y up, front towards +Z,
 * feet at 0), and the direction it is perpendicular to. They follow the
 * how-to-measure texts of services/anthropometry.js.
 */
export const AVATAR_TAPES = Object.freeze({
  chestCm: { center: [0, 1.21, 0.035], normal: UP }, // mid-sternum, just below the armpits
  waistCm: { center: [0, 1.04, 0.04], normal: UP }, // between the last rib and the iliac crest
  hipCm: { center: [0, 0.85, 0.015], normal: UP }, // most prominent part of the buttocks
  armCm: { center: [0.2125, 1.23, -0.0065], normal: normalize([0.085, -0.26, -0.013]) }, // mid-arm
  thighCm: { center: [0.101, 0.68, 0.0125], normal: UP }, // mid-thigh
})

/** Pair of morph targets (`<zone>_plus`, `<zone>_minus`) behind each measurement. */
const ZONES = Object.freeze({
  weightKg: 'weight',
  heightCm: 'height',
  chestCm: 'chest',
  waistCm: 'waist',
  hipCm: 'hips',
  armCm: 'arms',
  thighCm: 'thighs',
})

const GIRTH_KEYS = Object.keys(AVATAR_TAPES)

// Least squares: a residual of 1 is one of these tolerances, and also one full
// unit of influence. Girths are followed closely; the weight only roughly.
const GIRTH_TOLERANCE_CM = 0.1
const WEIGHT_TOLERANCE_KG = 5
const MAX_STEPS = 40
const SMALLEST_GAIN = 1e-4 // stop when a step improves less than this
const DERIVATIVE_STEP = 0.01

/** Largest difference, in cm, between recorded and shown before it is reported. */
const REPORTED_DIFFERENCE_CM = 0.5

/**
 * @typedef {import('../services/anthropometry.js').MeasurementKey} MeasurementKey
 *
 * @typedef {object} AvatarBody  closed triangle mesh, in metres
 * @property {ArrayLike<number>} position  x, y, z of each vertex
 * @property {ArrayLike<number>} index
 * @property {Record<string, ArrayLike<number>>} morphs  displacement of each vertex, by morph target
 *
 * @typedef {object} FittedZone
 * @property {'missing' | 'fitted' | 'limited'} status  `limited`: the model does not reach the target
 * @property {number | null} target  recorded value, or null when there is none
 * @property {number} reached  value measured on the fitted avatar
 *
 * @typedef {object} AvatarFit
 * @property {Record<string, number>} influences  0 to 1, by morph target name
 * @property {Record<MeasurementKey, FittedZone>} zones
 *
 * @typedef {object} AvatarFitter
 * @property {(influences?: Record<string, number>) => Record<MeasurementKey, number>} measure
 * @property {(measurements: Partial<Record<MeasurementKey, number | null>>) => AvatarFit} fit
 * @property {(key: MeasurementKey, influences?: Record<string, number>) => number[][]} outline
 *   points of the body under the tape of a girth, as [x, y, z] in metres
 */

/**
 * Prepares an avatar mesh for measuring and fitting.
 * @param {AvatarBody} body
 * @returns {AvatarFitter}
 */
export function createAvatarFitter(body) {
  const rings = Object.fromEntries(
    GIRTH_KEYS.map((key) => [key, cutRing(body, AVATAR_TAPES[key])]),
  )
  const { top, bottom } = extremes(body.position)

  function heightCm(influences) {
    const y = (vertex) => {
      let value = body.position[3 * vertex + 1]
      for (const [name, influence] of activeMorphs(influences)) {
        value += influence * body.morphs[name][3 * vertex + 1]
      }
      return value
    }
    return (y(top) - y(bottom)) * 100
  }

  function measure(influences = {}) {
    const values = { weightKg: weightKg(body, influences), heightCm: heightCm(influences) }
    for (const key of GIRTH_KEYS) values[key] = girthCm(rings[key], influences)
    return values
  }

  function outline(key, influences = {}) {
    const ring = displaced(rings[key].base, rings[key].morphs, influences)
    return Array.from({ length: ring.length / 3 }, (_, i) => [...ring.subarray(3 * i, 3 * i + 3)])
  }

  function fitHeight(target) {
    const base = heightCm({})
    const zone = target >= base ? 'height_plus' : 'height_minus'
    const reach = heightCm({ [zone]: 1 }) - base
    const share = reach === 0 ? 0 : Math.min(1, (target - base) / reach)
    return zone === 'height_plus' ? share : -share
  }

  function fit(measurements) {
    const target = (key) => (Number.isFinite(measurements[key]) ? measurements[key] : null)
    /** Signed influence of each zone: positive uses the `_plus` key, negative the `_minus` one. */
    const shape = Object.fromEntries(Object.values(ZONES).map((zone) => [zone, 0]))
    if (target('heightCm') !== null) shape.height = fitHeight(target('heightCm'))

    const useWeight = target('weightKg') !== null
    let girths = GIRTH_KEYS.filter((key) => target(key) !== null)

    /** Searches the zones of `girths`, and the general volume, from where they are. */
    function search() {
      const zones = girths.map((key) => ZONES[key])
      if (useWeight) zones.push(ZONES.weightKg)
      const withValues = (values) => ({
        ...shape,
        ...Object.fromEntries(zones.map((zone, i) => [zone, values[i]])),
      })
      /** Differences with the recorded values, in tolerances. */
      const residuals = (values) => {
        const influences = toInfluences(withValues(values))
        const list = girths.map(
          (key) => (girthCm(rings[key], influences) - target(key)) / GIRTH_TOLERANCE_CM,
        )
        if (useWeight) {
          list.push((weightKg(body, influences) - target('weightKg')) / WEIGHT_TOLERANCE_KG)
        }
        return list
      }
      Object.assign(shape, withValues(leastSquares(zones.map((zone) => shape[zone]), residuals)))
    }

    /** The girth that is farthest beyond the model, if any. */
    function farthestBeyond() {
      const influences = toInfluences(shape)
      return girths
        .filter((key) => Math.abs(shape[ZONES[key]]) === 1)
        .map((key) => ({ key, distance: Math.abs(target(key) - girthCm(rings[key], influences)) }))
        .filter(({ distance }) => distance > REPORTED_DIFFERENCE_CM)
        .sort((a, b) => b.distance - a.distance)[0]
    }

    search()
    // Chasing a girth the model does not reach would spoil the others: leave its
    // zone at the limit and search again without it.
    for (let beyond = farthestBeyond(); beyond; beyond = farthestBeyond()) {
      girths = girths.filter((key) => key !== beyond.key)
      search()
    }

    const influences = toInfluences(shape)
    const reached = measure(influences)
    const report = Object.fromEntries(
      Object.keys(ZONES).map((key) => [
        key,
        {
          status: zoneStatus(key, target(key), reached[key], shape[ZONES[key]]),
          target: target(key),
          reached: reached[key],
        },
      ]),
    )
    return { influences, zones: report }
  }

  return { measure, fit, outline }
}

function zoneStatus(key, target, reached, influence) {
  if (target === null) return 'missing'
  // Weight is a guide: it only counts as out of reach when its own key is at
  // the limit and the figure still needs more (or less) volume.
  if (key === 'weightKg') {
    const missing = target - reached
    const atLimit = Math.abs(influence) === 1 && Math.sign(missing) === Math.sign(influence)
    return atLimit && Math.abs(missing) > WEIGHT_TOLERANCE_KG ? 'limited' : 'fitted'
  }
  return Math.abs(target - reached) > REPORTED_DIFFERENCE_CM ? 'limited' : 'fitted'
}

/** Signed values per zone to morph influences: never both keys of a pair. */
function toInfluences(shape) {
  const influences = {}
  for (const [zone, value] of Object.entries(shape)) {
    influences[`${zone}_plus`] = Math.max(0, value)
    influences[`${zone}_minus`] = Math.max(0, -value)
  }
  return influences
}

function activeMorphs(influences) {
  return Object.entries(influences).filter(([, influence]) => influence !== 0)
}

/* ---------- Virtual tape ---------- */

/**
 * Cuts the base mesh with the plane of a tape and keeps the closed contour
 * around its centre (at chest height the plane also cuts the arms). Each point
 * of the contour lies on an edge of the mesh, so it moves with the morph
 * targets and the mesh does not have to be cut again.
 */
function cutRing({ position, index, morphs }, { center, normal }) {
  const distance = (vertex) =>
    (position[3 * vertex] - center[0]) * normal[0] +
    (position[3 * vertex + 1] - center[1]) * normal[1] +
    (position[3 * vertex + 2] - center[2]) * normal[2]

  /** Points of the cut by their coordinates: vertices repeated along a seam give the same one. */
  const points = new Map()
  const contours = new DisjointSets()

  const crossing = (a, b) => {
    // Same order for both triangles that share the edge, to get the same digits.
    const [from, to] = comesBefore(position, a, b) ? [a, b] : [b, a]
    const fromDistance = distance(from)
    const share = fromDistance / (fromDistance - distance(to))
    const at = (values, axis) =>
      values[3 * from + axis] + share * (values[3 * to + axis] - values[3 * from + axis])
    const place = [at(position, 0), at(position, 1), at(position, 2)]
    const id = place.join()
    if (!points.has(id)) {
      points.set(id, { place, move: (values) => [at(values, 0), at(values, 1), at(values, 2)] })
    }
    return id
  }

  for (let i = 0; i < index.length; i += 3) {
    const corners = [index[i], index[i + 1], index[i + 2]]
    const above = corners.map((vertex) => distance(vertex) >= 0)
    if (above[0] === above[1] && above[1] === above[2]) continue
    const ends = []
    for (let side = 0; side < 3; side += 1) {
      const next = (side + 1) % 3
      if (above[side] !== above[next]) ends.push(crossing(corners[side], corners[next]))
    }
    contours.join(ends[0], ends[1])
  }

  let ring = null
  for (const ids of contours.groups()) {
    const contour = ids.map((id) => points.get(id))
    const middle = [0, 1, 2].map(
      (axis) => contour.reduce((sum, { place }) => sum + place[axis], 0) / contour.length,
    )
    const offset = Math.hypot(...middle.map((value, axis) => value - center[axis]))
    if (!ring || offset < ring.offset) ring = { offset, contour }
  }
  if (!ring) throw new Error('avatarFit: the tape does not touch the model')

  const flat = (values) => Float64Array.from(ring.contour.flatMap(({ move }) => move(values)))
  const base = flat(position)
  return {
    base,
    morphs: Object.fromEntries(Object.entries(morphs).map(([name, values]) => [name, flat(values)])),
    span: planeSpan(base, normal),
  }
}

function comesBefore(position, a, b) {
  for (let axis = 0; axis < 3; axis += 1) {
    const difference = position[3 * a + axis] - position[3 * b + axis]
    if (difference !== 0) return difference < 0
  }
  return true
}

/** Four points of the ring, opposite in pairs, that tell the plane of the ring once it moves. */
function planeSpan(ring, normal) {
  const farthest = (axis) => {
    let low = 0
    let high = 0
    const along = (i) => ring[i] * axis[0] + ring[i + 1] * axis[1] + ring[i + 2] * axis[2]
    for (let i = 3; i < ring.length; i += 3) {
      if (along(i) < along(low)) low = i
      if (along(i) > along(high)) high = i
    }
    return [low, high]
  }
  return planeAxes(normal).map(farthest)
}

/** Two perpendicular directions inside the plane with this normal. */
function planeAxes(normal) {
  const reference = Math.abs(normal[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]
  const first = normalize(cross(reference, normal))
  return [first, cross(normal, first)]
}

/** Length of a tape pulled around the ring: it bridges hollows, so it is a convex hull. */
function girthCm({ base, morphs, span }, influences) {
  const ring = displaced(base, morphs, influences)
  const [across, along] = span.map(([low, high]) => [
    ring[high] - ring[low],
    ring[high + 1] - ring[low + 1],
    ring[high + 2] - ring[low + 2],
  ])
  const [u, v] = planeAxes(normalize(cross(across, along)))
  const flat = []
  for (let i = 0; i < ring.length; i += 3) {
    flat.push([
      ring[i] * u[0] + ring[i + 1] * u[1] + ring[i + 2] * u[2],
      ring[i] * v[0] + ring[i + 1] * v[1] + ring[i + 2] * v[2],
    ])
  }
  return hullPerimeter(flat) * 100
}

/** Perimeter of the convex hull (Andrew's monotone chain). */
function hullPerimeter(points) {
  points.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const halfLength = (ordered) => {
    const chain = []
    for (const point of ordered) {
      while (chain.length > 1 && turn(chain.at(-2), chain.at(-1), point) <= 0) chain.pop()
      chain.push(point)
    }
    let length = 0
    for (let i = 1; i < chain.length; i += 1) {
      length += Math.hypot(chain[i][0] - chain[i - 1][0], chain[i][1] - chain[i - 1][1])
    }
    return length
  }
  return halfLength(points) + halfLength(points.toReversed())
}

/* ---------- Volume and height ---------- */

/** Volume of the closed mesh (sum of signed tetrahedra) times the body density. */
function weightKg({ position, index, morphs }, influences) {
  const p = displaced(position, morphs, influences)
  let sixfold = 0
  for (let i = 0; i < index.length; i += 3) {
    const a = 3 * index[i]
    const b = 3 * index[i + 1]
    const c = 3 * index[i + 2]
    sixfold +=
      p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) +
      p[a + 1] * (p[b + 2] * p[c] - p[b] * p[c + 2]) +
      p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c])
  }
  return (sixfold / 6) * 1000 * BODY_DENSITY_KG_PER_L
}

function displaced(base, morphs, influences) {
  const result = Float64Array.from(base)
  for (const [name, influence] of activeMorphs(influences)) {
    const morph = morphs[name]
    for (let i = 0; i < result.length; i += 1) result[i] += influence * morph[i]
  }
  return result
}

/** Highest and lowest vertices of the base model. */
function extremes(position) {
  let top = 0
  let bottom = 0
  for (let vertex = 1; vertex < position.length / 3; vertex += 1) {
    if (position[3 * vertex + 1] > position[3 * top + 1]) top = vertex
    if (position[3 * vertex + 1] < position[3 * bottom + 1]) bottom = vertex
  }
  return { top, bottom }
}

/* ---------- Search ---------- */

/**
 * Smallest values between -1 and 1 whose residuals are closest to zero
 * (Levenberg-Marquardt). Each value counts as one more residual, so zones do
 * not move more than the measurements ask for.
 *
 * @param {number[]} start
 * @param {(values: number[]) => number[]} residuals
 * @returns {number[]}
 */
function leastSquares(start, residuals) {
  let values = start
  let current = residuals(values)
  let damping = 1
  const cost = (list, at) => sumOfSquares(list) + sumOfSquares(at)

  for (let step = 0; step < MAX_STEPS; step += 1) {
    // Positive and negative values use different morph targets, so the slopes
    // change at zero: during a step each value stays on one side of it.
    const free = values.flatMap((value, i) => {
      for (const side of value === 0 ? [1, -1] : [Math.sign(value)]) {
        const change = side * DERIVATIVE_STEP
        const slope = residuals(values.with(i, value + change)).map(
          (residual, row) => (residual - current[row]) / change,
        )
        const gradient = dot(slope, current) + value
        const outwards = gradient * side < 0
        if (Math.abs(value) === 1 && outwards) return [] // at its limit
        if (value !== 0 || outwards) return [{ i, side, slope, gradient }]
      }
      return []
    })
    if (free.length === 0) break

    const matrix = free.map((a) =>
      free.map((b) => dot(a.slope, b.slope) + (a === b ? 1 + damping : 0)),
    )
    const change = solveLinear(matrix, free.map(({ gradient }) => -gradient))
    const next = [...values]
    free.forEach(({ i, side }, k) => {
      const size = Math.max(0, Math.min(1, (values[i] + change[k]) * side))
      next[i] = size === 0 ? 0 : size * side
    })

    const nextResiduals = residuals(next)
    const gain = cost(current, values) - cost(nextResiduals, next)
    if (gain > 0) {
      values = next
      current = nextResiduals
      damping /= 5
      if (gain < SMALLEST_GAIN) break
    } else {
      damping *= 5
      if (damping > 1e9) break
    }
  }
  return values
}

/** Gaussian elimination with partial pivoting. */
function solveLinear(matrix, right) {
  const rows = matrix.map((row, i) => [...row, right[i]])
  const size = rows.length
  for (let column = 0; column < size; column += 1) {
    let pivot = column
    for (let row = column + 1; row < size; row += 1) {
      if (Math.abs(rows[row][column]) > Math.abs(rows[pivot][column])) pivot = row
    }
    ;[rows[column], rows[pivot]] = [rows[pivot], rows[column]]
    for (let row = 0; row < size; row += 1) {
      if (row === column) continue
      const factor = rows[row][column] / rows[column][column]
      for (let i = column; i <= size; i += 1) rows[row][i] -= factor * rows[column][i]
    }
  }
  return rows.map((row, i) => row[size] / row[i])
}

/** Union-find over any kind of id. */
class DisjointSets {
  #parent = new Map()

  #root(id) {
    if (!this.#parent.has(id)) this.#parent.set(id, id)
    let root = id
    while (this.#parent.get(root) !== root) root = this.#parent.get(root)
    this.#parent.set(id, root)
    return root
  }

  join(a, b) {
    this.#parent.set(this.#root(a), this.#root(b))
  }

  groups() {
    const groups = new Map()
    for (const id of this.#parent.keys()) {
      const root = this.#root(id)
      if (!groups.has(root)) groups.set(root, [])
      groups.get(root).push(id)
    }
    return [...groups.values()]
  }
}

function sumOfSquares(list) {
  return list.reduce((sum, value) => sum + value * value, 0)
}

function dot(a, b) {
  return a.reduce((sum, value, i) => sum + value * b[i], 0)
}

function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
}

function normalize(a) {
  const length = Math.hypot(...a)
  return a.map((value) => value / length)
}
