import { pageHeader } from '../components/pageHeader.js'
import { tabs, initTabs } from '../components/tabs.js'
import { notice } from '../components/notice.js'
import { loadSummary } from '../components/measurementSummary.js'
import { avatarStage } from '../components/avatarStage.js'
import { MEASUREMENTS } from '../services/anthropometry.js'
import { checkArSupport, AR_SUPPORT_MESSAGES } from '../modules/augmentedReality.js'
import { escapeHtml } from '../utils/html.js'
import { isWebGLAvailable } from '../utils/webgl.js'

const AR_REQUIREMENTS = [
  'Un dispositivo y un navegador compatibles con realidad aumentada, por ejemplo un teléfono Android con ARCore y Chrome.',
  'Permiso para usar la cámara.',
  'Una superficie plana y bien iluminada, como el suelo o una mesa.',
]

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

/** Status text per viewer state. Plain strings; rendered with escapeHtml/notice. */
const VIEWER_STATUS = {
  idle: () => '',
  loading: () =>
    `<p class="viewer-status__loading"><span class="spinner" aria-hidden="true"></span>${escapeHtml('Cargando el modelo 3D…')}</p>`,
  ready: () => `<p class="visually-hidden">${escapeHtml('Modelo 3D cargado.')}</p>`,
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
 * Starts the 3D viewer the first time its stage becomes visible (the 3D tab may
 * be hidden at first) and wires the view/zoom buttons. Three.js and the model
 * are downloaded only at that moment, so other screens do not pay for them.
 *
 * @param {HTMLElement} root
 * @returns {() => void} cleanup that releases the viewer
 */
function mountAvatarViewer(root) {
  const stage = root.querySelector('[data-viewer]')
  const slot = root.querySelector('[data-viewer-slot]')
  const status = root.querySelector('[data-viewer-status]')
  const retryButton = root.querySelector('[data-viewer-retry]')
  const actionButtons = [...root.querySelectorAll('[data-viewer-action]')]
  // Interaction hints that make no sense when the device cannot show the model.
  const interactiveOnly = root.querySelectorAll('[data-viewer-toolbar], [data-viewer-help]')
  if (!stage || !slot || !status || !retryButton) return () => {}

  /** @type {import('../modules/avatar3d.js').AvatarViewer | null} */
  let viewer = null
  let disposed = false
  let attempt = 0

  function setState(state) {
    stage.dataset.state = state
    status.innerHTML = VIEWER_STATUS[state]()
    for (const button of actionButtons) button.disabled = state !== 'ready'
    retryButton.hidden = state !== 'error'
    for (const element of interactiveOnly) element.hidden = state === 'unsupported'
  }

  async function start() {
    if (!isWebGLAvailable()) {
      setState('unsupported')
      return
    }
    const current = ++attempt
    viewer?.dispose()
    viewer = null
    setState('loading')
    try {
      const { createAvatarViewer } = await import('../modules/avatar3d.js')
      if (disposed || current !== attempt) return
      viewer = createAvatarViewer(slot)
      await viewer.ready
      if (disposed || current !== attempt) return
      setState('ready')
    } catch (error) {
      if (disposed || current !== attempt) return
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

  return () => {
    disposed = true
    observer?.disconnect()
    root.removeEventListener('click', handleClick)
    retryButton.removeEventListener('click', start)
    viewer?.dispose()
    viewer = null
  }
}

/**
 * Builds the "Mi cuerpo" view with 3D and augmented reality tabs.
 * The 3D tab shows the generic base avatar (not yet deformed by measurements);
 * AR sessions are not implemented yet. The measurement panel shows the latest
 * saved value of each measurement.
 *
 * @param {'3d' | 'ra'} [initialMode='3d']
 */
export function createBodyView(initialMode = '3d') {
  return {
    title: 'Mi cuerpo',
    render(container) {
      const panel3d = `
        <div class="stack">
          <section class="body-stage" aria-labelledby="body-stage-title">
            <div class="viewer" data-viewer data-state="idle">
              ${avatarStage()}
              <div
                class="viewer__slot"
                data-viewer-slot
                role="img"
                aria-label="Modelo 3D base genérico de una figura humana de pie. Usa los botones de vista y zoom para girarlo y acercarlo."
              ></div>
            </div>
            <div class="viewer-toolbar" data-viewer-toolbar>
              <div class="viewer-toolbar__group" role="group" aria-label="Vista del modelo">
                ${VIEW_ACTIONS.map(
                  ({ action, label }) =>
                    `<button class="button button--secondary viewer-toolbar__button" type="button" data-viewer-action="${action}" disabled>${escapeHtml(label)}</button>`,
                ).join('')}
              </div>
              <div class="viewer-toolbar__group" role="group" aria-label="Zoom">
                ${ZOOM_ACTIONS.map(
                  ({ action, label }) =>
                    `<button class="button button--text viewer-toolbar__button" type="button" data-viewer-action="${action}" disabled>${escapeHtml(label)}</button>`,
                ).join('')}
              </div>
            </div>
            <!-- Persistent live region: only its content changes. -->
            <div class="viewer-status" data-viewer-status role="status"></div>
            <button class="button button--secondary" type="button" data-viewer-retry hidden>Reintentar</button>
            <span class="badge badge--ar">Modelo base genérico</span>
            <h2 id="body-stage-title" class="card__title">Tu avatar 3D</h2>
            <p class="card__text" data-viewer-help>Arrástralo para girarlo y pellizca la pantalla o usa la rueda del ratón para acercarlo. Todavía no refleja tus medidas: por ahora es el mismo modelo base para todas las personas.</p>
          </section>
          ${notice({
            tone: 'info',
            text: 'Tu avatar será una representación aproximada de tus medidas, no un escaneo ni un diagnóstico.',
          })}
        </div>
      `

      const panelAr = `
        <section class="card body-ar" aria-labelledby="body-ar-title">
          <h2 id="body-ar-title" class="card__title">Tu modelo en tu espacio</h2>
          <p class="card__text">La realidad aumentada mostrará tu modelo sobre el entorno real a través de la cámara. Es opcional: la vista 3D seguirá disponible.</p>
          <!-- The live region stays in place; only its content changes, so screen readers announce the result. -->
          <div data-ar-status role="status">
            ${notice({
              tone: 'info',
              text: 'Comprobando la compatibilidad de este dispositivo…',
            })}
          </div>
          <h3 class="body-ar__subtitle">Qué necesitarás</h3>
          <ul class="body-ar__list">
            ${AR_REQUIREMENTS.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
          </ul>
          <button
            class="button button--primary button--block"
            type="button"
            disabled
            aria-describedby="body-ar-pending"
          >
            Iniciar realidad aumentada
          </button>
          <p id="body-ar-pending" class="card__text">La realidad aumentada todavía no está implementada.</p>
        </section>
      `

      container.innerHTML = `
        ${pageHeader({ title: 'Mi cuerpo', subtitle: 'Tu representación en 3D y realidad aumentada.' })}

        ${tabs({
          id: 'body-mode',
          label: 'Modo de visualización',
          selected: initialMode,
          items: [
            { id: '3d', label: 'Vista 3D', panel: panel3d },
            { id: 'ra', label: 'Realidad aumentada', panel: panelAr },
          ],
        })}

        <section class="card" aria-labelledby="body-measures-title">
          <div class="card__header">
            <h2 id="body-measures-title" class="card__title">Tus medidas</h2>
            <p class="card__meta" data-summary-meta>Consultando tus registros…</p>
          </div>
          <div data-summary-stats></div>
          <div class="button-row">
            <a class="button button--primary" href="#/medidas">Registrar medidas</a>
          </div>
        </section>
      `

      const cleanupTabs = initTabs(container)
      const cleanupViewer = mountAvatarViewer(container)
      const arStatusSlot = container.querySelector('[data-ar-status]')
      let disposed = false

      checkArSupport().then((status) => {
        if (disposed || !arStatusSlot) return
        const { tone, title, text } = AR_SUPPORT_MESSAGES[status] ?? AR_SUPPORT_MESSAGES.error
        arStatusSlot.innerHTML = notice({ tone, title, text })
      })

      const cancelSummary = loadSummary(
        container.querySelector('[data-summary-meta]'),
        container.querySelector('[data-summary-stats]'),
        MEASUREMENTS.map(({ key }) => key),
      )

      return () => {
        disposed = true
        cancelSummary()
        cleanupTabs()
        cleanupViewer()
      }
    },
  }
}

export default createBodyView('3d')
export const bodyAr = createBodyView('ra')
