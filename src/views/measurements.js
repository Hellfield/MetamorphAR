import { pageHeader } from '../components/pageHeader.js'
import { notice } from '../components/notice.js'
import {
  measurementFields,
  initMeasurementFields,
  readMeasurementFields,
  showMeasurementErrors,
  bindLiveErrorClearing,
} from '../components/measurementForm.js'
import { validateEntry } from '../services/anthropometry.js'
import { setOnboardingCompleted } from '../services/preferences.js'
import {
  getMeasurementDraft,
  setMeasurementDraft,
  clearMeasurementDraft,
  clearDrafts,
} from '../state/drafts.js'

/**
 * Creates the measurement form view for either regular updates or the initial
 * local-profile setup flow. Nothing is persisted in this prototype.
 *
 * @param {'update' | 'initial'} mode
 */
export function createMeasurementsView(mode) {
  const isInitial = mode === 'initial'

  return {
    title: isInitial ? 'Medidas iniciales' : 'Registrar medidas',
    ...(isInitial ? { layout: 'fullscreen' } : {}),
    render(container) {
      const topBack = isInitial
        ? `
          <div class="local-profile__top">
            <a class="button button--text local-profile__back" href="#/perfil-local">
              <span aria-hidden="true">←</span>
              <span>Atrás</span>
            </a>
          </div>
        `
        : ''

      const header = isInitial
        ? pageHeader({
            title: 'Tus medidas iniciales',
            subtitle: 'Serán tu punto de partida para ver tu evolución.',
          })
        : pageHeader({
            title: 'Registrar medidas',
            subtitle: 'Anota solo lo que hayas medido.',
          })

      const secondaryAction = isInitial
        ? '<button class="button button--secondary" type="button" data-skip-measurements>Omitir por ahora</button>'
        : '<a class="button button--secondary" href="#/inicio" data-cancel-measurements>Cancelar</a>'

      const content = `
        ${topBack}
        ${header}
        ${notice({
          tone: 'warning',
          title: 'Prototipo',
          text: 'Esta versión todavía no guarda medidas. Podrás revisarlas, pero se descartarán al confirmar.',
        })}
        ${notice({
          tone: 'info',
          text: 'Deja vacías las medidas que no hayas tomado. No se completarán con valores anteriores.',
        })}
        <div data-form-error></div>
        <form novalidate class="stack" data-measurements-form>
          ${measurementFields({ draft: getMeasurementDraft() })}
          <div class="button-row">
            <button class="button button--primary" type="submit">Revisar</button>
            ${secondaryAction}
          </div>
        </form>
      `

      container.innerHTML = isInitial ? `<div class="local-profile">${content}</div>` : content

      const form = container.querySelector('[data-measurements-form]')
      const formErrorSlot = container.querySelector('[data-form-error]')
      const cancelLink = container.querySelector('[data-cancel-measurements]')
      const skipButton = container.querySelector('[data-skip-measurements]')

      initMeasurementFields(form)
      const cleanupLiveErrors = bindLiveErrorClearing(form)

      function handleSubmit(event) {
        event.preventDefault()
        const raw = readMeasurementFields(form)
        const result = validateEntry(raw)
        const firstInvalid = showMeasurementErrors(form, result.errors)

        if (Object.keys(result.errors).length > 0) {
          if (formErrorSlot) {
            formErrorSlot.innerHTML = notice({
              tone: 'error',
              live: true,
              text: 'Revisa los campos marcados.',
            })
          }
          firstInvalid?.focus()
          return
        }

        if (result.formError) {
          if (formErrorSlot) {
            formErrorSlot.innerHTML = notice({
              tone: 'error',
              live: true,
              text: result.formError,
            })
          }
          form?.querySelector('#m-weightKg')?.focus()
          return
        }

        if (formErrorSlot) {
          formErrorSlot.innerHTML = ''
        }
        setMeasurementDraft(raw)
        window.location.hash = isInitial ? '#/perfil-local/revisar' : '#/medidas/revisar'
      }

      function handleCancel() {
        clearMeasurementDraft()
      }

      function handleSkip() {
        clearDrafts()
        setOnboardingCompleted(true)
        window.location.hash = '#/inicio'
      }

      form?.addEventListener('submit', handleSubmit)
      cancelLink?.addEventListener('click', handleCancel)
      skipButton?.addEventListener('click', handleSkip)

      return () => {
        cleanupLiveErrors()
        form?.removeEventListener('submit', handleSubmit)
        cancelLink?.removeEventListener('click', handleCancel)
        skipButton?.removeEventListener('click', handleSkip)
      }
    },
  }
}

export default createMeasurementsView('update')
export const initialMeasurements = createMeasurementsView('initial')
