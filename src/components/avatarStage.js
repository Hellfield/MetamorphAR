import { escapeHtml } from '../utils/html.js'
import avatarFrontUrl from '../assets/avatar-base-frente.webp'

/** AR viewfinder corners (the brand's "visor"), shared by every stage. */
const CORNERS = `
  <span class="stage__corner stage__corner--tl"></span>
  <span class="stage__corner stage__corner--tr"></span>
  <span class="stage__corner stage__corner--bl"></span>
  <span class="stage__corner stage__corner--br"></span>
`

/**
 * 3D stage: a dashed, generic silhouette inside an AR viewfinder.
 * It is a placeholder, not a representation of the user. In Mi cuerpo the
 * Three.js canvas is laid over it (the corners and background stay as the
 * frame, the silhouette shows only while loading or when 3D is unavailable).
 * Decorative only (aria-hidden); the surrounding card carries the text that
 * explains the state.
 *
 * @param {object} [options]
 * @param {'compact' | 'full'} [options.size='full']
 * @returns {string} HTML
 */
export function avatarStage({ size = 'full' } = {}) {
  return `
    <div class="stage stage--${size}" aria-hidden="true">
      ${CORNERS}
      <svg class="stage__figure" viewBox="150 84 212 380" focusable="false">
        <ellipse class="stage__floor" cx="256" cy="446" rx="96" ry="14" />
        <path class="stage__ring stage__ring--back" d="M184 262 A72 14 0 0 1 328 262" />
        <circle class="stage__silhouette" cx="256" cy="116" r="22" />
        <path class="stage__silhouette" d="M246 146 L244 153 L234 156 L224 162 L208 168 L190 226 L174 286 L172 298 L184 300 L188 288 L204 232 L216 190 L227 198 L231 232 L226 262 L224 290 L228 300 L236 360 L238 432 L234 444 L252 444 L250 432 L252 362 L254 306 L256 302 L258 306 L260 362 L262 432 L260 444 L278 444 L274 432 L276 360 L284 300 L288 290 L286 262 L281 232 L285 198 L296 190 L308 232 L324 288 L328 300 L340 298 L338 286 L322 226 L304 168 L288 162 L278 156 L268 153 L266 146 Z" />
        <path class="stage__ring" d="M184 262 A72 14 0 0 0 328 262" />
        <path class="stage__ticks" d="M324.5 262.3v8 M314.2 266.2v8 M298.3 269.3v8 M278.2 271.3v8 M256.0 272.0v8 M233.8 271.3v8 M213.7 269.3v8 M197.8 266.2v8 M187.5 262.3v8" />
      </svg>
    </div>
  `
}

/*
 * Still image of the generic base model, front view, rendered from the same
 * GLB and lights as the Mi cuerpo viewer (see docs/DEVELOPMENT.md). Sizes are
 * the image's pixels; the ring overlays use the same coordinates.
 */
const MODEL_WIDTH = 428
const MODEL_HEIGHT = 816

/*
 * Waist measuring ring (the brand's "cinta métrica" around the avatar): at the
 * midpoint between the last rib and the iliac crest, where the measurement
 * guide places the waist, wider than the torso and clear of the arms.
 */
const RING = { cx: 214, cy: 322, rx: 92, ry: 16 }
const TICK_ANGLES = [20, 38, 56, 72, 90, 108, 124, 142, 160] // degrees along the front arc

function ringPaths() {
  const { cx, cy, rx, ry } = RING
  const left = `${cx - rx} ${cy}`
  const right = `${cx + rx} ${cy}`
  const ticks = TICK_ANGLES.map((degrees) => {
    const angle = (degrees * Math.PI) / 180
    const x = (cx + rx * Math.cos(angle)).toFixed(1)
    const y = (cy + ry * Math.sin(angle)).toFixed(1)
    return `M${x} ${y}v${degrees === 90 ? 15 : 9}`
  }).join(' ')
  // One loop: from the right side around the back to the left, then across the front.
  return {
    back: `M${right} A${rx} ${ry} 0 0 0 ${left}`,
    front: `M${left} A${rx} ${ry} 0 0 0 ${right}`,
    ticks,
  }
}

/**
 * The base model image with an optional waist ring. Decorative: callers wrap
 * it in an aria-hidden element and describe the state in text.
 *
 * @param {object} [options]
 * @param {boolean} [options.ring=true]  draw the measuring ring around the waist
 * @param {boolean} [options.animate=false]  draw the ring in (once, on entry)
 * @returns {string} HTML
 */
export function avatarModel({ ring = true, animate = false } = {}) {
  const paths = ring ? ringPaths() : null
  const viewBox = `0 0 ${MODEL_WIDTH} ${MODEL_HEIGHT}`
  return `
    <div class="avatar-model${animate ? ' avatar-model--animate' : ''}">
      <span class="avatar-model__floor"></span>
      ${
        paths
          ? `<svg class="avatar-model__layer" viewBox="${viewBox}" focusable="false"><path class="avatar-model__ring avatar-model__ring--back" pathLength="1" d="${paths.back}" /></svg>`
          : ''
      }
      <img class="avatar-model__image" src="${escapeHtml(avatarFrontUrl)}" alt="" width="${MODEL_WIDTH}" height="${MODEL_HEIGHT}" decoding="async" />
      ${
        paths
          ? `<svg class="avatar-model__layer avatar-model__layer--front" viewBox="${viewBox}" focusable="false"><path class="avatar-model__ring" pathLength="1" d="${paths.front}" /><path class="avatar-model__ticks" d="${paths.ticks}" /></svg>`
          : ''
      }
    </div>
  `
}

/**
 * Home preview: the base model inside the AR viewfinder. It is the same
 * generic model as in Mi cuerpo, not the user's body; the card says so.
 *
 * @param {object} [options]
 * @param {boolean} [options.animate=false]
 * @returns {string} HTML
 */
export function avatarPreviewStage({ animate = false } = {}) {
  return `
    <div class="stage stage--compact stage--model" aria-hidden="true">
      ${CORNERS}
      ${avatarModel({ animate })}
    </div>
  `
}

/**
 * The base model framed by the viewfinder corners alone (onboarding, 3D/AR step).
 * @returns {string} HTML
 */
export function avatarVisor() {
  return `
    <div class="avatar-visor">
      ${CORNERS}
      ${avatarModel({ ring: false })}
    </div>
  `
}
