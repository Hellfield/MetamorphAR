// Entry point.
// Self-hosted fonts (SIL OFL 1.1) — loaded locally so they work offline and
// without requests to third-party font services.
import '@fontsource-variable/manrope'
import '@fontsource-variable/inter'

import './styles/variables.css'
import './styles/global.css'

// TEMPORARY (v0.1.0, step 4): design-token preview to review colors and type.
// It will be replaced by the app shell and router in step 5.
const swatches = [
  ['--color-primary', 'Turquesa de marca (solo texto grande, iconos y bordes)'],
  ['--color-primary-strong', 'Turquesa fuerte (texto, botones y estados activos)'],
  ['--color-secondary', 'Verde menta (decoración y gráficas)'],
  ['--color-ar', 'Azul tecnológico (solo texto grande e iconos)'],
  ['--color-ar-strong', 'Azul fuerte (texto y botones de 3D/RA)'],
  ['--color-background', 'Fondo general'],
  ['--color-surface', 'Tarjetas y contenedores'],
  ['--color-text', 'Texto principal'],
  ['--color-text-muted', 'Texto de apoyo'],
  ['--color-border', 'Bordes de campos y controles'],
  ['--color-error', 'Errores de formulario o del sistema'],
]

document.querySelector('#app').innerHTML = `
  <main style="max-width: var(--content-max-width); margin: 0 auto; padding: var(--space-6) var(--page-gutter); display: grid; gap: var(--space-6);">
    <header>
      <small>Vista temporal de verificación · paso 4</small>
      <h1>MetamorphAR</h1>
      <p class="text-muted">Visualiza tu cambio, entiende tu evolución.</p>
    </header>

    <section aria-labelledby="type-title" style="background: var(--color-surface); border-radius: var(--radius-card); box-shadow: var(--shadow-sm); padding: var(--space-5); display: grid; gap: var(--space-3);">
      <h2 id="type-title">Tipografía</h2>
      <h3>Subtítulo · Manrope</h3>
      <p>Texto de interfaz en Inter, 16&nbsp;px. Los formularios y valores numéricos usan esta fuente.</p>
      <small>Texto de apoyo, 14&nbsp;px.</small>
      <p class="numeric" style="font-size: var(--text-num); font-weight: var(--weight-semibold);">— <span style="font-size: var(--text-md); font-weight: var(--weight-regular);" class="text-muted">Sin registro</span></p>
      <p><a href="#type-title">Enlace de ejemplo</a></p>
    </section>

    <section aria-labelledby="color-title" style="background: var(--color-surface); border-radius: var(--radius-card); box-shadow: var(--shadow-sm); padding: var(--space-5);">
      <h2 id="color-title" style="margin-bottom: var(--space-4);">Colores</h2>
      <ul style="list-style: none; padding: 0; display: grid; gap: var(--space-3);">
        ${swatches
          .map(
            ([token, label]) => `
          <li style="display: flex; align-items: center; gap: var(--space-3);">
            <span aria-hidden="true" style="flex: none; width: var(--touch-target); height: var(--touch-target); border-radius: var(--radius-button); background: var(${token}); border: 1px solid var(--color-border-subtle);"></span>
            <span><code>${token}</code><br><small>${label}</small></span>
          </li>`,
          )
          .join('')}
      </ul>
    </section>
  </main>
`
