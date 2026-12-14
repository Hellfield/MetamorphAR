import { pageHeader } from '../components/pageHeader.js'
import { statList, shortcutCard } from '../components/cards.js'
import { avatarStage } from '../components/avatarStage.js'

/*
 * Home: central hub (guide 5.2).
 * v0.1.0 has no persistence, so there are no records: every value is shown
 * as "Sin registro". When storage exists (v0.3.0), pass the latest record here.
 * The reminder card is omitted because reminders are not configurable yet.
 */
export default {
  title: 'Inicio',
  render(container) {
    const latestRecord = null // no measurement storage in v0.1.0

    container.innerHTML = `
      ${pageHeader({ title: 'Hola', subtitle: 'Visualiza tu cambio, entiende tu evolución.' })}

      <section class="card avatar-card" aria-labelledby="avatar-title">
        <div class="avatar-card__preview">
          ${avatarStage({ size: 'compact' })}
        </div>
        <div class="avatar-card__body">
          <span class="badge badge--ar">Vista previa no disponible</span>
          <h2 id="avatar-title" class="card__title">Tu avatar 3D</h2>
          <p class="card__text">El modelo 3D aún no está implementado. Cuando lo esté, aquí verás tu representación más reciente.</p>
          <a class="button button--secondary" href="#/mi-cuerpo">Ir a Mi cuerpo</a>
        </div>
      </section>

      <section class="card" aria-labelledby="summary-title">
        <div class="card__header">
          <h2 id="summary-title" class="card__title">Tus medidas</h2>
          <p class="card__meta">Último registro: ${latestRecord ? latestRecord.date : 'ninguno todavía'}</p>
        </div>
        ${statList([
          { label: 'Peso', value: latestRecord?.weightKg, unit: 'kg' },
          { label: 'Cintura', value: latestRecord?.waistCm, unit: 'cm' },
          { label: 'Cadera', value: latestRecord?.hipCm, unit: 'cm' },
        ])}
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
  },
}
