import { pageHeader } from '../components/pageHeader.js'
import { notice } from '../components/notice.js'
import { emptyState } from '../components/emptyState.js'
import {
  MEASUREMENTS,
  formatMeasurement,
  validateEntry,
} from '../services/anthropometry.js'
import { setButtonLoading } from '../components/button.js'
import {
  createRecord,
  updateRecord,
  RecordNotFoundError,
} from '../services/measurementRecords.js'
import { StorageError } from '../services/storage.js'
import { setOnboardingCompleted } from '../services/preferences.js'
import {
  getMeasurementDraft,
  getProfileAlias,
  clearDrafts,
} from '../state/drafts.js'
import { escapeHtml } from '../utils/html.js'
import { formatIsoDate } from '../utils/date.js'
import { HISTORY_PATH } from './measurements.js'

const listFormat = new Intl.ListFormat('es', { style: 'long', type: 'conjunction' })

/**
 * Spanish message for a failed save.
 * @param {unknown} error
 * @returns {string}
 */
function saveErrorText(error) {
  if (error instanceof RecordNotFoundError) {
    return 'Este registro ya no existe; puede que se haya borrado en otra pestaña.'
  }
  if (error instanceof StorageError) {
    return `${error.message} Tus datos siguen en el formulario.`
  }
  return 'Ocurrió un error inesperado. Tus datos siguen en el formulario.'
}

/**
 * Creates the measurement review view for new records, the initial
 * local-profile setup and edits of a saved record (the draft carries its id).
 * Confirming saves the record in IndexedDB on this device.
 *
 * @param {'update' | 'initial'} mode
 */
export function createReviewView(mode) {
  const isInitial = mode === 'initial'

  return {
    title: isInitial ? 'Revisar perfil' : 'Revisar medidas',
    ...(isInitial ? { layout: 'fullscreen' } : {}),
    render(container) {
      const draft = getMeasurementDraft()
      const result = draft ? validateEntry(draft) : null
      const recordId = !isInitial ? (draft?.recordId ?? null) : null
      const isEdit = recordId !== null
      const formPath = isInitial
        ? '#/perfil-local/medidas'
        : isEdit
          ? `#/medidas/editar?id=${encodeURIComponent(recordId)}`
          : '#/medidas'

      if (!result?.valid) {
        const emptyMarkup = `
          ${pageHeader({ title: 'Revisar medidas' })}
          ${emptyState({
            iconName: 'info',
            title: 'No hay medidas para revisar',
            text: 'Vuelve al formulario para anotar tus medidas.',
            action: `<a class="button button--primary" href="${formPath}">Ir al formulario</a>`,
          })}
        `
        container.innerHTML = isInitial
          ? `<div class="local-profile">${emptyMarkup}</div>`
          : emptyMarkup
        return () => {}
      }

      const { recordedOn, measurements } = result.record
      const alias = isInitial ? getProfileAlias() : null

      /** @type {string[]} */
      const rows = []

      if (isInitial && typeof alias === 'string') {
        rows.push(`
          <div class="review-list__row">
            <dt class="review-list__label">Nombre o alias</dt>
            <dd class="review-list__value">${escapeHtml(alias)}</dd>
          </div>
        `)
      }

      rows.push(`
        <div class="review-list__row">
          <dt class="review-list__label">Fecha</dt>
          <dd class="review-list__value">${escapeHtml(formatIsoDate(recordedOn))}</dd>
        </div>
      `)

      /** @type {string[]} */
      const missingLabels = []

      for (const { key, label, unit } of MEASUREMENTS) {
        const value = measurements[key]
        if (value === null) {
          missingLabels.push(label)
        } else {
          rows.push(`
            <div class="review-list__row">
              <dt class="review-list__label">${escapeHtml(label)}</dt>
              <dd class="review-list__value numeric">${escapeHtml(formatMeasurement(value))} ${escapeHtml(unit)}</dd>
            </div>
          `)
        }
      }

      const missingNotice =
        missingLabels.length > 0
          ? `<p class="card__text">Sin medir en esta fecha: ${escapeHtml(listFormat.format(missingLabels))}.</p>`
          : ''

      const representationEmptyState = isInitial
        ? emptyState({
            badge: 'En desarrollo',
            iconName: 'body',
            title: 'Tu primera representación',
            text: 'El modelo 3D aún no está implementado, así que todavía no se genera una representación con estas medidas.',
          })
        : ''

      const reviewMarkup = `
        ${pageHeader({
          title: isInitial ? 'Revisa tu perfil' : isEdit ? 'Revisa los cambios' : 'Revisa tus medidas',
          subtitle: 'Comprueba que los datos sean correctos antes de confirmar.',
        })}
        <section class="card" aria-labelledby="review-data-title">
          <h2 id="review-data-title" class="card__title">Datos de la medición</h2>
          <dl class="review-list">
            ${rows.join('')}
          </dl>
          ${missingNotice}
        </section>
        ${representationEmptyState}
        <div data-save-error></div>
        <div class="button-row">
          <a class="button button--secondary" href="${formPath}">Editar</a>
          <button class="button button--primary" type="button" data-confirm-measurements>Confirmar</button>
        </div>
      `

      container.innerHTML = isInitial
        ? `<div class="local-profile">${reviewMarkup}</div>`
        : reviewMarkup

      const confirmButton = container.querySelector('[data-confirm-measurements]')

      const saveErrorSlot = container.querySelector('[data-save-error]')
      let disposed = false
      let saving = false

      async function handleConfirm() {
        if (saving) return
        saving = true
        setButtonLoading(confirmButton, true, 'Guardando…')
        if (saveErrorSlot) saveErrorSlot.innerHTML = ''

        try {
          if (isEdit) {
            await updateRecord(recordId, { recordedOn, measurements })
          } else {
            await createRecord({ recordedOn, measurements })
          }
        } catch (error) {
          console.error('Could not save the measurement record:', error)
          saving = false
          if (disposed) return
          setButtonLoading(confirmButton, false)
          if (saveErrorSlot) {
            saveErrorSlot.innerHTML = notice({
              tone: 'error',
              live: true,
              title: 'No se pudo guardar',
              text: saveErrorText(error),
            })
          }
          confirmButton?.focus()
          return
        }

        clearDrafts()
        if (isInitial) {
          setOnboardingCompleted(true)
        }
        if (disposed) return

        const confirmedMarkup = `
          ${pageHeader({ title: isEdit ? 'Cambios guardados' : 'Medidas guardadas' })}
          ${notice({
            tone: 'success',
            live: true,
            text: `${isEdit ? 'El registro' : 'Tu registro'} del ${formatIsoDate(recordedOn)} quedó guardado en este dispositivo.`,
          })}
          <div class="button-row">
            <a class="button button--primary" href="#/inicio">Ir a Inicio</a>
            <a class="button button--secondary" href="${HISTORY_PATH}">Ver historial</a>
          </div>
        `

        container.innerHTML = isInitial
          ? `<div class="local-profile">${confirmedMarkup}</div>`
          : confirmedMarkup

        const heading = container.querySelector('h1')
        if (heading) {
          heading.setAttribute('tabindex', '-1')
          heading.focus()
        }
      }

      confirmButton?.addEventListener('click', handleConfirm)

      return () => {
        disposed = true
        confirmButton?.removeEventListener('click', handleConfirm)
      }
    },
  }
}

export default createReviewView('update')
export const initialReview = createReviewView('initial')
