/**
 * Still image of the avatar with the shape of the recorded measurements, seen
 * from the front. For places where a live 3D viewer would be too heavy (Home):
 * it draws one frame with the same model, lights and camera as the viewer, and
 * releases the WebGL context.
 */
import { PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import {
  AIM_HEIGHT,
  FIELD_OF_VIEW,
  FRAME_MARGIN,
  addLights,
  disposeObject,
  loadFigure,
} from './avatarScene.js'

const IMAGE_HEIGHT = 816 // pixels, like the image of the base model (assets/avatar-base-frente.webp)

/**
 * @typedef {object} AvatarPortrait
 * @property {string} url  data URL of the image, cut to the outline of the figure
 * @property {number} width  pixels
 * @property {number} height  pixels
 * @property {{ x: number, y: number, halfWidth: number }} waist  where the waist is in the image
 */

/**
 * @param {import('./avatarScene.js').Measurements} measurements
 * @returns {Promise<AvatarPortrait>}
 */
export async function drawAvatarPortrait(measurements) {
  const figure = await loadFigure()
  figure.setMeasurements(measurements)
  const { height } = figure.size()

  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.05, 20)
  const slope = Math.tan((FIELD_OF_VIEW * Math.PI) / 360)
  camera.position.set(0, height * AIM_HEIGHT, (height * FRAME_MARGIN) / 2 / slope)
  camera.updateMatrixWorld()

  // Outline of the figure on the camera's screen, where both axes go from -1 to 1.
  let top = -Infinity
  let bottom = Infinity
  let side = 0
  figure.forEachVertex((point) => {
    const { x, y } = point.project(camera)
    top = Math.max(top, y)
    bottom = Math.min(bottom, y)
    side = Math.max(side, Math.abs(x))
  })

  // Enlarge the screen until the figure is IMAGE_HEIGHT tall and keep only its part.
  const scale = IMAGE_HEIGHT / (top - bottom)
  const imageWidth = Math.ceil(2 * side * scale)
  const waist = figure.outline('waistCm').map((point) => {
    const { x, y } = point.project(camera)
    return { x: imageWidth / 2 + x * scale, y: (top - y) * scale }
  })
  const left = Math.min(...waist.map(({ x }) => x))
  const right = Math.max(...waist.map(({ x }) => x))
  camera.setViewOffset(
    2 * scale,
    2 * scale,
    scale - imageWidth / 2,
    (1 - top) * scale,
    imageWidth,
    IMAGE_HEIGHT,
  )

  const scene = new Scene()
  addLights(scene)
  scene.add(figure.model)
  const renderer = new WebGLRenderer({ antialias: true, alpha: true })
  try {
    renderer.setPixelRatio(1)
    renderer.setSize(imageWidth, IMAGE_HEIGHT, false)
    renderer.setClearColor(0x000000, 0)
    renderer.render(scene, camera)
    return {
      url: renderer.domElement.toDataURL('image/webp', 0.9), // PNG where WebP cannot be encoded
      width: imageWidth,
      height: IMAGE_HEIGHT,
      waist: {
        x: (left + right) / 2,
        y: waist.reduce((sum, { y }) => sum + y, 0) / waist.length,
        halfWidth: (right - left) / 2,
      },
    }
  } finally {
    disposeObject(scene)
    renderer.dispose()
    renderer.forceContextLoss()
  }
}
