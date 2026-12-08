import { pageHeader } from '../components/pageHeader.js'
import { emptyState } from '../components/emptyState.js'

export default {
  title: 'Progreso',
  render(container) {
    container.innerHTML = `
      ${pageHeader({ title: 'Progreso', subtitle: 'Historial, gráficas y comparación de tus registros.' })}
      ${emptyState({
        badge: 'En desarrollo',
        iconName: 'progress',
        title: 'Sin registros todavía',
        text: 'El registro de medidas aún no está implementado, así que no hay historial que mostrar.',
      })}
    `
  },
}
