import { pageHeader } from '../components/pageHeader.js'
import { emptyState } from '../components/emptyState.js'

// Step 5 placeholder. The Home dashboard (cards and shortcuts) is built in step 6.
export default {
  title: 'Inicio',
  render(container) {
    container.innerHTML = `
      ${pageHeader({ title: 'Inicio', subtitle: 'Visualiza tu cambio, entiende tu evolución.' })}
      ${emptyState({
        badge: 'En desarrollo',
        iconName: 'home',
        title: 'Panel de inicio en construcción',
        text: 'Aquí verás tu resumen de medidas y accesos rápidos. Esta pantalla aún no está implementada.',
      })}
    `
  },
}
