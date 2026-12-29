/**
 * 3D avatar viewer (Three.js).
 *
 * Shows the avatar with touch/mouse orbit and zoom, plus preset front/side/back
 * views. It starts as the generic base model; `setMeasurements` gives it the
 * shape of the recorded measurements (see avatarFit.js). It is independent of
 * the UI: the caller passes a container element and receives a small API.
 * Several viewers can coexist (e.g. the future comparison screen); each one
 * owns its renderer and must be disposed when its view is left.
 *
 * Rendering is on demand: a frame is drawn only when the camera moves, the
 * size or the shape changes or the model finishes loading, to save battery on
 * phones.
 */
import {
  CircleGeometry,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  Spherical,
  Vector3,
  WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import {
  AIM_HEIGHT,
  FIELD_OF_VIEW,
  FRAME_MARGIN,
  addLights,
  disposeObject,
  loadFigure,
} from './avatarScene.js'

/**
 * Preset camera azimuths (radians around the vertical axis). The model faces +Z,
 * so azimuth 0 looks at its front.
 */
export const AVATAR_VIEWS = Object.freeze({
  front: 0,
  side: Math.PI / 2,
  back: Math.PI,
})

const DEFAULT_POLAR = Math.PI / 2 // eye level with the body's centre
const MIN_ZOOM = 0.5 // closest distance, as a fraction of the framing distance
const MAX_ZOOM = 1.6 // farthest distance, as a fraction of the framing distance
const ZOOM_STEP = 1.25 // factor applied by zoomIn/zoomOut
const TRANSITION_MS = 450
const MAX_PIXEL_RATIO = 2 // cap GPU cost on high-density phone screens

/**
 * @typedef {object} AvatarViewer
 * @property {Promise<void>} ready  resolves when the model is shown; rejects if it cannot load
 * @property {(measurements: import('./avatarScene.js').Measurements) => import('./avatarFit.js').AvatarFit} setMeasurements
 *   shapes the avatar, once ready, and frames it from the front; missing values are null
 * @property {(view: keyof typeof AVATAR_VIEWS) => void} setView
 * @property {() => void} zoomIn
 * @property {() => void} zoomOut
 * @property {() => void} reset  front view at the default distance
 * @property {() => string[]} getMorphTargetNames  names of the model's morph targets (empty until ready)
 * @property {() => void} dispose  releases GPU memory, listeners and the canvas
 */

/**
 * Creates a viewer inside `container`. The container must have a size (the
 * canvas fills it); the viewer follows its size changes.
 *
 * @param {HTMLElement} container
 * @param {object} [options]
 * @param {boolean} [options.reducedMotion]  disables inertia and animated view changes;
 *   defaults to the user's prefers-reduced-motion setting
 * @returns {AvatarViewer}
 */
export function createAvatarViewer(container, options = {}) {
  const {
    reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  } = options

  const renderer = new WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO))
  renderer.setClearColor(0x000000, 0) // transparent: the CSS stage background shows through
  const canvas = renderer.domElement
  canvas.className = 'viewer__canvas'
  container.append(canvas)

  const scene = new Scene()
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.05, 20)
  camera.position.set(0, 0.85, 4) // provisional, replaced once the model is framed

  addLights(scene)

  // Soft floor disc (Verde, like the rest of the stage) so the figure does not float.
  const floor = new Mesh(
    new CircleGeometry(0.42, 48),
    new MeshBasicMaterial({ color: 0x005a2a, transparent: true, opacity: 0.16, depthWrite: false }),
  )
  floor.rotation.x = -Math.PI / 2
  scene.add(floor)

  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.enableDamping = !reducedMotion
  controls.dampingFactor = 0.12
  controls.rotateSpeed = 0.8
  // Keep the camera between slightly above the head and slightly below the hips.
  controls.minPolarAngle = Math.PI * 0.18
  controls.maxPolarAngle = Math.PI * 0.62
  controls.target.set(0, 0.85, 0)
  controls.update()

  /** Distance at which the whole body fits; recomputed on resize. */
  let frameDistance = 4
  /** Size of the body in metres; provisional until the model loads. */
  let size = { width: 0.85, height: 1.7 }
  /** @type {import('./avatarScene.js').Figure | null} */
  let figure = null
  let disposed = false
  let frameRequested = false
  let frameId = 0
  let transitionId = 0

  function requestRender() {
    if (frameRequested || disposed) return
    frameRequested = true
    frameId = requestAnimationFrame(renderFrame)
  }

  function renderFrame() {
    frameRequested = false
    if (disposed) return
    // With damping, update() keeps emitting 'change' (and so requesting frames)
    // until the movement settles.
    controls.update()
    renderer.render(scene, camera)
  }

  controls.addEventListener('change', requestRender)
  // A drag or pinch takes over from any animated view change in progress.
  controls.addEventListener('start', () => cancelAnimationFrame(transitionId))

  function fitDistance() {
    const halfHeight = (size.height * FRAME_MARGIN) / 2
    const halfWidth = (size.width * FRAME_MARGIN) / 2 // open arms, in narrow viewports
    const slope = Math.tan((FIELD_OF_VIEW * Math.PI) / 360)
    return Math.max(halfHeight / slope, halfWidth / (slope * camera.aspect))
  }

  function applyDistanceLimits() {
    frameDistance = fitDistance()
    controls.minDistance = frameDistance * MIN_ZOOM
    controls.maxDistance = frameDistance * MAX_ZOOM
  }

  function resize() {
    const width = container.clientWidth
    const height = container.clientHeight
    if (!width || !height) return // hidden (e.g. inactive tab): keep the last size
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    applyDistanceLimits()
    const distance = camera.position.distanceTo(controls.target)
    if (distance > controls.maxDistance || distance < controls.minDistance) {
      setCamera(currentAzimuth(), currentPolar(), clampDistance(distance))
    }
    requestRender()
  }

  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(container)

  function clampDistance(distance) {
    return Math.min(controls.maxDistance, Math.max(controls.minDistance, distance))
  }

  function currentAzimuth() {
    return controls.getAzimuthalAngle()
  }

  function currentPolar() {
    return controls.getPolarAngle()
  }

  function setCamera(azimuth, polar, distance) {
    const offset = new Vector3().setFromSpherical(new Spherical(distance, polar, azimuth))
    camera.position.copy(controls.target).add(offset)
    camera.lookAt(controls.target)
    controls.update()
  }

  /** Moves the camera to an orbit position, animated unless reduced motion is on. */
  function moveTo({ azimuth = currentAzimuth(), polar = currentPolar(), distance }) {
    const from = {
      azimuth: currentAzimuth(),
      polar: currentPolar(),
      distance: camera.position.distanceTo(controls.target),
    }
    const to = { azimuth, polar, distance: clampDistance(distance ?? from.distance) }
    // Take the short way around.
    let deltaAzimuth = to.azimuth - from.azimuth
    deltaAzimuth = Math.atan2(Math.sin(deltaAzimuth), Math.cos(deltaAzimuth))

    cancelAnimationFrame(transitionId)
    if (reducedMotion) {
      setCamera(from.azimuth + deltaAzimuth, to.polar, to.distance)
      return
    }

    const start = performance.now()
    const step = (now) => {
      if (disposed) return
      const t = Math.min(1, (now - start) / TRANSITION_MS)
      const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2 // ease-in-out
      setCamera(
        from.azimuth + deltaAzimuth * eased,
        from.polar + (to.polar - from.polar) * eased,
        from.distance + (to.distance - from.distance) * eased,
      )
      if (t < 1) transitionId = requestAnimationFrame(step)
    }
    transitionId = requestAnimationFrame(step)
  }

  /** Shows the whole figure, with its current shape, from the front. */
  function frameFigure() {
    cancelAnimationFrame(transitionId)
    size = figure.size()
    controls.target.set(0, size.height * AIM_HEIGHT, 0)
    applyDistanceLimits()
    setCamera(AVATAR_VIEWS.front, DEFAULT_POLAR, frameDistance)
    requestRender()
  }

  const ready = loadFigure().then((loaded) => {
    if (disposed) {
      disposeObject(loaded.model)
      return
    }
    figure = loaded
    scene.add(figure.model)
    frameFigure()
  })

  resize()

  return {
    ready,
    setMeasurements(measurements) {
      if (!figure) throw new Error('the avatar is not loaded yet')
      const fit = figure.setMeasurements(measurements)
      frameFigure()
      return fit
    },
    setView(view) {
      if (!Object.hasOwn(AVATAR_VIEWS, view)) return
      moveTo({ azimuth: AVATAR_VIEWS[view], polar: DEFAULT_POLAR })
    },
    zoomIn() {
      moveTo({ distance: camera.position.distanceTo(controls.target) / ZOOM_STEP })
    },
    zoomOut() {
      moveTo({ distance: camera.position.distanceTo(controls.target) * ZOOM_STEP })
    },
    reset() {
      moveTo({ azimuth: AVATAR_VIEWS.front, polar: DEFAULT_POLAR, distance: frameDistance })
    },
    getMorphTargetNames() {
      return figure?.morphTargetNames() ?? []
    },
    dispose() {
      if (disposed) return
      disposed = true
      cancelAnimationFrame(frameId)
      cancelAnimationFrame(transitionId)
      resizeObserver.disconnect()
      controls.removeEventListener('change', requestRender)
      controls.dispose()
      disposeObject(scene)
      renderer.dispose()
      // Release the WebGL context now instead of waiting for garbage
      // collection: browsers allow only a few live contexts per page.
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
}
