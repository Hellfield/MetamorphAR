import { avatarModel, avatarVisor } from '../components/avatarStage.js'
import { isOnboardingCompleted } from '../services/preferences.js'
import { escapeHtml } from '../utils/html.js'
import { publicUrl } from '../utils/url.js'

/** Ordered onboarding steps shown during the first-launch flow. */
export const ONBOARDING_STEPS = [
  {
    art: 'model',
    tone: 'primary',
    title: 'Conoce tu cuerpo',
    text: 'Registra tu peso, tu estatura y tus circunferencias en un solo lugar, con indicaciones para medirte.',
  },
  {
    art: 'visor',
    tone: 'ar',
    title: 'Visualiza tu evolución',
    text: 'Observa tus medidas en un modelo 3D y, si tu dispositivo lo permite, en realidad aumentada.',
  },
  {
    art: 'records',
    tone: 'primary',
    title: 'Avanza a tu ritmo',
    text: 'Consulta tu historial cuando quieras, sin metas impuestas ni juicios sobre tu cuerpo.',
  },
]

/**
 * Records at your own pace: pins of the same height, irregularly spaced along a
 * measuring tape (minor tick every 4 units, a major one every 5). Equal heights
 * on purpose: the step promises no goals and no judgements.
 * @returns {string} SVG
 */
function recordsArt() {
  const baseline = 84
  let minor = ''
  let major = ''
  for (let index = 0; index < 34; index++) {
    const x = 10 + index * 6
    if (index % 5 === 0) major += `M${x} ${baseline}V${baseline - 14}`
    else minor += `M${x} ${baseline}V${baseline - 8}`
  }
  const pins = [46, 100, 178]
    .map((x) => `<path class="onboarding__pin-stem" d="M${x} ${baseline}V49" /><circle class="onboarding__pin" cx="${x}" cy="40" r="9" />`)
    .join('')
  return `
    <svg class="onboarding__records" viewBox="0 0 220 120" focusable="false">
      <path class="onboarding__tape" d="M10 ${baseline}H210" />
      <path class="onboarding__ticks" d="${minor}" />
      <path class="onboarding__ticks onboarding__ticks--major" d="${major}" />
      ${pins}
    </svg>
  `
}

/** Decorative illustration of a step (brand graphic elements, one per step). */
function stepArt(art) {
  if (art === 'model') return avatarModel({ animate: true })
  if (art === 'visor') return avatarVisor()
  return recordsArt()
}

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

      container.innerHTML = `
        <div class="onboarding">
          <div class="onboarding__top">
            <img class="onboarding__brand" src="${escapeHtml(publicUrl('brand/metamorphar-horizontal.svg'))}" alt="MetamorphAR" width="930" height="208" />
            ${isLast ? '' : `<a class="button button--text onboarding__skip" href="#${exitPath}">Omitir</a>`}
          </div>

          <section class="onboarding__body">
            <div class="onboarding__art onboarding__art--${step.tone}" aria-hidden="true">
              ${stepArt(step.art)}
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
