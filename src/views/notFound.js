import { pageHeader } from '../components/pageHeader.js'
import { emptyState } from '../components/emptyState.js'

export default {
  title: 'Página no encontrada',
  render(container) {
    container.innerHTML = `
      ${pageHeader({ title: 'Página no encontrada' })}
      ${emptyState({
        iconName: 'compass',
        title: 'Esta dirección no existe',
        text: 'Es posible que el enlace esté mal escrito o que la sección aún no exista.',
        action: '<a class="button button--primary" href="#/inicio">Ir a Inicio</a>',
      })}
    `
  },
}
