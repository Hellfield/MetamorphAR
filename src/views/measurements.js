import { pageHeader } from '../components/pageHeader.js'
import { notice } from '../components/notice.js'
import { emptyState } from '../components/emptyState.js'
import {
  measurementFields,
  initMeasurementFields,
  readMeasurementFields,
  showMeasurementErrors,
  bindLiveErrorClearing,
  setPreviousHints,
  valueToFieldText,
} from '../components/measurementForm.js'
import { MEASUREMENTS, validateEntry } from '../services/anthropometry.js'
import { getRecord, listRecords, latestValues } from '../services/measurementRecords.js'
import { setOnboardingCompleted } from '../services/preferences.js'
import {
  getMeasurementDraft,
  setMeasurementDraft,
  clearMeasurementDraft,
  clearDrafts,
} from '../state/drafts.js'
import { hashParam } from '../utils/url.js'

export const HISTORY_PATH = '#/progreso?seccion=historial'

/**
 * Previous values for the form hints: the latest value of each measurement,
 * leaving out the record being edited and anything recorded after its date.
 *
 * @param {import('../services/measurementRecords.js').MeasurementRecord[]} records
 * @param {{ id: string, recordedOn: string } | null} editing
 */
function previousValues(records, editing) {
  const candidates = editing
    ? records.filter((record) => record.id !== editing.id && record.recordedOn <= editing.recordedOn)
    : records
  return latestValues(candidates)
}

function missingRecordMarkup() {
  return emptyState({
    iconName: 'info',
    title: 'Este registro no existe',
    text: 'Puede que se haya borrado. Vuelve al historial para elegir otro.',
    action: `<a class="button button--primary" href="${HISTORY_PATH}">Ir al historial</a>`,
  })
}

function storageErrorMarkup() {
  return notice({
    tone: 'error',
    live: true,
    title: 'No se pudo leer el registro',
    text: 'El almacenamiento de este navegador no está disponible. Recarga la página e inténtalo de nuevo.',
  })
}

/**
 * Creates the measurement form view.
 *   - 'update': new record from the main app.
 *   - 'initial': first record during the local-profile setup.
 *   - 'edit': corrects a saved record (`#/medidas/editar?id=…`).
 * The form only validates and keeps a draft; saving happens on the review view.
 *
 * @param {'update' | 'initial' | 'edit'} mode
 */
export function createMeasurementsView(mode) {
  const isInitial = mode === 'initial'
  const isEdit = mode === 'edit'

  const headers = {
    update: { title: 'Registrar medidas', subtitle: 'Anota solo lo que hayas medido.' },
    initial: {
      title: 'Tus medidas iniciales',
      subtitle: 'Serán tu punto de partida para ver tu evolución.',
    },
    edit: { title: 'Editar registro', subtitle: 'Corrige la fecha o los valores de este registro.' },
  }

  const titles = {
    update: 'Registrar medidas',
    initial: 'Medidas iniciales',
    edit: 'Editar registro',
  }

  return {
    title: titles[mode],
    ...(isInitial ? { layout: 'fullscreen' } : {}),
    render(container) {
      let disposed = false
      /** @type {(() => void) | null} */
      let cleanupForm = null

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

      // The header renders synchronously so the router can focus the h1;
      // the form goes into the slot (in edit mode, after the record loads).
      const content = `
        ${topBack}
        ${pageHeader({ ...headers[mode], tape: true })}
        <div class="stack" data-form-slot></div>
      `
      container.innerHTML = isInitial ? `<div class="local-profile">${content}</div>` : content
      const slot = container.querySelector('[data-form-slot]')

      /**
       * Renders and wires the form inside the slot.
       * @param {import('../state/drafts.js').MeasurementDraft | null} draft
       * @param {{ id: string, recordedOn: string } | null} editing
       */
      function mountForm(draft, editing) {
        if (!slot) return

        const secondaryAction = isInitial
          ? '<button class="button button--secondary" type="button" data-skip-measurements>Omitir por ahora</button>'
          : `<a class="button button--secondary" href="${isEdit ? HISTORY_PATH : '#/inicio'}" data-cancel-measurements>Cancelar</a>`

        slot.innerHTML = `
          ${notice({
            tone: 'info',
            text: 'Deja vacías las medidas que no hayas tomado. No se completarán con valores anteriores.',
          })}
          <div data-form-error></div>
          <form novalidate class="stack" data-measurements-form>
            ${measurementFields({ draft })}
            <div class="button-row">
              <button class="button button--primary" type="submit">Revisar</button>
              ${secondaryAction}
            </div>
          </form>
        `

        const form = slot.querySelector('[data-measurements-form]')
        const formErrorSlot = slot.querySelector('[data-form-error]')
        const cancelLink = slot.querySelector('[data-cancel-measurements]')
        const skipButton = slot.querySelector('[data-skip-measurements]')

        initMeasurementFields(form)
        const cleanupLiveErrors = bindLiveErrorClearing(form)

        listRecords()
          .then((records) => {
            if (!disposed) setPreviousHints(form, previousValues(records, editing))
          })
          .catch(() => {
            if (!disposed) setPreviousHints(form, null)
          })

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
          setMeasurementDraft({ ...raw, recordId: editing?.id ?? null })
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

        cleanupForm = () => {
          cleanupLiveErrors()
          form?.removeEventListener('submit', handleSubmit)
          cancelLink?.removeEventListener('click', handleCancel)
          skipButton?.removeEventListener('click', handleSkip)
        }
      }

      /** @param {string} html */
      function showInSlot(html) {
        if (slot) slot.innerHTML = html
      }

      if (!isEdit) {
        const draft = getMeasurementDraft()
        // A leftover draft from an abandoned edit must not become a new record.
        mountForm(draft?.recordId ? null : draft, null)
      } else {
        const id = hashParam('id')
        const draft = getMeasurementDraft()

        if (!id) {
          showInSlot(missingRecordMarkup())
        } else {
          showInSlot('<p class="card__text" role="status">Cargando el registro…</p>')
          getRecord(id)
            .then((record) => {
              if (disposed) return
              if (!record) {
                showInSlot(missingRecordMarkup())
                return
              }
              const editing = { id: record.id, recordedOn: record.recordedOn }
              if (draft?.recordId === id) {
                // Back from the review with "Editar": keep what was typed.
                mountForm(draft, editing)
                return
              }
              const values = Object.fromEntries(
                MEASUREMENTS.map(({ key }) => [key, valueToFieldText(record.measurements[key])]),
              )
              const editDraft = { date: record.recordedOn, values, recordId: record.id }
              setMeasurementDraft(editDraft)
              mountForm(editDraft, editing)
            })
            .catch(() => {
              if (!disposed) showInSlot(storageErrorMarkup())
            })
        }
      }

      return () => {
        disposed = true
        cleanupForm?.()
      }
    },
  }
}

export default createMeasurementsView('update')
export const initialMeasurements = createMeasurementsView('initial')
export const editMeasurements = createMeasurementsView('edit')
