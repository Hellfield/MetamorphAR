/**
 * Tests of the measurement-driven deformation (src/modules/avatarFit.js).
 * Run with `npm test`. They use a toy body made of cylinders, whose girths and
 * volume are known exactly, so the virtual tape is checked against geometry and
 * not against itself.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { AVATAR_TAPES, BODY_DENSITY_KG_PER_L, createAvatarFitter } from '../src/modules/avatarFit.js'

const SIDES = 64
const TRUNK = { radius: 0.15, from: 0.8, to: 1.45 }
const LEG = { radius: 0.08, from: 0, to: 0.78 }
const ARM = { radius: 0.045, half: 0.15 }

/** Perimeter in cm of a regular polygon with SIDES sides inscribed in a circle. */
const polygonCm = (radius) => 2 * SIDES * radius * Math.sin(Math.PI / SIDES) * 100
/** Area in m² of the same polygon. */
const polygonArea = (radius) => (SIDES / 2) * radius ** 2 * Math.sin((2 * Math.PI) / SIDES)

const near = (actual, expected, tolerance, message) =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${message ?? 'value'}: expected ${expected} ± ${tolerance}, got ${actual}`,
  )

/** 1 at `mid`, linear down to 0 at `low` and `high`. */
const tent = (y, low, mid, high) =>
  Math.max(0, y <= mid ? (y - low) / (mid - low) : (high - y) / (high - mid))

/** Closed cylinder around an axis through `center`, with a ring of vertices every centimetre. */
function cylinder({ center, axis, radius, from, to, part }) {
  const rings = Math.round((to - from) * 100)
  const length = Math.hypot(...axis)
  const n = axis.map((value) => value / length)
  const reference = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]
  const u = normalize(cross(reference, n))
  const v = cross(n, u)
  const vertices = []
  const triangles = []
  for (let ring = 0; ring <= rings; ring += 1) {
    const along = from + ((to - from) * ring) / rings
    const axisPoint = center.map((value, i) => value + n[i] * along)
    for (let side = 0; side < SIDES; side += 1) {
      const angle = (2 * Math.PI * side) / SIDES
      const radial = u.map((value, i) => value * Math.cos(angle) + v[i] * Math.sin(angle))
      vertices.push({ point: axisPoint.map((value, i) => value + radial[i] * radius), radial, radius, part })
    }
  }
  const at = (ring, side) => ring * SIDES + (side % SIDES)
  for (let ring = 0; ring < rings; ring += 1) {
    for (let side = 0; side < SIDES; side += 1) {
      triangles.push([at(ring, side), at(ring, side + 1), at(ring + 1, side + 1)])
      triangles.push([at(ring, side), at(ring + 1, side + 1), at(ring + 1, side)])
    }
  }
  for (const [ring, flip] of [[0, true], [rings, false]]) {
    const along = ring === 0 ? from : to
    vertices.push({ point: center.map((value, i) => value + n[i] * along), radial: [0, 0, 0], radius: 0, part })
    const middle = vertices.length - 1
    for (let side = 0; side < SIDES; side += 1) {
      const pair = [at(ring, side), at(ring, side + 1)]
      triangles.push(flip ? [middle, pair[1], pair[0]] : [middle, pair[0], pair[1]])
    }
  }
  return { vertices, triangles }
}

function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
}

function normalize(a) {
  const length = Math.hypot(...a)
  return a.map((value) => value / length)
}

/** Joins the parts and builds the morph displacements, vertex by vertex. */
function assemble(parts, morphFunctions) {
  const vertices = []
  const index = []
  for (const part of parts) {
    const offset = vertices.length
    vertices.push(...part.vertices)
    for (const triangle of part.triangles) index.push(...triangle.map((i) => i + offset))
  }
  const flat = (values) => Float32Array.from(values.flat())
  return {
    position: flat(vertices.map(({ point }) => point)),
    index: Uint32Array.from(index),
    morphs: Object.fromEntries(
      Object.entries(morphFunctions).map(([name, displace]) => [name, flat(vertices.map(displace))]),
    ),
  }
}

const radially = (fraction) => ({ radial, radius }) => radial.map((value) => value * radius * fraction)
const still = [0, 0, 0]

/** Toy body: trunk, two legs and two arms, placed where the avatar's tapes go. */
function toyParts() {
  const { chestCm, armCm, thighCm } = AVATAR_TAPES
  const mirrored = ([x, y, z]) => [-x, y, z]
  const level = (y) => ({ from: -y, to: -y })
  const vertical = (center, { radius, from, to }, part) =>
    cylinder({
      center,
      axis: [0, 1, 0],
      radius,
      from: level(center[1]).from + from,
      to: level(center[1]).to + to,
      part,
    })
  const arm = (center, axis) =>
    cylinder({ center, axis, radius: ARM.radius, from: -ARM.half, to: ARM.half, part: 'arm' })
  return [
    vertical(chestCm.center, TRUNK, 'trunk'),
    vertical(thighCm.center, LEG, 'leg'),
    vertical(mirrored(thighCm.center), LEG, 'leg'),
    arm(armCm.center, armCm.normal),
    arm(mirrored(armCm.center), mirrored(armCm.normal)),
  ]
}

function toyMorphs() {
  const chest = AVATAR_TAPES.chestCm.center[1]
  const waist = AVATAR_TAPES.waistCm.center[1]
  const hip = AVATAR_TAPES.hipCm.center[1]
  const on = (part, displace) => (vertex) => (vertex.part === part ? displace(vertex) : still)
  const band = (fraction, low, mid, high) => (vertex) =>
    radially(fraction * tent(vertex.point[1], low, mid, high))(vertex)
  return {
    chest_plus: on('trunk', band(0.4, waist, chest, 1.45)),
    chest_minus: on('trunk', band(-0.25, waist, chest, 1.45)),
    waist_plus: on('trunk', band(0.5, hip, waist, chest)),
    waist_minus: on('trunk', band(-0.25, hip, waist, chest)),
    hips_plus: on('trunk', band(0.4, 0.5, hip, waist)),
    hips_minus: on('trunk', band(-0.25, 0.5, hip, waist)),
    thighs_plus: on('leg', radially(0.5)),
    thighs_minus: on('leg', radially(-0.25)),
    arms_plus: on('arm', radially(0.5)),
    arms_minus: on('arm', radially(-0.25)),
    weight_plus: radially(0.5),
    weight_minus: radially(-0.25),
    height_plus: ({ point }) => [0, point[1] * 0.2, 0],
    height_minus: ({ point }) => [0, point[1] * -0.2, 0],
  }
}

const toyBody = () => assemble(toyParts(), toyMorphs())
const toyFitter = () => createAvatarFitter(toyBody())

test('the tape measures the perimeter of each body part, in cm', () => {
  const base = toyFitter().measure()
  near(base.chestCm, polygonCm(TRUNK.radius), 0.01, 'chest')
  near(base.waistCm, polygonCm(TRUNK.radius), 0.01, 'waist')
  near(base.hipCm, polygonCm(TRUNK.radius), 0.01, 'hip')
  near(base.thighCm, polygonCm(LEG.radius), 0.01, 'thigh')
  near(base.armCm, polygonCm(ARM.radius), 0.01, 'arm, perpendicular to an inclined arm')
  near(base.heightCm, TRUNK.to * 100, 0.001, 'height')
})

test('the tape bridges hollows instead of following them', () => {
  // A notch pushed into the front of the trunk.
  const notch = ({ radial, radius }) => (radial[2] > 0.95 ? [0, 0, -radius * 0.6] : still)
  const body = assemble(toyParts(), { ...toyMorphs(), waist_minus: notch })
  const fitter = createAvatarFitter(body)
  const notched = fitter.measure({ waist_minus: 1 }).waistCm
  // The hull keeps the chord across the notch: a bit shorter than the circle,
  // and much shorter than a line that goes down into the notch.
  const chordHalfAngle = Math.acos(0.95)
  const chord = 2 * TRUNK.radius * Math.sin(chordHalfAngle) * 100
  const arc = 2 * TRUNK.radius * chordHalfAngle * 100
  near(notched, polygonCm(TRUNK.radius) - arc + chord, 0.6, 'waist with a notch')
})

test('vertices repeated along a seam count as the same point', () => {
  const body = toyBody()
  // One separate vertex per triangle corner, as exporters do at normal or UV seams.
  const unshared = (values) =>
    Float32Array.from([...body.index].flatMap((i) => [values[3 * i], values[3 * i + 1], values[3 * i + 2]]))
  const split = {
    position: unshared(body.position),
    index: Uint32Array.from(body.index.keys()),
    morphs: Object.fromEntries(Object.entries(body.morphs).map(([name, values]) => [name, unshared(values)])),
  }
  const expected = toyFitter().measure({ waist_plus: 0.5 })
  const actual = createAvatarFitter(split).measure({ waist_plus: 0.5 })
  for (const key of Object.keys(expected)) near(actual[key], expected[key], 0.001, key)
})

test('weight is the volume of the closed mesh times the body density', () => {
  const litres =
    1000 *
    (polygonArea(TRUNK.radius) * (TRUNK.to - TRUNK.from) +
      2 * polygonArea(LEG.radius) * (LEG.to - LEG.from) +
      2 * polygonArea(ARM.radius) * 2 * ARM.half)
  near(toyFitter().measure().weightKg, litres * BODY_DENSITY_KG_PER_L, 0.01)
})

test('without measurements the avatar stays as the base model', () => {
  const { influences, zones } = toyFitter().fit({})
  assert.ok(Object.values(influences).every((value) => value === 0))
  assert.ok(Object.values(zones).every(({ status, target }) => status === 'missing' && target === null))
})

test('the fitted avatar measures what was recorded', () => {
  const target = { heightCm: 158, chestCm: 104, waistCm: 88, hipCm: 107, armCm: 33, thighCm: 58 }
  const fitter = toyFitter()
  const { influences, zones } = fitter.fit(target)
  const measured = fitter.measure(influences)
  for (const [key, value] of Object.entries(target)) {
    near(measured[key], value, 0.1, key)
    near(zones[key].reached, measured[key], 0.001, `${key} reported`)
    assert.equal(zones[key].status, 'fitted', key)
    assert.equal(zones[key].target, value, key)
  }
})

test('a zone without a measurement stays as in the base model', () => {
  const fitter = toyFitter()
  const base = fitter.measure()
  const { influences, zones } = fitter.fit({ waistCm: 110, thighCm: null })
  const measured = fitter.measure(influences)
  near(measured.waistCm, 110, 0.1, 'waist')
  for (const key of ['heightCm', 'chestCm', 'hipCm', 'armCm', 'thighCm']) {
    near(measured[key], base[key], 0.001, key)
    assert.equal(zones[key].status, 'missing', key)
  }
  const moved = Object.keys(influences).filter((name) => influences[name] !== 0)
  assert.deepEqual(moved, ['waist_plus'])
})

test('a measurement beyond the model is limited and reported', () => {
  const fitter = toyFitter()
  const { influences, zones } = fitter.fit({ waistCm: 170, heightCm: 230, armCm: 30 })
  assert.equal(zones.waistCm.status, 'limited')
  assert.equal(zones.waistCm.target, 170)
  near(zones.waistCm.reached, polygonCm(TRUNK.radius) * 1.5, 1, 'largest waist of the model')
  assert.equal(zones.heightCm.status, 'limited')
  near(zones.heightCm.reached, TRUNK.to * 120, 0.01, 'tallest model')
  assert.equal(zones.armCm.status, 'fitted')
  for (const [name, value] of Object.entries(influences)) {
    assert.ok(value >= 0 && value <= 1, `${name} = ${value}`)
  }
})

test('a measurement beyond the model does not pull the other zones', () => {
  const fitter = toyFitter()
  const girths = { chestCm: 96, hipCm: 98, armCm: 29, thighCm: 52 }
  const { influences, zones } = fitter.fit({ ...girths, waistCm: 190, weightKg: 70 })
  const measured = fitter.measure(influences)
  assert.equal(zones.waistCm.status, 'limited')
  assert.equal(influences.waist_plus, 1, 'as close as the zone gets')
  for (const [key, value] of Object.entries(girths)) {
    near(measured[key], value, 0.3, key)
    assert.equal(zones[key].status, 'fitted', key)
  }
})

test('only one key of each pair is used at a time', () => {
  const { influences } = toyFitter().fit({
    weightKg: 70, heightCm: 150, chestCm: 80, waistCm: 120, hipCm: 85, armCm: 24, thighCm: 60,
  })
  for (const zone of ['chest', 'waist', 'hips', 'thighs', 'arms', 'weight', 'height']) {
    assert.ok(influences[`${zone}_plus`] === 0 || influences[`${zone}_minus`] === 0, zone)
  }
})

test('weight alone sets the general volume', () => {
  const fitter = toyFitter()
  const base = fitter.measure()
  const { influences, zones } = fitter.fit({ weightKg: base.weightKg * 1.4 })
  const measured = fitter.measure(influences)
  near(measured.weightKg, base.weightKg * 1.4, 1, 'weight')
  assert.ok(measured.waistCm > base.waistCm)
  assert.equal(zones.weightKg.status, 'fitted')
})

test('recorded girths win over the weight', () => {
  const fitter = toyFitter()
  const girths = { chestCm: 96, waistCm: 90, hipCm: 98, armCm: 29, thighCm: 52 }
  const { influences, zones } = fitter.fit({ ...girths, weightKg: 140 })
  const measured = fitter.measure(influences)
  for (const [key, value] of Object.entries(girths)) {
    near(measured[key], value, 0.3, key)
    assert.equal(zones[key].status, 'fitted', key)
  }
})

test('the outline of a tape follows the fitted body', () => {
  const fitter = toyFitter()
  const { influences } = fitter.fit({ waistCm: 120, heightCm: 160 })
  const outline = fitter.outline('waistCm', influences)
  const halfWidth = Math.max(...outline.map(([x]) => x))
  near(halfWidth, 1.2 / (2 * Math.PI), 0.001, 'half width of a 120 cm round waist')
  const level = AVATAR_TAPES.waistCm.center[1] * (160 / (TRUNK.to * 100))
  for (const [, y] of outline) near(y, level, 0.001, 'height of the waist in a taller body')
})
