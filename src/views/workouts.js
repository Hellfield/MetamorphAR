import { pageHeader } from '../components/pageHeader.js'
import { emptyState } from '../components/emptyState.js'

export default {
  title: 'Entrenamiento',
  render(container) {
    container.innerHTML = `
      ${pageHeader({ title: 'Entrenamiento', subtitle: 'Ejercicios, rutinas e historial de sesiones.' })}
      ${emptyState({
        badge: 'En desarrollo',
        iconName: 'workouts',
        title: 'Catálogo de ejercicios en preparación',
        text: 'Las secciones Explorar, Mis rutinas e Historial todavía no están implementadas.',
      })}
    `
  },
}
