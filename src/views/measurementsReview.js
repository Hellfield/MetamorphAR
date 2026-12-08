import { pageHeader } from '../components/pageHeader.js'
import { notice } from '../components/notice.js'
import { emptyState } from '../components/emptyState.js'
import {
  MEASUREMENTS,
  formatMeasurement,
  validateEntry,
} from '../services/anthropometry.js'
import { setOnboardingCompleted } from '../services/preferences.js'
import {
  getMeasurementDraft,
  getProfileAlias,
  clearDrafts,
} from '../state/drafts.js'
import { escapeHtml } from '../utils/html.js'

const dateFormat = new Intl.DateTimeFormat('es', { dateStyle: 'long' })
const listFormat = new Intl.ListFormat('es', { style: 'long', type: 'conjunction' })

/**
 * Formats a YYYY-MM-DD date string in Spanish using a local Date object
 * so time-zone offsets never shift the calendar day.
 * @param {string} isoDate
 * @returns {string}
 */
function formatLocalIsoDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number)
  return dateFormat.format(new Date(year, month - 1, day))
}

/**
 * Creates the measurement review view for either regular updates or the
 * initial local-profile setup flow. Confirming discards the in-memory draft
 * without saving it.
 *
 * @param {'update' | 'initial'} mode
 */
export function createReviewView(mode) {
  const isInitial = mode === 'initial'
  const formPath = isInitial ? '#/perfil-local/medidas' : '#/medidas'

  return {
    title: isInitial ? 'Revisar perfil' : 'Revisar medidas',
    ...(isInitial ? { layout: 'fullscreen' } : {}),
    render(container) {
      const draft = getMeasurementDraft()
      const result = draft ? validateEntry(draft) : null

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
          <dd class="review-list__value">${escapeHtml(formatLocalIsoDate(recordedOn))}</dd>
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
          title: isInitial ? 'Revisa tu perfil' : 'Revisa tus medidas',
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
        <div class="button-row">
          <a class="button button--secondary" href="${formPath}">Editar</a>
          <button class="button button--primary" type="button" data-confirm-measurements>Confirmar</button>
        </div>
      `

      container.innerHTML = isInitial
        ? `<div class="local-profile">${reviewMarkup}</div>`
        : reviewMarkup

      const confirmButton = container.querySelector('[data-confirm-measurements]')

      function handleConfirm() {
        clearDrafts()
        if (isInitial) {
          setOnboardingCompleted(true)
        }

        const confirmedMarkup = `
          ${pageHeader({ title: 'Revisión terminada' })}
          ${notice({
            tone: 'info',
            live: true,
            title: 'Medidas no guardadas',
            text: 'Este prototipo todavía no guarda medidas: los valores se descartaron. El guardado llegará en una próxima versión.',
          })}
          <div class="button-row">
            <a class="button button--primary" href="#/inicio">Ir a Inicio</a>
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
        confirmButton?.removeEventListener('click', handleConfirm)
      }
    },
  }
}

export default createReviewView('update')
export const initialReview = createReviewView('initial')
