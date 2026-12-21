import { pageHeader } from '../components/pageHeader.js'
import { tabs, initTabs } from '../components/tabs.js'
import { emptyState } from '../components/emptyState.js'
import { notice } from '../components/notice.js'

/**
 * Workouts view ("Entrenamiento") with Explore, My routines and History tabs.
 * No exercise catalog exists yet (import is planned for v0.7.0), so search,
 * routines and session history show explicit pending/empty states without
 * synthetic exercises, counts, routines or sessions.
 */
export default {
  title: 'Entrenamiento',
  render(container) {
    const explorePanel = `
      <div class="stack">
        <div class="field">
          <label class="field__label" for="exercise-search">Buscar ejercicios</label>
          <input
            class="field__input"
            id="exercise-search"
            type="search"
            disabled
            aria-describedby="exercise-search-reason"
            placeholder="Nombre del ejercicio"
          >
        </div>
        <p id="exercise-search-reason" class="card__text">La búsqueda y los filtros estarán disponibles cuando se importe el catálogo.</p>
        ${emptyState({
          badge: 'En desarrollo',
          iconName: 'workouts',
          title: 'Catálogo de ejercicios en preparación',
          text: 'Incluirá ejercicios con instrucciones en español y filtros por grupo muscular y equipo. Las imágenes y animaciones solo se mostrarán si se obtiene la licencia correspondiente.',
        })}
        ${notice({
          tone: 'info',
          text: 'El entrenamiento es un complemento: no es necesario para registrar tus medidas ni para ver tu progreso.',
        })}
      </div>
    `

    const routinesPanel = `
      <div class="stack">
        ${emptyState({
          iconName: 'workouts',
          title: 'Todavía no tienes rutinas',
          text: 'Podrás crear rutinas con series, repeticiones y descansos definidos por ti.',
          action:
            '<button class="button button--secondary" type="button" disabled aria-describedby="routine-reason">Crear rutina</button><p id="routine-reason" class="empty-state__text">La creación de rutinas llegará en una próxima versión.</p>',
        })}
      </div>
    `

    const historyPanel = emptyState({
      iconName: 'progress',
      title: 'Sin sesiones registradas',
      text: 'Cuando puedas registrar entrenamientos, aquí verás tus sesiones ordenadas por fecha.',
    })

    container.innerHTML = `
      ${pageHeader({ title: 'Entrenamiento', subtitle: 'Ejercicios, rutinas e historial de sesiones.', tape: true })}

      ${tabs({
        id: 'workouts-view',
        label: 'Secciones de entrenamiento',
        selected: 'explorar',
        items: [
          { id: 'explorar', label: 'Explorar', panel: explorePanel },
          { id: 'rutinas', label: 'Mis rutinas', panel: routinesPanel },
          { id: 'historial', label: 'Historial', panel: historyPanel },
        ],
      })}
    `

    const cleanupTabs = initTabs(container)
    return cleanupTabs
  },
}
