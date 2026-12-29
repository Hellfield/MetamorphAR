import { pageHeader } from '../components/pageHeader.js'
import { shortcutCard } from '../components/cards.js'
import { avatarPreviewStage, avatarStage } from '../components/avatarStage.js'
import { loadSummary } from '../components/measurementSummary.js'
import { latestValues, listRecords, withoutDates } from '../services/measurementRecords.js'
import { getAvatarPortrait } from '../state/avatarPortrait.js'
import { isWebGLAvailable } from '../utils/webgl.js'

/*
 * Home: central hub (guide 5.2).
 * The avatar card and the summary (latest saved value of weight, waist and hip)
 * are filled from IndexedDB after the view renders.
 * The reminder card is omitted because reminders are not configurable yet.
 */
const SUMMARY_KEYS = ['weightKg', 'waistCm', 'hipCm']

/** Badge and text of the avatar card in each state. */
const AVATAR_STATES = {
  base: {
    badge: 'Modelo base genérico',
    text: 'Este es el modelo base, igual para todas las personas. Registra tus medidas y el avatar se ajustará a ellas.',
  },
  drawing: {
    badge: 'Representación aproximada',
    text: 'Preparando tu avatar con tus medidas más recientes…',
  },
  fitted: {
    badge: 'Representación aproximada',
    text: 'Tu avatar con tus medidas más recientes. Gíralo y acércalo en Mi cuerpo.',
  },
  failed: {
    badge: 'Modelo base genérico',
    text: 'No se pudo dibujar tu avatar en este dispositivo. La imagen es el modelo base; tus medidas siguen guardadas.',
  },
}

// The waist ring draws itself in only on the first visit of a session:
// Home is seen often, so later visits show it already in place.
let ringShown = false

/**
 * Fills the avatar card: a portrait of the person's avatar when there are
 * measurements, the generic base model otherwise. Three.js and the model are
 * downloaded only in the first case.
 *
 * @param {HTMLElement} card
 * @returns {() => void} stops a late result from writing into another view
 */
function showAvatar(card) {
  const preview = card.querySelector('[data-avatar-preview]')
  const badge = card.querySelector('[data-avatar-badge]')
  const text = card.querySelector('[data-avatar-text]')
  let cancelled = false

  function show(state, portrait) {
    badge.textContent = AVATAR_STATES[state].badge
    text.textContent = AVATAR_STATES[state].text
    if (state === 'drawing') {
      preview.innerHTML = avatarStage({ size: 'compact' })
      return
    }
    preview.innerHTML = avatarPreviewStage({ animate: !ringShown, portrait })
    ringShown = true
  }

  async function load() {
    let measurements = null
    try {
      const records = await listRecords()
      if (records.length > 0) measurements = withoutDates(latestValues(records))
    } catch (error) {
      console.error('Could not read the measurements of the avatar:', error) // the summary tells the person
    }
    if (cancelled) return
    if (!measurements) {
      show('base')
      return
    }
    if (!isWebGLAvailable()) {
      show('failed')
      return
    }

    show('drawing')
    try {
      const portrait = await getAvatarPortrait(measurements)
      if (!cancelled) show('fitted', portrait)
    } catch (error) {
      console.error('Could not draw the avatar:', error)
      if (!cancelled) show('failed')
    }
  }

  load()
  return () => {
    cancelled = true
  }
}

export default {
  title: 'Inicio',
  render(container) {
    container.innerHTML = `
      ${pageHeader({ title: 'Hola', subtitle: 'Visualiza tu cambio, entiende tu evolución.', cover: true })}

      <section class="card avatar-card" aria-labelledby="avatar-title" data-avatar-card>
        <div class="avatar-card__preview" data-avatar-preview>
          <div class="stage stage--compact stage--model" aria-hidden="true"></div>
        </div>
        <div class="avatar-card__body">
          <span class="badge badge--ar" data-avatar-badge>Avatar 3D</span>
          <h2 id="avatar-title" class="card__title">Tu avatar 3D</h2>
          <p class="card__text" data-avatar-text>Consultando tus registros…</p>
          <a class="button button--secondary" href="#/mi-cuerpo">Ver en 3D</a>
        </div>
      </section>

      <section class="card" aria-labelledby="summary-title">
        <div class="card__header">
          <h2 id="summary-title" class="card__title">Tus medidas</h2>
          <p class="card__meta" data-summary-meta>Consultando tus registros…</p>
        </div>
        <div data-summary-stats></div>
      </section>

      <section aria-labelledby="shortcuts-title">
        <h2 id="shortcuts-title" class="section-title">Accesos rápidos</h2>
        <div class="shortcut-grid">
          ${shortcutCard({ href: '#/medidas', iconName: 'plus', title: 'Registrar medidas', text: 'Anota tus medidas de hoy', tone: 'primary' })}
          ${shortcutCard({ href: '#/mi-cuerpo/ra', iconName: 'ar', title: 'Ver en RA', text: 'Tu modelo en tu espacio', tone: 'ar' })}
          ${shortcutCard({ href: '#/progreso', iconName: 'progress', title: 'Progreso', text: 'Historial y gráficas' })}
          ${shortcutCard({ href: '#/entrenamiento', iconName: 'workouts', title: 'Entrenamiento', text: 'Ejercicios y rutinas' })}
        </div>
      </section>
    `

    const cancelAvatar = showAvatar(container.querySelector('[data-avatar-card]'))
    const cancelSummary = loadSummary(
      container.querySelector('[data-summary-meta]'),
      container.querySelector('[data-summary-stats]'),
      SUMMARY_KEYS,
    )

    return () => {
      cancelAvatar()
      cancelSummary()
    }
  },
}
