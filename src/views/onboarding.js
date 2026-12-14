import { icon } from '../components/icons.js'
import { isOnboardingCompleted } from '../services/preferences.js'
import { escapeHtml } from '../utils/html.js'
import { publicUrl } from '../utils/url.js'

/** Ordered onboarding steps shown during the first-launch flow. */
export const ONBOARDING_STEPS = [
  {
    icon: 'body',
    tone: 'primary',
    title: 'Conoce tu cuerpo',
    text: 'Registra tu peso, tu estatura y tus circunferencias en un solo lugar, con indicaciones para medirte.',
  },
  {
    icon: 'ar',
    tone: 'ar',
    title: 'Visualiza tu evolución',
    text: 'Observa tus medidas en un modelo 3D y, si tu dispositivo lo permite, en realidad aumentada.',
  },
  {
    icon: 'progress',
    tone: 'primary',
    title: 'Avanza a tu ritmo',
    text: 'Consulta tu historial cuando quieras, sin metas impuestas ni juicios sobre tu cuerpo.',
  },
]

/**
 * Builds a fullscreen view for a single onboarding step (0-based index).
 * @param {number} index
 * @returns {{ title: string, layout: 'fullscreen', render(container: HTMLElement): void }}
 */
export function createOnboardingStep(index) {
  const step = ONBOARDING_STEPS[index]
  const stepNumber = index + 1
  const totalSteps = ONBOARDING_STEPS.length
  const isLast = index === totalSteps - 1

  return {
    title: step.title,
    layout: 'fullscreen',
    render(container) {
      // Evaluated at render time so re-watching onboarding from Profile returns to Home.
      const exitPath = isOnboardingCompleted() ? '/inicio' : '/entrada'
      const nextHref = isLast ? `#${exitPath}` : `#/onboarding/${stepNumber + 1}`
      const nextLabel = isLast ? 'Empezar' : 'Siguiente'
      const illustrationClass =
        step.tone === 'ar'
          ? 'onboarding__illustration onboarding__illustration--ar'
          : 'onboarding__illustration'

      container.innerHTML = `
        <div class="onboarding">
          <div class="onboarding__top">
            <img class="onboarding__brand" src="${escapeHtml(publicUrl('brand/metamorphar-horizontal.svg'))}" alt="MetamorphAR" width="930" height="208" />
            ${isLast ? '' : `<a class="button button--text onboarding__skip" href="#${exitPath}">Omitir</a>`}
          </div>

          <section class="onboarding__body">
            <div class="${illustrationClass}" aria-hidden="true">
              ${icon(step.icon, 96)}
            </div>
            <h1 class="onboarding__title">${escapeHtml(step.title)}</h1>
            <p class="onboarding__text">${escapeHtml(step.text)}</p>
          </section>

          <div class="onboarding__footer">
            <p class="onboarding__step">Paso ${stepNumber} de ${totalSteps}</p>
            <div class="onboarding__dots" aria-hidden="true">
              ${ONBOARDING_STEPS.map(
                (_, dotIndex) =>
                  `<span class="onboarding__dot${dotIndex === index ? ' onboarding__dot--current' : ''}"></span>`,
              ).join('')}
            </div>
            <a class="button button--primary button--block" href="${nextHref}">${escapeHtml(nextLabel)}</a>
          </div>
        </div>
      `
    },
  }
}
