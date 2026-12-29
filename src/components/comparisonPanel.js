import { avatarViewer, mountAvatarViewer } from './avatarViewer.js'
import { avatarLimitsText, comparedAvatarsText } from './avatarSummary.js'
import { emptyState } from './emptyState.js'
import { notice } from './notice.js'
import { formatChange, formatMeasurement } from '../services/anthropometry.js'
import { changePair, compareRecords, initialPair, recordLabels } from '../services/comparison.js'
import { escapeHtml } from '../utils/html.js'

/**
 * @typedef {import('../services/comparison.js').RecordComparison} RecordComparison
 * @typedef {import('../services/measurementRecords.js').MeasurementRecord} MeasurementRecord
 */

const listFormat = new Intl.ListFormat('es', { style: 'long', type: 'conjunction' })

const FIELDS = [
  { side: 'first', label: 'Primera fecha' },
  { side: 'second', label: 'Segunda fecha' },
]

/**
 * Comparison of two saved records. Call `initComparisonPanel` after inserting it.
 * @returns {string} HTML
 */
export function comparisonPanel() {
  return '<div class="stack" data-comparison></div>'
}

/** Markup for two records or more; `render` fills in the values. */
function comparisonMarkup() {
  return `
    <section class="card progress-compare" aria-labelledby="progress-compare-title">
      <h2 id="progress-compare-title" class="card__title">Comparar dos fechas</h2>
      <p class="card__text">Elige dos registros para ver sus avatares lado a lado y el cambio entre sus medidas.</p>
      <div class="progress-compare__fields" data-compare-fields>
        ${FIELDS.map(
          ({ side, label }) => `
            <div class="field">
              <label class="field__label" for="compare-${side}">${label}</label>
              <select class="field__input progress-compare__select" id="compare-${side}" data-compare-select="${side}"></select>
            </div>`,
        ).join('')}
      </div>
      <!-- Persistent live region: only its content changes. -->
      <p class="card__text progress-compare__moved" role="status" data-compare-moved></p>
      <div class="progress-compare__avatars" data-compare-avatars>
        ${avatarViewer({
          label: 'Avatares 3D de las dos fechas.',
          figures: 2,
          captions: FIELDS.map(({ side }) => `<p aria-hidden="true" data-compare-caption="${side}"></p>`).join(''),
        })}
        <div class="progress-compare__notes" data-viewer-help>
          <p class="card__text" data-compare-shapes></p>
          <p class="card__text">Son figuras aproximadas, a la misma escala. Un cambio de pocos centímetros casi no se nota en ellas: míralo en las cifras.</p>
          <div role="status" data-compare-limits></div>
        </div>
      </div>
      <div data-compare-no-avatars hidden>
        ${notice({
          tone: 'info',
          title: 'Estas fechas no tienen medidas en común',
          text: 'Los avatares se comparan con lo que mediste en las dos fechas, además de la estatura. Elige otra fecha para verlos.',
        })}
      </div>
    </section>
    <section class="card progress-compare" aria-labelledby="progress-changes-title">
      <h2 id="progress-changes-title" class="card__title">Cambio entre las dos fechas</h2>
      <div class="progress-compare__table" data-compare-table></div>
      <p class="card__text" data-compare-unmeasured></p>
      ${notice({
        tone: 'info',
        text: 'Solo se comparan registros reales: Silhouette no muestra cuerpos hipotéticos ni predicciones.',
      })}
    </section>
  `
}

/**
 * The roles keep the table a table when the styles turn its rows into blocks,
 * which they do where four columns do not fit.
 */
function changesTable({ rows }, labels) {
  const amount = (value) =>
    value === null ? '<span class="data-table__empty">Sin registro</span>' : formatMeasurement(value)
  const change = (value) =>
    value === null
      ? '<span aria-hidden="true">—</span><span class="visually-hidden">Hace falta el valor de las dos fechas</span>'
      : formatChange(value)
  const [first, second] = [labels.first, labels.second].map(escapeHtml)
  return `
    <table class="data-table data-table--compare" role="table" aria-labelledby="progress-changes-title">
      <thead role="rowgroup">
        <tr role="row">
          <th role="columnheader" scope="col">Medida</th>
          <th role="columnheader" scope="col">${first}</th>
          <th role="columnheader" scope="col">${second}</th>
          <th role="columnheader" scope="col">Cambio</th>
        </tr>
      </thead>
      <tbody class="numeric" role="rowgroup">
        ${rows
          .map(
            ({ measurement: { label, unit }, ...row }) => `
              <tr role="row">
                <th role="rowheader" scope="row">${escapeHtml(label)} <span class="data-table__unit">${escapeHtml(unit)}</span></th>
                <td role="cell" data-label="${first}">${amount(row.first)}</td>
                <td role="cell" data-label="${second}">${amount(row.second)}</td>
                <td role="cell" data-label="Cambio" class="data-table__change">${change(row.change)}</td>
              </tr>`,
          )
          .join('')}
      </tbody>
    </table>
  `
}

