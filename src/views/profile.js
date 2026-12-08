import { pageHeader } from '../components/pageHeader.js'
import { emptyState } from '../components/emptyState.js'

export default {
  title: 'Perfil',
  render(container) {
    container.innerHTML = `
      ${pageHeader({ title: 'Perfil', subtitle: 'Tus datos, preferencias y privacidad.' })}
      ${emptyState({
        badge: 'En desarrollo',
        iconName: 'profile',
        title: 'Configuración aún no disponible',
        text: 'Los datos de perfil, unidades, privacidad y borrado de datos se implementarán en próximas versiones.',
      })}
    `
  },
}
