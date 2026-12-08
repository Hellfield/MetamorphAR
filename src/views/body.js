import { pageHeader } from '../components/pageHeader.js'
import { emptyState } from '../components/emptyState.js'

export default {
  title: 'Mi cuerpo',
  render(container) {
    container.innerHTML = `
      ${pageHeader({ title: 'Mi cuerpo', subtitle: 'Tu representación en 3D y realidad aumentada.' })}
      ${emptyState({
        badge: 'En desarrollo',
        iconName: 'body',
        title: 'Visor 3D aún no disponible',
        text: 'El modelo 3D y la realidad aumentada todavía no están implementados. Aquí podrás rotar, acercar y revisar tu representación cuando estén listos.',
      })}
    `
  },
}
