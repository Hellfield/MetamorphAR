import { notice } from '../components/notice.js'
import { setOnboardingCompleted } from '../services/preferences.js'

const ACCOUNT_NOTICE_ID = 'entry-account-notice'

export default {
  title: 'Bienvenida',
  layout: 'fullscreen',
  render(container) {
    container.innerHTML = `
      <div class="entry">
        <header class="entry__brand">
          <svg class="entry__logo" xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
            <rect class="entry__logo-bg" width="32" height="32" rx="8" />
            <path class="entry__logo-mark" d="M8 23V9h2.6l5.4 8 5.4-8H24v14h-2.8v-9.3L16 21.2l-5.2-7.5V23z" />
          </svg>
          <p class="entry__wordmark">MetamorphAR</p>
          <p class="entry__tagline">Visualiza tu cambio, entiende tu evolución.</p>
        </header>

        <section class="entry__actions" aria-labelledby="entry-title">
          <h1 id="entry-title" class="entry__title">¿Cómo quieres empezar?</h1>

          <div class="entry__option">
            <a class="button button--primary button--block" href="#/perfil-local">Crear perfil local</a>
            <p class="entry__option-desc">Configura un perfil en este dispositivo.</p>
          </div>

          <div class="entry__option">
            <button class="button button--secondary button--block" type="button" data-explore>Explorar sin cuenta</button>
            <p class="entry__option-desc">Recorre la app sin introducir datos.</p>
          </div>
        </section>

        <section class="card entry__account" aria-labelledby="entry-account-title">
          <h2 id="entry-account-title" class="card__title">Cuenta</h2>
          <div class="stack">
            <button
              class="button button--secondary button--block"
              type="button"
              disabled
              aria-describedby="${ACCOUNT_NOTICE_ID}"
            >
              Iniciar sesión
            </button>
            <button
              class="button button--secondary button--block"
              type="button"
              disabled
              aria-describedby="${ACCOUNT_NOTICE_ID}"
            >
              Crear cuenta
            </button>
          </div>
          <div id="${ACCOUNT_NOTICE_ID}">
            ${notice({
              tone: 'info',
              text: 'Las cuentas todavía no están disponibles. En esta versión no hay inicio de sesión y la app no envía datos a ningún servidor.',
            })}
          </div>
        </section>

        <footer class="entry__footer">
          <p><small>MetamorphAR no es una herramienta médica ni de diagnóstico.</small></p>
        </footer>
      </div>
    `

    const exploreButton = container.querySelector('[data-explore]')

    function handleExplore() {
      setOnboardingCompleted(true)
      window.location.hash = '#/inicio'
    }

    exploreButton?.addEventListener('click', handleExplore)

    return () => {
      exploreButton?.removeEventListener('click', handleExplore)
    }
  },
}
