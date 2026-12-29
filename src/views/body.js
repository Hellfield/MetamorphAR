import { pageHeader } from '../components/pageHeader.js'
import { tabs, initTabs } from '../components/tabs.js'
import { notice } from '../components/notice.js'
import { loadSummary } from '../components/measurementSummary.js'
import { avatarStage } from '../components/avatarStage.js'
import { avatarFitText, avatarLimitsText } from '../components/avatarSummary.js'
import { MEASUREMENTS } from '../services/anthropometry.js'
import { latestValues, listRecords, withoutDates } from '../services/measurementRecords.js'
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

const BASE_MODEL_LABEL =
  'Modelo 3D base genérico de una figura humana de pie. Usa los botones de vista y zoom para girarlo y acercarlo.'
const FITTED_MODEL_LABEL =
  'Avatar 3D de una figura humana de pie, ajustado a tus medidas. Usa los botones de vista y zoom para girarlo y acercarlo.'

/** Status text per viewer state. Plain strings; rendered with escapeHtml/notice. */
const VIEWER_STATUS = {
  idle: () => '',
  loading: () =>
    `<p class="viewer-status__loading"><span class="spinner" aria-hidden="true"></span>${escapeHtml('Cargando el modelo 3D…')}</p>`,
  ready: () => `<p class="visually-hidden">${escapeHtml('Modelo 3D cargado.')}</p>`,
  fitted: () =>
    `<p class="visually-hidden">${escapeHtml('Avatar cargado y ajustado a tus medidas.')}</p>`,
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
 * @param {Promise<import('../modules/avatarScene.js').Measurements | null>} measurements
 *   shape of the avatar; null shows the generic base model
 * @param {(fit: import('../modules/avatarFit.js').AvatarFit) => void} onFit  called with the result
 * @returns {() => void} cleanup that releases the viewer
 */
function mountAvatarViewer(root, measurements, onFit) {
  const stage = root.querySelector('[data-viewer]')
  const slot = root.querySelector('[data-viewer-slot]')
  const status = root.querySelector('[data-viewer-status]')
  const retryButton = root.querySelector('[data-viewer-retry]')
  const actionButtons = [...root.querySelectorAll('[data-viewer-action]')]
  // Controls and explanations that make no sense when the device cannot show the model.
  const viewerOnly = root.querySelectorAll('[data-viewer-toolbar], [data-viewer-help]')
  if (!stage || !slot || !status || !retryButton) return () => {}

  /** @type {import('../modules/avatar3d.js').AvatarViewer | null} */
  let viewer = null
  let disposed = false
  let attempt = 0

  function setState(state, announcement = state) {
    stage.dataset.state = state
    status.innerHTML = VIEWER_STATUS[announcement]()
    for (const button of actionButtons) button.disabled = state !== 'ready'
    retryButton.hidden = state !== 'error'
    for (const element of viewerOnly) element.hidden = state === 'unsupported'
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
      // Wait for both, so the generic body is never shown as if it were the person's.
      const [values] = await Promise.all([measurements, viewer.ready])
      if (disposed || current !== attempt) return
      if (values) onFit(viewer.setMeasurements(values))
      slot.setAttribute('aria-label', values ? FITTED_MODEL_LABEL : BASE_MODEL_LABEL)
      setState('ready', values ? 'fitted' : 'ready')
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
 * The 3D tab shows the avatar with the shape of the latest saved value of each
 * measurement, or the generic base model when there are none, and says which
 * zones have no measurement or are beyond the model; AR sessions are not
 * implemented yet. The measurement panel lists those values with their dates.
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
                aria-label="${escapeHtml(BASE_MODEL_LABEL)}"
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
            <span class="badge badge--ar" data-avatar-badge data-viewer-help>Avatar 3D</span>
            <h2 id="body-stage-title" class="card__title">Tu avatar 3D</h2>
            <p class="card__text" data-viewer-help>Arrástralo para girarlo y pellizca la pantalla o usa la rueda del ratón para acercarlo.</p>
          </section>
          <section class="card" aria-labelledby="avatar-fit-title" data-viewer-help>
            <h2 id="avatar-fit-title" class="card__title">Qué refleja tu avatar</h2>
            <div>
              <p class="card__text" data-avatar-text>Consultando tus registros…</p>
              <!-- Persistent live region: only its content changes. -->
              <div data-avatar-limits role="status"></div>
            </div>
            <p class="card__text">La figura es una representación aproximada, no un escaneo ni un diagnóstico.</p>
            <details class="measure-guide">
              <summary class="measure-guide__summary">Cómo se ajusta</summary>
              <p>La app mide el modelo 3D con una cinta virtual, en los mismos puntos donde te mides, y cambia su forma hasta que esos contornos coinciden con los tuyos en centímetros. El peso solo orienta el volumen general.</p>
              <p>Unas pocas medidas no describen un cuerpo completo. Por eso la figura puede no parecerse a ti aunque los contornos coincidan, y no muestra tu composición corporal.</p>
            </details>
          </section>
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
      const arStatusSlot = container.querySelector('[data-ar-status]')
      const avatarBadge = container.querySelector('[data-avatar-badge]')
      const avatarText = container.querySelector('[data-avatar-text]')
      const avatarLimits = container.querySelector('[data-avatar-limits]')
      let disposed = false

      /** Latest measurements for the avatar, or null for the base model; also fills its texts. */
      async function loadMeasurements() {
        let latest = null
        let text =
          'Todavía no hay medidas guardadas, así que ves el modelo base, igual para todas las personas. Cuando registres las tuyas, el avatar se ajustará a ellas.'
        try {
          const records = await listRecords()
          if (records.length > 0) {
            latest = latestValues(records)
            text = avatarFitText(latest)
          }
        } catch (error) {
          console.error('Could not read the measurements of the avatar:', error)
          text = 'No se pudieron leer tus medidas, así que ves el modelo base, igual para todas las personas.'
        }
        if (!disposed) {
          avatarBadge.textContent = latest ? 'Representación aproximada' : 'Modelo base genérico'
          avatarText.textContent = text
        }
        return latest && withoutDates(latest)
      }

      const cleanupViewer = mountAvatarViewer(container, loadMeasurements(), ({ zones }) => {
        const text = avatarLimitsText(zones)
        avatarLimits.innerHTML = text
          ? notice({ tone: 'info', title: 'El modelo no llega a todas tus medidas', text })
          : ''
      })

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
