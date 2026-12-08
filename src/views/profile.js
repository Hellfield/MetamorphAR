import { pageHeader } from '../components/pageHeader.js'
import { emptyState } from '../components/emptyState.js'
import { clearPreferences } from '../services/preferences.js'

export default {
  title: 'Perfil',
  render(container) {
    container.innerHTML = `
      ${pageHeader({ title: 'Perfil', subtitle: 'Tus datos, preferencias y privacidad.' })}

      <section class="card" aria-labelledby="device-data-title">
        <div class="card__header">
          <h2 id="device-data-title" class="card__title">Bienvenida y datos de este dispositivo</h2>
          <p class="card__text">Este dispositivo solo guarda que ya viste la bienvenida. No se guardan medidas ni datos personales.</p>
        </div>
        <div class="button-row">
          <a class="button button--secondary" href="#/onboarding/1">Ver la bienvenida de nuevo</a>
          <button class="button button--secondary" type="button" data-clear-preferences>Borrar datos de este dispositivo</button>
        </div>
      </section>

      ${emptyState({
        badge: 'En desarrollo',
        iconName: 'profile',
        title: 'Configuración aún no disponible',
        text: 'La edición del perfil, las unidades, la privacidad y el borrado de medidas se implementarán en próximas versiones.',
      })}
    `

    const clearButton = container.querySelector('[data-clear-preferences]')

    function handleClear() {
      const confirmed = window.confirm(
        '¿Borrar los datos de este dispositivo? Volverás a ver la bienvenida.',
      )
      if (!confirmed) return
      clearPreferences()
      window.location.hash = '#/onboarding/1'
    }

    clearButton?.addEventListener('click', handleClear)

    return () => {
      clearButton?.removeEventListener('click', handleClear)
    }
  },
}
