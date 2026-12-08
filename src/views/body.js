import { pageHeader } from '../components/pageHeader.js'
import { tabs, initTabs } from '../components/tabs.js'
import { statList } from '../components/cards.js'
import { notice } from '../components/notice.js'
import { icon } from '../components/icons.js'
import { MEASUREMENTS } from '../services/anthropometry.js'
import { checkArSupport, AR_SUPPORT_MESSAGES } from '../modules/augmentedReality.js'
import { escapeHtml } from '../utils/html.js'

const AR_REQUIREMENTS = [
  'Un dispositivo y un navegador compatibles con realidad aumentada, por ejemplo un teléfono Android con ARCore y Chrome.',
  'Permiso para usar la cámara.',
  'Una superficie plana y bien iluminada, como el suelo o una mesa.',
]

/**
 * Builds the "Mi cuerpo" view with 3D and augmented reality tabs.
 * Neither the 3D avatar nor AR sessions are implemented in this version,
 * and there is no measurement persistence yet (every value is shown as
 * "Sin registro").
 *
 * @param {'3d' | 'ra'} [initialMode='3d']
 */
export function createBodyView(initialMode = '3d') {
  return {
    title: 'Mi cuerpo',
    render(container) {
      const latestRecord = null // no measurement storage in this version

      const panel3d = `
        <div class="stack">
          <section class="body-stage" aria-labelledby="body-stage-title">
            <div class="body-stage__illustration" aria-hidden="true">
              ${icon('body', 96)}
            </div>
            <span class="badge">Vista previa no disponible</span>
            <h2 id="body-stage-title" class="card__title">Visor 3D en desarrollo</h2>
            <p class="card__text">Cuando el modelo 3D esté listo, aquí podrás girarlo, acercarlo y verlo de frente, de lado y de espalda. Por ahora no se muestra ninguna representación.</p>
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
            <p class="card__meta">Último registro: ${latestRecord ? escapeHtml(latestRecord.date) : 'ninguno todavía'}</p>
          </div>
          ${statList(
            MEASUREMENTS.map(({ label, unit }) => ({
              label: escapeHtml(label),
              value: null,
              unit: escapeHtml(unit),
            })),
          )}
          <div class="button-row">
            <a class="button button--primary" href="#/medidas">Registrar medidas</a>
          </div>
        </section>
      `

      const cleanupTabs = initTabs(container)
      const arStatusSlot = container.querySelector('[data-ar-status]')
      let disposed = false

      checkArSupport().then((status) => {
        if (disposed || !arStatusSlot) return
        const { tone, title, text } = AR_SUPPORT_MESSAGES[status] ?? AR_SUPPORT_MESSAGES.error
        arStatusSlot.innerHTML = notice({ tone, title, text })
      })

      return () => {
        disposed = true
        cleanupTabs()
      }
    },
  }
}

export default createBodyView('3d')
export const bodyAr = createBodyView('ra')
