import { escapeHtml } from '../utils/html.js'
import avatarFrontUrl from '../assets/avatar-base-frente.webp'

/** Angles, in degrees along the front arc, of the marks of the waist tape. */
const MARK_ANGLES = [20, 34, 48, 62, 76, 90, 104, 118, 132, 146, 160]

/**
 * The measuring tape around the waist (brand "cinta métrica"): the back half,
 * drawn behind the body, and the front half with a long and a short mark in
 * turn hanging from its upper edge. Together they make one loop: from the right
 * side around the back to the left, then across the front.
 *
 * @param {{ cx: number, cy: number, rx: number, ry: number, width: number }} tape
 *   centre and radii of the loop and width of the tape, in drawing units
 * @returns {{ back: string, front: string }} SVG
 */
function waistTape({ cx, cy, rx, ry, width }) {
  const left = `${cx - rx} ${cy}`
  const right = `${cx + rx} ${cy}`
  const marks = MARK_ANGLES.map((degrees, index) => {
    const angle = (degrees * Math.PI) / 180
    const x = cx + rx * Math.cos(angle)
    const y = cy + ry * Math.sin(angle) - width * 0.4
    return `M${x.toFixed(1)} ${y.toFixed(1)}v${(width * (index % 2 ? 0.52 : 0.28)).toFixed(1)}`
  }).join('')
  return {
    back: `<path class="waist-tape waist-tape--back" pathLength="1" stroke-width="${width}" d="M${right}A${rx} ${ry} 0 0 0 ${left}" />`,
    front:
      `<path class="waist-tape" pathLength="1" stroke-width="${width}" d="M${left}A${rx} ${ry} 0 0 0 ${right}" />` +
      `<path class="waist-tape__marks" stroke-width="${(width * 0.12).toFixed(2)}" d="${marks}" />`,
  }
}

/**
 * 3D stage: a dashed, generic silhouette with the tape around its waist, on the
 * brand field. It is a placeholder, not a representation of the user. In the 3D
 * viewer the Three.js canvas is laid over it (the field and its tape stay as
 * the frame, the silhouette shows only while loading or when 3D is
 * unavailable). Decorative only (aria-hidden); the surrounding card carries the
 * text that explains the state.
 *
 * @param {object} [options]
 * @param {'compact' | 'full'} [options.size='full']
 * @param {number} [options.figures=1]  silhouettes side by side, as many as avatars will be shown
 * @returns {string} HTML
 */
export function avatarStage({ size = 'full', figures = 1 } = {}) {
  const tape = waistTape({ cx: 256, cy: 256, rx: 38, ry: 8, width: 11 })
  const figure = `
      <svg class="stage__figure" viewBox="150 84 212 380" focusable="false">
        <ellipse class="stage__floor" cx="256" cy="446" rx="96" ry="14" />
        ${tape.back}
        <circle class="stage__silhouette" cx="256" cy="116" r="22" />
        <path class="stage__silhouette" d="M246 146 L244 153 L234 156 L224 162 L208 168 L190 226 L174 286 L172 298 L184 300 L188 288 L204 232 L216 190 L227 198 L231 232 L226 262 L224 290 L228 300 L236 360 L238 432 L234 444 L252 444 L250 432 L252 362 L254 306 L256 302 L258 306 L260 362 L262 432 L260 444 L278 444 L274 432 L276 360 L284 300 L288 290 L286 262 L281 232 L285 198 L296 190 L308 232 L324 288 L328 300 L340 298 L338 286 L322 226 L304 168 L288 162 L278 156 L268 153 L266 146 Z" />
        ${tape.front}
      </svg>
  `
  return `
    <div class="stage stage--${size}${figures > 1 ? ' stage--row' : ''}" aria-hidden="true">
      ${figure.repeat(figures)}
    </div>
  `
}

/*
 * Still image of the generic base model, front view, rendered from the same
 * GLB and lights as the Mi cuerpo viewer (see docs/DEVELOPMENT.md). Sizes are
 * the image's pixels; the waist tape uses the same coordinates.
 */
const MODEL_WIDTH = 428
const MODEL_HEIGHT = 816

/*
 * Waist tape of the base model: at the midpoint between the last rib and the
 * iliac crest, where the measurement guide places the waist, wider than the
 * torso and clear of the arms.
 */
const MODEL_TAPE = { cx: 214, cy: 322, rx: 88, ry: 17, width: 24 }

/**
 * The same tape on a portrait of the person's avatar, as far from its waist as
 * MODEL_TAPE is from the waist of the base model (y 305, half width 64).
 */
function portraitTape({ x, y, halfWidth }) {
  const rx = halfWidth + 24
  return { cx: x, cy: y + 17, rx, ry: rx * (MODEL_TAPE.ry / MODEL_TAPE.rx), width: MODEL_TAPE.width }
}

/**
 * The avatar with the measuring tape around its waist (optional): the image of
 * the base model or, when given, a portrait with the shape of the person's
 * measurements. Decorative: callers wrap it in an aria-hidden element and
 * describe the state in text.
 *
 * @param {object} [options]
 * @param {boolean} [options.tape=true]  draw the tape around the waist
 * @param {boolean} [options.animate=false]  wrap the tape in (once, on entry)
 * @param {import('../modules/avatarPortrait.js').AvatarPortrait} [options.portrait]
 * @returns {string} HTML
 */
export function avatarModel({ tape = true, animate = false, portrait } = {}) {
  const { url, width, height } = portrait ?? {
    url: avatarFrontUrl,
    width: MODEL_WIDTH,
    height: MODEL_HEIGHT,
  }
  const parts = tape ? waistTape(portrait ? portraitTape(portrait.waist) : MODEL_TAPE) : null
  const viewBox = `0 0 ${width} ${height}`
  const ratio = portrait ? ` style="--avatar-ratio: ${(width / height).toFixed(4)}"` : ''
  return `
    <div class="avatar-model${animate ? ' avatar-model--animate' : ''}"${ratio}>
      <span class="avatar-model__floor"></span>
      ${parts ? `<svg class="avatar-model__layer" viewBox="${viewBox}" focusable="false">${parts.back}</svg>` : ''}
      <img class="avatar-model__image" src="${escapeHtml(url)}" alt="" width="${width}" height="${height}" decoding="async" />
      ${
        parts
          ? `<svg class="avatar-model__layer avatar-model__layer--front" viewBox="${viewBox}" focusable="false">${parts.front}</svg>`
          : ''
      }
    </div>
  `
}

/**
 * Home preview on the brand field: a portrait of the person's avatar or, without
 * one, the generic base model. The card says which of the two it is.
 *
 * @param {object} [options]
 * @param {boolean} [options.animate=false]
 * @param {import('../modules/avatarPortrait.js').AvatarPortrait} [options.portrait]
 * @returns {string} HTML
 */
export function avatarPreviewStage({ animate = false, portrait } = {}) {
  return `
    <div class="stage stage--compact stage--model" aria-hidden="true">
      ${avatarModel({ animate, portrait })}
    </div>
  `
}
