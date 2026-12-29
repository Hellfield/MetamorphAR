import { avatarModel } from '../components/avatarStage.js'
import { isOnboardingCompleted } from '../services/preferences.js'
import { escapeHtml } from '../utils/html.js'
import { publicUrl } from '../utils/url.js'

/** Ordered onboarding steps shown during the first-launch flow. */
export const ONBOARDING_STEPS = [
  {
    art: 'model',
    title: 'Conoce tu cuerpo',
    text: 'Registra tu peso, tu estatura y tus circunferencias en un solo lugar, con indicaciones para medirte.',
  },
  {
    art: 'circle',
    title: 'Visualiza tu evolución',
    text: 'Observa tus medidas en un modelo 3D y, si tu dispositivo lo permite, en realidad aumentada.',
  },
  {
    art: 'records',
    title: 'Avanza a tu ritmo',
    text: 'Consulta tu historial cuando quieras, sin metas impuestas ni juicios sobre tu cuerpo.',
  },
]

/**
 * Records at your own pace: pins of the same height, irregularly spaced along
 * the measuring tape (a mark every 9 units, long and short in turn). Equal
 * heights on purpose: the step promises no goals and no judgements.
 * @returns {string} SVG
 */
function recordsArt() {
  const tapeTop = 72
  let marks = ''
  for (let index = 0; index < 22; index++) {
    marks += `M${15.5 + index * 9} ${tapeTop + 2.8}v${index % 2 ? 4.8 : 9.6}`
  }
  const pins = [51.5, 105.5, 177.5]
    .map((x) => `<path class="onboarding__pin-stem" d="M${x} ${tapeTop}V41" /><circle class="onboarding__pin" cx="${x}" cy="32" r="9" />`)
    .join('')
  return `
    <svg class="onboarding__records" viewBox="0 0 220 120" focusable="false">
      <rect class="onboarding__tape" x="11" y="${tapeTop}" width="198" height="21" />
      <path class="onboarding__marks" d="${marks}" />
      ${pins}
    </svg>
  `
}

/** Decorative illustration of a step (brand graphic elements, one per step). */
function stepArt(art) {
  if (art === 'model') return avatarModel({ animate: true })
  if (art === 'circle') return avatarModel({ tape: false }) // the tape is the circle around it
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
            <img class="onboarding__brand" src="${escapeHtml(publicUrl('brand/silhouette-horizontal.svg'))}" alt="Silhouette" width="3080" height="740" />
            ${isLast ? '' : `<a class="button button--text onboarding__skip" href="#${exitPath}">Omitir</a>`}
          </div>

          <section class="onboarding__body">
            <div class="onboarding__art onboarding__art--${step.art}" aria-hidden="true">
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
