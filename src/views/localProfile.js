import { pageHeader } from '../components/pageHeader.js'
import { notice } from '../components/notice.js'
import { formField, setFieldError } from '../components/formField.js'
import { setOnboardingCompleted } from '../services/preferences.js'

const MAX_ALIAS_LENGTH = 40

/**
 * Validates the local profile alias without storing it.
 * @param {string} rawValue
 * @returns {string | null} Spanish error message, or null when valid
 */
function validateAlias(rawValue) {
  const alias = rawValue.trim()
  if (!alias) return 'Escribe un nombre o alias.'
  if (alias.length > MAX_ALIAS_LENGTH) return 'Usa 40 caracteres como máximo.'
  return null
}

export default {
  title: 'Perfil local',
  layout: 'fullscreen',
  render(container) {
    container.innerHTML = `
      <div class="local-profile">
        <div class="local-profile__top">
          <a class="button button--text local-profile__back" href="#/entrada">
            <span aria-hidden="true">←</span>
            <span>Atrás</span>
          </a>
        </div>

        ${pageHeader({
          title: 'Tu perfil local',
          subtitle: 'Elige cómo quieres que te llame la app.',
        })}

        ${notice({
          tone: 'warning',
          title: 'Prototipo',
          text: 'Tu perfil todavía no se guarda: al continuar, la app no recordará estos datos. Podrás registrar tus medidas desde Inicio.',
        })}

        <form class="card stack" novalidate data-local-profile-form>
          ${formField({
            id: 'alias',
            label: 'Nombre o alias',
            hint: 'Solo se usa para saludarte. Puede ser un apodo.',
            required: true,
            autocomplete: 'nickname',
          })}
          <button class="button button--primary button--block" type="submit">Continuar</button>
        </form>
      </div>
    `

    const form = container.querySelector('[data-local-profile-form]')
    const field = form?.querySelector('.field')
    const input = form?.querySelector('#alias')

    function handleSubmit(event) {
      event.preventDefault()
      const error = validateAlias(input?.value ?? '')
      if (error) {
        setFieldError(field, error)
        input?.focus()
        return
      }
      // Alias is intentionally not stored in this prototype.
      setFieldError(field, null)
      setOnboardingCompleted(true)
      window.location.hash = '#/inicio'
    }

    function handleInput() {
      if (!field?.classList.contains('field--error')) return
      if (!validateAlias(input?.value ?? '')) {
        setFieldError(field, null)
      }
    }

    form?.addEventListener('submit', handleSubmit)
    input?.addEventListener('input', handleInput)

    return () => {
      form?.removeEventListener('submit', handleSubmit)
      input?.removeEventListener('input', handleInput)
    }
  },
}
