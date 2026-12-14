import { pageHeader } from '../components/pageHeader.js'
import { shortcutCard } from '../components/cards.js'
import { avatarStage } from '../components/avatarStage.js'
import { loadSummary } from '../components/measurementSummary.js'

/*
 * Home: central hub (guide 5.2).
 * The summary shows the latest saved value of weight, waist and hip, read
 * from IndexedDB after the view renders.
 * The reminder card is omitted because reminders are not configurable yet.
 */
const SUMMARY_KEYS = ['weightKg', 'waistCm', 'hipCm']

export default {
  title: 'Inicio',
  render(container) {
    container.innerHTML = `
      ${pageHeader({ title: 'Hola', subtitle: 'Visualiza tu cambio, entiende tu evolución.' })}

      <section class="card avatar-card" aria-labelledby="avatar-title">
        <div class="avatar-card__preview">
          ${avatarStage({ size: 'compact' })}
        </div>
        <div class="avatar-card__body">
          <span class="badge badge--ar">Modelo base genérico</span>
          <h2 id="avatar-title" class="card__title">Tu avatar 3D</h2>
          <p class="card__text">Ya puedes ver y girar el modelo 3D base en Mi cuerpo. Todavía no refleja tus medidas; cuando lo haga, aquí verás tu representación más reciente.</p>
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

    return loadSummary(
      container.querySelector('[data-summary-meta]'),
      container.querySelector('[data-summary-stats]'),
      SUMMARY_KEYS,
    )
  },
}
