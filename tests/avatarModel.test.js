/**
 * The avatar model the app publishes, shaped by its own code
 * (src/modules/avatarScene.js and avatarFit.js). Every girth is measured again
 * by cutting the deformed mesh, triangle by triangle, instead of trusting the
 * virtual tape that guided the fit. `npm test` prints the differences.
 *
 * The bodies are synthetic: invented numbers that probe the model, not data of
 * anyone.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Triangle, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { createFigure } from '../src/modules/avatarScene.js'
import { MEASUREMENTS } from '../src/services/anthropometry.js'

const MODEL = process.env.AVATAR_MODEL ?? new URL('../public/assets/models/metamorphar-avatar-base.glb', import.meta.url)
const GIRTHS = ['chestCm', 'waistCm', 'hipCm', 'armCm', 'thighCm']

const SYNTHETIC_BODIES = [
  { weightKg: 60, heightCm: 167, chestCm: 96, waistCm: 74, hipCm: 94, armCm: 30, thighCm: 52 },
  { weightKg: 58, heightCm: 180, chestCm: 84, waistCm: 68, hipCm: 87, armCm: 25, thighCm: 46 },
  { weightKg: 48, heightCm: 152, chestCm: 80, waistCm: 64, hipCm: 86, armCm: 24, thighCm: 48 },
  { weightKg: 68, heightCm: 162, chestCm: 92, waistCm: 76, hipCm: 106, armCm: 29, thighCm: 61 },
  { weightKg: 84, heightCm: 178, chestCm: 110, waistCm: 86, hipCm: 100, armCm: 38, thighCm: 60 },
  { weightKg: 92, heightCm: 172, chestCm: 108, waistCm: 102, hipCm: 110, armCm: 35, thighCm: 62 },
  { weightKg: 112, heightCm: 170, chestCm: 122, waistCm: 118, hipCm: 122, armCm: 40, thighCm: 69 },
]

async function loadFigure() {
  const file = await readFile(MODEL)
  const bytes = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes, '')
  return createFigure(scene)
}

/** Triangles of the skin with its current shape, in metres. */
function skinTriangles({ model }) {
  let skin = null
  model.traverse((object) => {
    const count = object.geometry?.attributes.position.count ?? 0
    if (count > (skin?.geometry.attributes.position.count ?? 0)) skin = object
  })
  const corner = (i) => skin.getVertexPosition(i, new Vector3()).applyMatrix4(skin.matrixWorld)
  const vertices = Array.from({ length: skin.geometry.attributes.position.count }, (_, i) => corner(i))
  const { array } = skin.geometry.index
  return Array.from({ length: array.length / 3 }, (_, i) =>
    [0, 1, 2].map((k) => vertices[array[3 * i + k]]),
  )
}

/**
 * Girth in cm where the tape is now: cuts the mesh with the plane of the tape,
 * keeps the part of the cut around it and adds up the widths of that part in
 * every direction (Cauchy: perimeter of the convex hull = π × mean width).
 */
function cutGirthCm(triangles, tape) {
  const centre = tape.reduce((sum, point) => sum.add(point), new Vector3()).divideScalar(tape.length)
  const third = Math.floor(tape.length / 3)
  const spread = [...tape].sort(
    (a, b) => Math.atan2(a.z - centre.z, a.x - centre.x) - Math.atan2(b.z - centre.z, b.x - centre.x),
  )
  const normal = new Triangle(spread[0], spread[third], spread[2 * third]).getNormal(new Vector3())
  const height = (point) => normal.dot(point) - normal.dot(centre)

  const segments = []
  for (const corners of triangles) {
    const ends = []
    corners.forEach((a, i) => {
      const b = corners[(i + 1) % 3]
      const [from, to] = [height(a), height(b)]
      if (from >= 0 !== to >= 0) ends.push(a.clone().lerp(b, from / (from - to)))
    })
    if (ends.length === 2) segments.push(ends)
  }

  // Walk from the segment closest to the tape to everything that touches it.
  const place = (point) => point.toArray().map((value) => Math.round(value * 1e5)).join()
  const touching = new Map()
  for (const segment of segments) {
    for (const end of segment) touching.set(place(end), [...(touching.get(place(end)) ?? []), segment])
  }
  const start = segments.reduce((best, segment) =>
    segment[0].distanceTo(tape[0]) < best[0].distanceTo(tape[0]) ? segment : best,
  )
  const part = new Set([start])
  for (const segment of part) {
    for (const end of segment) for (const next of touching.get(place(end))) part.add(next)
  }

  const points = [...part].flat()
  const across = new Vector3(0, 0, 1).cross(normal).normalize()
  const along = normal.clone().cross(across)
  const directions = 720
  let widths = 0
  for (let i = 0; i < directions; i += 1) {
    const angle = (Math.PI * i) / directions
    const direction = across.clone().multiplyScalar(Math.cos(angle)).addScaledVector(along, Math.sin(angle))
    const along1 = points.map((point) => direction.dot(point))
    widths += Math.max(...along1) - Math.min(...along1)
  }
  return ((Math.PI * widths) / directions) * 100
}

test('the figure measures what was recorded, cutting its mesh', async (t) => {
  const figure = await loadFigure()
  const differences = Object.fromEntries(['heightCm', ...GIRTHS].map((key) => [key, []]))
  for (const body of SYNTHETIC_BODIES) {
    const { zones } = figure.setMeasurements(body)
    assert.ok(Object.values(zones).every(({ status }) => status === 'fitted'), JSON.stringify(zones))
    const triangles = skinTriangles(figure)
    differences.heightCm.push(figure.size().height * 100 - body.heightCm)
    for (const key of GIRTHS) {
      differences[key].push(cutGirthCm(triangles, figure.outline(key)) - body[key])
    }
  }
  for (const { key, label } of MEASUREMENTS.filter(({ key }) => differences[key])) {
    const errors = differences[key].map(Math.abs)
    const mean = errors.reduce((sum, value) => sum + value, 0) / errors.length
    t.diagnostic(`${label}: mean ${mean.toFixed(2)} cm, largest ${Math.max(...errors).toFixed(2)} cm`)
    assert.ok(Math.max(...errors) <= 0.5, `${label}: ${errors.map((value) => value.toFixed(2)).join(', ')}`)
  }
})

test('the figure takes back an earlier shape, to draw several with one model', async () => {
  const figure = await loadFigure()
  const [slim, , , , , , large] = SYNTHETIC_BODIES
  const first = figure.setMeasurements(slim)
  const firstWaist = figure.outline('waistCm')
  const firstSize = figure.size()
  figure.setMeasurements(large)
  assert.notDeepEqual(figure.size(), firstSize)
  figure.setShape(first.influences)
  assert.deepEqual(figure.size(), firstSize)
  assert.deepEqual(figure.outline('waistCm'), firstWaist)
})