/** What the panel says while there is nothing to compare. */
function messageMarkup(records, loadFailed) {
  if (loadFailed) {
    return notice({
      tone: 'error',
      text: 'No se pudieron leer tus registros guardados en este navegador. Recarga la página e inténtalo de nuevo.',
    })
  }
  if (!records) return '<p class="card__text">Consultando tus registros…</p>'
  const [only] = recordLabels(records).values()
  return emptyState({
    iconName: 'body',
    title: only ? 'Falta otro registro para comparar' : 'Todavía no hay registros',
    text: only
      ? `Por ahora solo tienes el del ${escapeHtml(only)}. Cuando guardes otro, aquí verás los dos lado a lado.`
      : 'Para comparar hacen falta al menos dos registros. Aquí verás sus avatares lado a lado y el cambio entre sus medidas.',
    action: '<a class="button button--primary" href="#/medidas">Registrar medidas</a>',
  })
}

/**
 * Lets the person choose two records and shows their avatars side by side and
 * the difference between their measurements. It starts with the oldest and the
 * newest; the first one is always the older of the two.
 *
 * @param {HTMLElement} root  contains the markup of `comparisonPanel`
 * @returns {{ update: (records: MeasurementRecord[] | null, failed?: boolean) => void, dispose: () => void }}
 *   `update` takes the records, newest first, or null while they load or if they cannot be read
 */
export function initComparisonPanel(root) {
  const panel = root.querySelector('[data-comparison]')
  const find = (name) => panel.querySelector(`[data-compare-${name}]`)

  /** @type {MeasurementRecord[]} */
  let records = []
  /** @type {import('../services/comparison.js').RecordPair | null} */
  let pair = null
  /** @type {RecordComparison | null} */
  let comparison = null
  /** Dates of the two records, as text. */
  let labels = { first: '', second: '' }
  /** @type {ReturnType<typeof mountAvatarViewer> | null} */
  let viewer = null

  function getScene() {
    const { avatars } = comparison
    if (!avatars) return { people: [], label: '', announcement: '' } // the stage is hidden
    return {
      people: [avatars.first, avatars.second],
      label: `Avatares 3D ajustados a tus medidas, a la misma escala: a la izquierda, el del ${labels.first}; a la derecha, el del ${labels.second}. Usa los botones de vista y zoom para girarlos y acercarlos a la vez.`,
      announcement: `Avatares del ${labels.first} y del ${labels.second}.`,
      onFit: showLimits,
    }
  }

  function showLimits(fits) {
    find('limits').innerHTML = fits
      .map(({ zones }, index) => {
        const text = avatarLimitsText(zones)
        const date = index === 0 ? labels.first : labels.second
        return text ? notice({ tone: 'info', title: `El modelo no llega a tus medidas del ${date}`, text }) : ''
      })
      .join('')
  }

  function fillSelects() {
    const names = recordLabels(records)
    const days = new Set(records.map(({ recordedOn }) => recordedOn))
    // Several records of one day have longer names, which need the whole width of a phone.
    find('fields').classList.toggle('progress-compare__fields--long', days.size < records.length)
    for (const { side } of FIELDS) {
      // The newest record cannot be the first one, nor the oldest one the second.
      const choices = side === 'first' ? records.slice(1) : records.slice(0, -1)
      panel.querySelector(`[data-compare-select="${side}"]`).innerHTML = choices
        .map(({ id }) => `<option value="${escapeHtml(id)}">${escapeHtml(names.get(id))}</option>`)
        .join('')
    }
  }

  function render() {
    const names = recordLabels(records)
    labels = { first: names.get(pair.first), second: names.get(pair.second) }
    comparison = compareRecords(records, pair)
    for (const { side } of FIELDS) {
      panel.querySelector(`[data-compare-select="${side}"]`).value = pair[side]
      panel.querySelector(`[data-compare-caption="${side}"]`).textContent = labels[side]
    }

    const { avatars, unmeasured } = comparison
    find('avatars').hidden = !avatars
    find('no-avatars').hidden = Boolean(avatars)
    find('shapes').textContent = avatars ? comparedAvatarsText(avatars) : ''
    find('table').innerHTML = changesTable(comparison, labels)
    const missing = unmeasured.map(({ label }) => label.toLocaleLowerCase('es'))
    find('unmeasured').textContent =
      missing.length > 0 ? `Sin medir en ninguna de las dos: ${listFormat.format(missing)}.` : ''
    viewer.refresh()
  }

  function handleChange(event) {
    const side = event.target instanceof HTMLSelectElement ? event.target.dataset.compareSelect : null
    if (!side) return
    const previous = pair
    pair = changePair(records, pair, side, event.target.value)
    render()
    const moved = FIELDS.find((field) => field.side !== side && pair[field.side] !== previous[field.side])
    find('moved').textContent = moved
      ? `${moved.label}: cambió a ${labels[moved.side]}, porque ${
          moved.side === 'first' ? 'siempre es anterior a la segunda' : 'siempre es posterior a la primera'
        }.`
      : ''
  }

  panel.addEventListener('change', handleChange)
  panel.innerHTML = messageMarkup(null, false)

  return {
    update(next, failed = false) {
      records = next ?? []
      if (records.length < 2) {
        viewer?.dispose()
        viewer = null
        pair = null
        panel.innerHTML = messageMarkup(next, failed)
        return
      }
      if (!viewer) {
        panel.innerHTML = comparisonMarkup()
        viewer = mountAvatarViewer(find('avatars'), getScene)
      }
      const stillThere = (id) => records.some((record) => record.id === id)
      if (!pair || !stillThere(pair.first) || !stillThere(pair.second)) pair = initialPair(records)
      fillSelects()
      render()
    },
    dispose() {
      panel.removeEventListener('change', handleChange)
      viewer?.dispose()
      viewer = null
    },
  }
}
