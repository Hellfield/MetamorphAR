import { pageHeader } from '../components/pageHeader.js'
import { emptyState } from '../components/emptyState.js'

// Measurement entry is an action reached from Home and My Body, not a tab.
// The form UI is pending; nothing is collected or saved in this version.
export default {
  title: 'Registrar medidas',
  render(container) {
    container.innerHTML = `
      ${pageHeader({ title: 'Registrar medidas', subtitle: 'Peso, altura y perímetros corporales.' })}
      ${emptyState({
        badge: 'En desarrollo',
        iconName: 'plus',
        title: 'Formulario aún no disponible',
        text: 'El registro de medidas todavía no está implementado. No se solicita ni se guarda ningún dato en esta versión.',
        action: '<a class="button button--secondary" href="#/inicio">Volver a Inicio</a>',
      })}
    `
  },
}
