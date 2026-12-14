// Entry point: loads styles, builds the app shell and starts the router.

// Self-hosted fonts (SIL OFL 1.1) — loaded locally so they work offline and
// without requests to third-party font services.
import '@fontsource-variable/manrope'
import '@fontsource-variable/inter'

import './styles/variables.css'
import './styles/global.css'
import './styles/components.css'
import './styles/responsive.css'

import { createRouter } from './router.js'
import { createNavbar } from './components/navbar.js'
import { isOnboardingCompleted } from './services/preferences.js'

import { ONBOARDING_STEPS, createOnboardingStep } from './views/onboarding.js'
import entry from './views/entry.js'
import localProfile from './views/localProfile.js'
import home from './views/home.js'
import body, { bodyAr } from './views/body.js'
import progress from './views/progress.js'
import workouts from './views/workouts.js'
import profile from './views/profile.js'
import measurements, { initialMeasurements, editMeasurements } from './views/measurements.js'
import measurementsReview, { initialReview } from './views/measurementsReview.js'
import notFound from './views/notFound.js'

const app = document.querySelector('#app')

app.innerHTML = `
  <a class="skip-link" href="#main" data-skip-link>Saltar al contenido</a>
  <main id="main" class="app-main"></main>
  <nav class="navbar" aria-label="Principal"></nav>
`

// The skip link must not change the hash (that would trigger the router),
// so it moves focus to <main> manually.
const main = app.querySelector('#main')
app.querySelector('[data-skip-link]').addEventListener('click', (event) => {
  event.preventDefault()
  main.setAttribute('tabindex', '-1')
  main.focus()
})

const navbar = createNavbar(app.querySelector('.navbar'))

const onboardingRoutes = Object.fromEntries(
  ONBOARDING_STEPS.map((_, index) => [`/onboarding/${index + 1}`, createOnboardingStep(index)]),
)

// Routes accessible before onboarding is completed.
const FIRST_LAUNCH_ROUTES = new Set([
  ...Object.keys(onboardingRoutes),
  '/entrada',
  '/perfil-local',
  '/perfil-local/medidas',
  '/perfil-local/revisar',
])

const routes = {
  ...onboardingRoutes,
  '/entrada': entry,
  '/perfil-local': localProfile,
  '/perfil-local/medidas': initialMeasurements,
  '/perfil-local/revisar': initialReview,
  '/inicio': home,
  '/mi-cuerpo': body,
  '/mi-cuerpo/ra': bodyAr,
  '/progreso': progress,
  '/entrenamiento': workouts,
  '/perfil': profile,
  '/medidas': measurements, // action, not a tab: no nav item is marked active
  '/medidas/revisar': measurementsReview,
  '/medidas/editar': editMeasurements, // reached from Progreso › Historial
}

async function startApp() {
  if (import.meta.env.DEV) {
    // A failure loading this dev-only tool must never stop the app from starting.
    try {
      const { default: devComponents } = await import('./views/devComponents.js')
      routes['/dev/componentes'] = devComponents
    } catch (error) {
      console.warn('Dev component gallery could not be loaded:', error)
    }
  }

  const router = createRouter({
    routes,
    defaultPath: '/inicio',
    notFound,
    outlet: main,
    appName: 'MetamorphAR',
    guard: (path) => {
      if (!isOnboardingCompleted() && !FIRST_LAUNCH_ROUTES.has(path) && !path.startsWith('/dev/')) {
        return '/onboarding/1'
      }
      return null
    },
    // No section is marked active on the not-found view.
    onChange: (path, matched, view) => {
      const fullscreen = matched && view?.layout === 'fullscreen'
      navbar.setHidden(fullscreen)
      app.classList.toggle('app--fullscreen', fullscreen)
      navbar.setActive(matched ? path : '')
    },
  })

  router.start()
}

startApp()
