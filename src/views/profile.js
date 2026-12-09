import { pageHeader } from '../components/pageHeader.js'
import { segmentedControl } from '../components/choice.js'
import { clearPreferences } from '../services/preferences.js'
import { escapeHtml } from '../utils/html.js'

const PRIVACY_ITEMS = [
  'MetamorphAR no envía tus datos a ningún servidor.',
  'Las medidas no se guardan en esta versión; cuando se guarden, será solo en este dispositivo.',
  'La app todavía no usa la cámara. Solo la pedirá para la realidad aumentada.',
]

const UPCOMING_ITEMS = [
  'Objetivo personal opcional.',
  'Recordatorios para registrar tus medidas.',
  'Exportar y borrar tus registros.',
]

/**
 * Builds a static asset URL prefixed with Vite's configured base path so links
 * continue to resolve when deployed under a subdirectory.
 *
 * @param {string} relativePath
 * @returns {string}
 */
function buildBaseUrl(relativePath) {
  const rawBase = import.meta.env.BASE_URL ?? '/'
  const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`
  return `${normalizedBase}${relativePath.replace(/^\/+/, '')}`
}

/**
 * Profile view ("Perfil") showing local profile entry, unit preferences,
 * privacy statements, device data actions, upcoming capabilities and credits.
 */
export default {
  title: 'Perfil',
  render(container) {
    const interLicenseHref = escapeHtml(buildBaseUrl('licenses/Inter-OFL-1.1.txt'))
    const manropeLicenseHref = escapeHtml(buildBaseUrl('licenses/Manrope-OFL-1.1.txt'))

    container.innerHTML = `
      ${pageHeader({ title: 'Perfil', subtitle: 'Tus datos, preferencias y privacidad.' })}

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
        <p class="card__text">Este dispositivo solo guarda que ya viste la bienvenida. No se guardan medidas ni datos personales.</p>
        <div class="button-row">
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
        <p class="card__text">Prototipo en desarrollo de un trabajo de grado. MetamorphAR no es una herramienta médica ni de diagnóstico.</p>
        <p class="card__text">Fuentes tipográficas bajo la SIL Open Font License 1.1:</p>
        <!-- Text buttons instead of inline links: the guide asks for 48px touch targets. -->
        <div class="button-row">
          <a class="button button--text" href="${interLicenseHref}">Licencia de Inter</a>
          <a class="button button--text" href="${manropeLicenseHref}">Licencia de Manrope</a>
        </div>
      </section>
    `

    // Link the disabled imperial radio to the explanation paragraph.
    const imperialInput = container.querySelector('input[name="units"][value="imperial"]')
    imperialInput?.setAttribute('aria-describedby', 'units-reason')

    const clearButton = container.querySelector('[data-clear-preferences]')

    function handleClear() {
      const confirmed = window.confirm(
        '¿Borrar los datos de este dispositivo? Volverás a ver la bienvenida.',
      )
      if (!confirmed) return
      clearPreferences()
      window.location.hash = '#/onboarding/1'
    }

    clearButton?.addEventListener('click', handleClear)

    return () => {
      clearButton?.removeEventListener('click', handleClear)
    }
  },
}
