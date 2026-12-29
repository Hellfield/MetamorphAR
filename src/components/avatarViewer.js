import { avatarStage } from './avatarStage.js'
import { notice } from './notice.js'
import { escapeHtml } from '../utils/html.js'
import { isWebGLAvailable } from '../utils/webgl.js'

const VIEW_ACTIONS = [
  { action: 'front', label: 'Frente' },
  { action: 'side', label: 'Lado' },
  { action: 'back', label: 'Espalda' },
]

const ZOOM_ACTIONS = [
  { action: 'zoom-in', label: 'Acercar' },
  { action: 'zoom-out', label: 'Alejar' },
  { action: 'reset', label: 'Restablecer' },
]

/** Status per viewer state; when it is ready, the view says what is shown. */
const VIEWER_STATUS = {
  loading: () =>
    `<p class="viewer-status__loading"><span class="spinner" aria-hidden="true"></span>${escapeHtml('Cargando el modelo 3D…')}</p>`,
  ready: (announcement) => `<p class="visually-hidden">${escapeHtml(announcement)}</p>`,
  error: () =>
    notice({
      tone: 'error',
      title: 'No se pudo cargar el modelo 3D',
      text: 'Revisa tu conexión y vuelve a intentarlo. Tus medidas siguen disponibles más abajo.',
    }),
  unsupported: () =>
    notice({
      tone: 'warning',
      title: 'Este dispositivo no puede mostrar el modelo 3D',
      text: 'El navegador no tiene WebGL disponible. Puedes seguir registrando y consultando tus medidas.',
    }),
}

/**
 * 3D stage with its view and zoom buttons, its status and its retry button.
 * Call `mountAvatarViewer` after inserting it.
 *
 * @param {object} options
 * @param {string} options.label  accessible name of the stage until the avatars are shown
 * @param {number} [options.figures=1]  avatars side by side
 * @param {string} [options.captions='']  HTML below the stage, one element per avatar
 * @returns {string} HTML
 */
export function avatarViewer({ label, figures = 1, captions = '' }) {
  const buttons = (actions, tone) =>
    actions
      .map(
        ({ action, label: text }) =>
          `<button class="button button--${tone} viewer-toolbar__button" type="button" data-viewer-action="${action}" disabled>${escapeHtml(text)}</button>`,
      )
      .join('')
  return `
    <div class="viewer" data-viewer data-state="idle">
      ${avatarStage({ figures })}
      <div class="viewer__slot" data-viewer-slot role="img" aria-label="${escapeHtml(label)}"></div>
    </div>
    ${captions && `<div class="viewer-captions" data-viewer-help>${captions}</div>`}
    <div class="viewer-toolbar" data-viewer-toolbar>
      <div class="viewer-toolbar__group" role="group" aria-label="Vista del modelo">
        ${buttons(VIEW_ACTIONS, 'secondary')}
      </div>
      <div class="viewer-toolbar__group" role="group" aria-label="Zoom">
        ${buttons(ZOOM_ACTIONS, 'text')}
      </div>
    </div>
    <!-- Persistent live region: only its content changes. -->
    <div class="viewer-status" data-viewer-status role="status"></div>
    <button class="button button--secondary" type="button" data-viewer-retry hidden>Reintentar</button>
  `
}

/**
 * @typedef {object} AvatarScene  what the viewer shows
 * @property {import('../modules/avatarScene.js').Measurements[]} people
 *   measurements of each avatar, from left to right; none for the generic base model
 * @property {string} label  accessible name of the stage
 * @property {string} announcement  for assistive technology, once it is shown
 * @property {(fits: import('../modules/avatarFit.js').AvatarFit[]) => void} [onFit]
 */

/**
 * Starts the 3D viewer the first time its stage becomes visible (it may be in a
 * hidden tab) and wires its buttons. Three.js and the model are downloaded only
 * at that moment, so other screens do not pay for them.
 *
 * @param {HTMLElement} root  contains the markup of `avatarViewer`; whatever has
 *   `data-viewer-help` in it is hidden when the device cannot show the model
 * @param {() => AvatarScene | Promise<AvatarScene>} getScene  asked for when the
 *   model is ready and on every refresh
 * @returns {{ refresh: () => void, dispose: () => void }}
 */
export function mountAvatarViewer(root, getScene) {
  const stage = root.querySelector('[data-viewer]')
  const slot = root.querySelector('[data-viewer-slot]')
  const status = root.querySelector('[data-viewer-status]')
  const retryButton = root.querySelector('[data-viewer-retry]')
  const actionButtons = [...root.querySelectorAll('[data-viewer-action]')]
  // Controls and explanations that make no sense when the device cannot show the model.
  const viewerOnly = root.querySelectorAll('[data-viewer-toolbar], [data-viewer-help]')

  /** @type {import('../modules/avatar3d.js').AvatarViewer | null} */
  let viewer = null
  let disposed = false
  let attempt = 0

  function setState(state, announcement) {
    stage.dataset.state = state
    status.innerHTML = VIEWER_STATUS[state](announcement)
    for (const button of actionButtons) button.disabled = state !== 'ready'
    retryButton.hidden = state !== 'error'
    for (const element of viewerOnly) element.hidden = state === 'unsupported'
  }

  function show({ people, label, announcement, onFit }) {
    if (people.length > 0) {
      const fits = viewer.setMeasurements(...people)
      onFit?.(fits)
    }
    slot.setAttribute('aria-label', label)
    setState('ready', announcement)
  }

  async function start() {
    if (!isWebGLAvailable()) {
      setState('unsupported')
      return
    }
    const current = ++attempt
    const isStale = () => disposed || current !== attempt
    viewer?.dispose()
    viewer = null
    setState('loading')
    try {
      const { createAvatarViewer } = await import('../modules/avatar3d.js')
      if (isStale()) return
      viewer = createAvatarViewer(slot)
      await viewer.ready
      // Nothing is shown until this arrives, so the generic body never passes for the person's.
      const scene = await getScene()
      if (!isStale()) show(scene)
    } catch (error) {
      if (isStale()) return
      console.error('The 3D viewer could not start:', error)
      viewer?.dispose()
      viewer = null
      setState('error')
    }
  }

  function handleClick(event) {
    const button = event.target instanceof Element ? event.target.closest('[data-viewer-action]') : null
    if (!button || !viewer) return
    const action = button.getAttribute('data-viewer-action')
    if (action === 'zoom-in') viewer.zoomIn()
    else if (action === 'zoom-out') viewer.zoomOut()
    else if (action === 'reset') viewer.reset()
    else viewer.setView(action)
  }

  root.addEventListener('click', handleClick)
  retryButton.addEventListener('click', start)

  let observer = null
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect()
        observer = null
        start()
      }
    })
    observer.observe(stage)
  } else {
    start()
  }

  return {
    /** Shows the current scene again, after it changed; keeps the turn and the zoom. */
    async refresh() {
      if (stage.dataset.state !== 'ready') return // start() will ask for the scene
      const current = attempt
      const scene = await getScene()
      if (!disposed && current === attempt) show(scene)
    },
    dispose() {
      disposed = true
      observer?.disconnect()
      root.removeEventListener('click', handleClick)
      retryButton.removeEventListener('click', start)
      viewer?.dispose()
      viewer = null
    },
  }
}
