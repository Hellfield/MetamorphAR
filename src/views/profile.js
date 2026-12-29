import { pageHeader } from '../components/pageHeader.js'
import { segmentedControl } from '../components/choice.js'
import { notice } from '../components/notice.js'
import { clearPreferences } from '../services/preferences.js'
import { deleteDatabase } from '../services/storage.js'
import { clearAvatarPortrait } from '../state/avatarPortrait.js'
import { clearDrafts } from '../state/drafts.js'
import { escapeHtml } from '../utils/html.js'
import { publicUrl } from '../utils/url.js'

const PRIVACY_ITEMS = [
  'Silhouette no envía tus datos a ningún servidor.',
  'Tus medidas se guardan solo en este navegador, en este dispositivo. No están cifradas: cualquiera con acceso a este navegador podría verlas.',
  'La app todavía no usa la cámara. Solo la pedirá para la realidad aumentada.',
]

const UPCOMING_ITEMS = [
  'Objetivo personal opcional.',
  'Recordatorios para registrar tus medidas.',
  'Exportar tus registros.',
]

/**
 * Profile view ("Perfil") showing local profile entry, unit preferences,
 * privacy statements, device data actions, upcoming capabilities and credits.
 */
export default {
  title: 'Perfil',
  render(container) {
    const manropeLicenseHref = escapeHtml(publicUrl('licenses/Manrope-OFL-1.1.txt'))
    const threeLicenseHref = escapeHtml(publicUrl('licenses/three.js-MIT.txt'))
    const meshoptLicenseHref = escapeHtml(publicUrl('licenses/meshoptimizer-MIT.txt'))
    const chartLicenseHref = escapeHtml(publicUrl('licenses/chart.js-MIT.txt'))
    const colorLicenseHref = escapeHtml(publicUrl('licenses/kurkle-color-MIT.txt'))

    container.innerHTML = `
      ${pageHeader({ title: 'Perfil', subtitle: 'Tus datos, preferencias y privacidad.', tape: true })}

      <section class="card profile-section" aria-labelledby="profile-account-title">
        <h2 id="profile-account-title" class="card__title">Tu perfil</h2>
        <p class="card__text">Todavía no hay un perfil guardado: en esta versión el nombre o alias no se conserva.</p>
        <div class="button-row">
          <a class="button button--secondary" href="#/perfil-local">Configurar perfil local</a>
        </div>
      </section>

      <section class="card profile-section" aria-labelledby="profile-preferences-title">
        <h2 id="profile-preferences-title" class="card__title">Preferencias</h2>
        ${segmentedControl({
          name: 'units',
          legend: 'Unidades',
          value: 'metric',
          options: [
            { value: 'metric', label: 'Métrico (kg, cm)' },
            { value: 'imperial', label: 'Imperial (lb, in)', disabled: true },
          ],
        })}
        <p class="card__text" id="units-reason">Por ahora solo está disponible el sistema métrico.</p>
      </section>

      <section class="card profile-section" aria-labelledby="profile-privacy-title">
        <h2 id="profile-privacy-title" class="card__title">Privacidad y permisos</h2>
        <ul class="profile-list">
          ${PRIVACY_ITEMS.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
        </ul>
      </section>

      <section class="card profile-section" aria-labelledby="profile-device-data-title">
        <h2 id="profile-device-data-title" class="card__title">Datos de este dispositivo</h2>
        <p class="card__text">Este dispositivo guarda tus registros de medidas y que ya viste la bienvenida. Puedes revisar, editar o borrar cada registro en Progreso, pestaña Historial.</p>
        <div role="status" data-clear-status></div>
        <div class="button-row">
          <a class="button button--secondary" href="#/progreso?seccion=historial">Ver mis registros</a>
          <a class="button button--secondary" href="#/onboarding/1">Ver la bienvenida de nuevo</a>
          <button class="button button--secondary" type="button" data-clear-preferences>Borrar datos de este dispositivo</button>
        </div>
      </section>

      <section class="card profile-section" aria-labelledby="profile-upcoming-title">
        <div class="profile-section__header">
          <h2 id="profile-upcoming-title" class="card__title">Próximamente</h2>
          <span class="badge">En desarrollo</span>
        </div>
        <ul class="profile-list">
          ${UPCOMING_ITEMS.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
        </ul>
      </section>

      <section class="card profile-section" aria-labelledby="profile-about-title">
        <h2 id="profile-about-title" class="card__title">Acerca de</h2>
        <p class="card__text">Prototipo en desarrollo de un trabajo de grado. Silhouette no es una herramienta médica ni de diagnóstico.</p>
        <p class="card__text">La tipografía es Manrope, bajo la SIL Open Font License 1.1.</p>
        <!-- Text buttons instead of inline links: the guide asks for 48px touch targets. -->
        <div class="button-row">
          <a class="button button--text" href="${manropeLicenseHref}">Licencia de Manrope</a>
        </div>
        <p class="card__text">El visor 3D usa Three.js y el decodificador de meshoptimizer, ambos bajo la licencia MIT. El modelo base del avatar deriva de Human Base Meshes de Blender Studio, de dominio público (CC0).</p>
        <div class="button-row">
          <a class="button button--text" href="${threeLicenseHref}">Licencia de Three.js</a>
          <a class="button button--text" href="${meshoptLicenseHref}">Licencia de meshoptimizer</a>
        </div>
        <p class="card__text">Las gráficas usan Chart.js y su librería de color, @kurkle/color, ambas bajo la licencia MIT.</p>
        <div class="button-row">
          <a class="button button--text" href="${chartLicenseHref}">Licencia de Chart.js</a>
          <a class="button button--text" href="${colorLicenseHref}">Licencia de @kurkle/color</a>
        </div>
      </section>
    `

    // Link the disabled imperial radio to the explanation paragraph.
    const imperialInput = container.querySelector('input[name="units"][value="imperial"]')
    imperialInput?.setAttribute('aria-describedby', 'units-reason')

    const clearButton = container.querySelector('[data-clear-preferences]')
    const clearStatus = container.querySelector('[data-clear-status]')
    let disposed = false

    async function handleClear() {
      const confirmed = window.confirm(
        '¿Borrar todos los datos de este dispositivo? Se borrarán tus registros de medidas y volverás a ver la bienvenida. Esta acción no se puede deshacer.',
      )
      if (!confirmed) return

      if (clearButton) clearButton.disabled = true
      try {
        await deleteDatabase()
      } catch (error) {
        console.error('Could not delete the local database:', error)
        if (disposed) return
        if (clearButton) clearButton.disabled = false
        if (clearStatus) {
          clearStatus.innerHTML = notice({
            tone: 'error',
            text: 'No se pudieron borrar tus registros. Cierra otras pestañas de Silhouette e inténtalo de nuevo.',
          })
        }
        return
      }

      clearDrafts()
      clearAvatarPortrait()
      clearPreferences()
      window.location.hash = '#/onboarding/1'
    }

    clearButton?.addEventListener('click', handleClear)

    return () => {
      disposed = true
      clearButton?.removeEventListener('click', handleClear)
    }
  },
}
