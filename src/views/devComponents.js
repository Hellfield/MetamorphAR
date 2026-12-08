import { pageHeader } from '../components/pageHeader.js'
import { formField, parseDecimal, setFieldError } from '../components/formField.js'
import { chipGroup, segmentedControl } from '../components/choice.js'
import { tabs, initTabs } from '../components/tabs.js'
import { notice } from '../components/notice.js'
import { setButtonLoading } from '../components/button.js'

/*
 * Development-only component gallery for manual visual, keyboard and
 * screen-reader verification. Registered only when import.meta.env.DEV is true.
 * Every value here is illustrative test data, not a real body measurement.
 */
export default {
  title: 'Galería de componentes (solo desarrollo)',
  render(container) {
    container.innerHTML = `
      ${pageHeader({
        title: 'Galería de componentes (solo desarrollo)',
        subtitle:
          'Entorno de prueba con datos ilustrativos ficticios. Esta vista no se incluye en la compilación de producción.',
      })}

      <section class="card" aria-labelledby="gallery-fields-title">
        <div class="card__header">
          <h2 id="gallery-fields-title" class="card__title">Campos de formulario</h2>
          <p class="card__text">Estados normal, con ayuda, con error, obligatorio y prueba de análisis decimal.</p>
        </div>
        <div class="stack">
          ${formField({
            id: 'demo-normal',
            label: 'Campo de texto normal',
            value: 'Texto ilustrativo',
          })}

          ${formField({
            id: 'demo-hint',
            label: 'Campo con ayuda',
            hint: 'Ejemplo de texto de apoyo vinculado con aria-describedby.',
          })}

          ${formField({
            id: 'demo-error',
            label: 'Campo con error',
            value: 'Entrada de prueba',
            error: 'Revisa este valor de ejemplo antes de continuar.',
          })}

          <div class="button-row">
            <button type="button" class="button button--secondary" data-toggle-error>
              Quitar error de prueba
            </button>
          </div>

          ${formField({
            id: 'demo-required',
            label: 'Campo obligatorio',
            required: true,
            hint: 'Muestra la marca «(obligatorio)» y el atributo required.',
            autocomplete: 'off',
          })}

          ${formField({
            id: 'demo-decimal',
            label: 'Valor decimal de ejemplo',
            type: 'decimal',
            unit: 'u',
            value: '12,5',
            hint: 'Acepta coma o punto (por ejemplo: 12,5 o 12.5). Dato ilustrativo.',
          })}

          <p class="card__meta numeric" data-decimal-output aria-live="polite">
            Valor analizado: 12.5
          </p>
        </div>
      </section>

      <section class="card" aria-labelledby="gallery-choices-title">
        <div class="card__header">
          <h2 id="gallery-choices-title" class="card__title">Selectores (chips y control segmentado)</h2>
          <p class="card__text">Controles nativos de radio y casillas con estilo accesible.</p>
        </div>
        <div class="stack">
          ${chipGroup({
            name: 'demo-chip-single',
            legend: 'Selección única (chips)',
            multiple: false,
            selected: ['opcion-b'],
            options: [
              { value: 'opcion-a', label: 'Opción A' },
              { value: 'opcion-b', label: 'Opción B' },
              { value: 'opcion-c', label: 'Opción C' },
              { value: 'opcion-d', label: 'Etiqueta larga de ejemplo' },
            ],
          })}

          ${chipGroup({
            name: 'demo-chip-multi',
            legend: 'Selección múltiple (chips)',
            multiple: true,
            selected: ['etiqueta-1', 'etiqueta-3'],
            options: [
              { value: 'etiqueta-1', label: 'Etiqueta 1' },
              { value: 'etiqueta-2', label: 'Etiqueta 2' },
              { value: 'etiqueta-3', label: 'Etiqueta 3' },
              { value: 'etiqueta-4', label: 'Etiqueta 4' },
            ],
          })}

          ${segmentedControl({
            name: 'demo-segmented-mode',
            legend: 'Modo de vista (ejemplo con iconos)',
            value: '3d',
            options: [
              { value: '3d', label: '3D', iconName: 'body' },
              { value: 'ra', label: 'RA', iconName: 'ar' },
            ],
          })}

          ${segmentedControl({
            name: 'demo-segmented-range',
            legend: 'Rango temporal (con opción deshabilitada)',
            value: 'mes',
            options: [
              { value: 'semana', label: 'Semana' },
              { value: 'mes', label: 'Mes' },
              { value: 'trimestre', label: 'Trimestre' },
              { value: 'todo', label: 'Todo', disabled: true },
            ],
          })}
        </div>
      </section>

      <section class="card" aria-labelledby="gallery-tabs-title">
        <div class="card__header">
          <h2 id="gallery-tabs-title" class="card__title">Pestañas</h2>
          <p class="card__text">Patrón WAI-ARIA con flechas izquierda/derecha, Inicio y Fin.</p>
        </div>
        ${tabs({
          id: 'demo-tabs',
          label: 'Secciones de ejemplo',
          selected: 'panel-1',
          items: [
            {
              id: 'panel-1',
              label: 'Resumen',
              panel:
                '<p class="card__text">Contenido ilustrativo del primer panel. Usa las teclas de dirección para cambiar de pestaña.</p>',
            },
            {
              id: 'panel-2',
              label: 'Detalles',
              panel:
                '<p class="card__text">Contenido ilustrativo del segundo panel. Cada panel tiene tabindex="0" y aria-labelledby.</p>',
            },
            {
              id: 'panel-3',
              label: 'Historial',
              panel:
                '<p class="card__text">Contenido ilustrativo del tercer panel sin datos reales del usuario.</p>',
            },
          ],
        })}
      </section>

      <section class="card" aria-labelledby="gallery-notices-title">
        <div class="card__header">
          <h2 id="gallery-notices-title" class="card__title">Avisos</h2>
          <p class="card__text">Cuatro tonos con icono, borde lateral y contraste accesible.</p>
        </div>
        <div class="stack">
          ${notice({
            tone: 'info',
            title: 'Información',
            text: 'Mensaje informativo de ejemplo sobre una acción o estado.',
          })}
          ${notice({
            tone: 'success',
            title: 'Completado',
            text: 'Confirmación ilustrativa de una operación realizada correctamente.',
          })}
          ${notice({
            tone: 'warning',
            title: 'Atención',
            text: 'Aviso preventivo ilustrativo que conviene revisar antes de seguir.',
          })}
          ${notice({
            tone: 'error',
            title: 'Error de ejemplo',
            text: 'No se pudo completar la acción de prueba. Inténtalo de nuevo.',
          })}
          <div class="button-row">
            <button type="button" class="button button--secondary" data-trigger-live-notice>
              Insertar aviso dinámico (live)
            </button>
          </div>
          <div data-live-notice-slot></div>
        </div>
      </section>

      <section class="card" aria-labelledby="gallery-buttons-title">
        <div class="card__header">
          <h2 id="gallery-buttons-title" class="card__title">Botones</h2>
          <p class="card__text">Variantes primaria, secundaria, texto, ancho completo, deshabilitados y estado de carga.</p>
        </div>
        <div class="stack">
          <div class="button-row">
            <button type="button" class="button button--primary">Primario</button>
            <button type="button" class="button button--secondary">Secundario</button>
            <button type="button" class="button button--text">Texto</button>
          </div>

          <button type="button" class="button button--primary button--block">
            Botón de ancho completo
          </button>

          <div class="button-row">
            <button type="button" class="button button--primary" disabled>Primario deshabilitado</button>
            <button type="button" class="button button--secondary" disabled>Secundario deshabilitado</button>
            <button type="button" class="button button--text" disabled>Texto deshabilitado</button>
          </div>

          <div class="button-row">
            <button type="button" class="button button--primary" data-loading-target>
              Guardar ejemplo
            </button>
            <button type="button" class="button button--secondary" data-loading-toggle>
              Activar carga
            </button>
          </div>
        </div>
      </section>
    `

    const cleanupTabs = initTabs(container)
    const controller = new AbortController()
    const { signal } = controller

    // Decimal parsing live demo
    const decimalInput = container.querySelector('#demo-decimal')
    const decimalField = decimalInput?.closest('.field')
    const decimalOutput = container.querySelector('[data-decimal-output]')

    const updateDecimalDemo = () => {
      if (!decimalInput || !decimalOutput) return
      const raw = decimalInput.value
      const parsed = parseDecimal(raw)
      if (parsed === null) {
        decimalOutput.textContent = 'Valor no válido'
        setFieldError(
          decimalField,
          raw.trim() ? 'Introduce un número decimal válido (por ejemplo, 12,5).' : 'El campo está vacío.',
        )
      } else {
        decimalOutput.textContent = `Valor analizado: ${parsed}`
        setFieldError(decimalField, null)
      }
    }

    decimalInput?.addEventListener('input', updateDecimalDemo, { signal })

    // Error state toggle demo
    const errorField = container.querySelector('#demo-error')?.closest('.field')
    const toggleErrorBtn = container.querySelector('[data-toggle-error]')
    let hasDemoError = true

    toggleErrorBtn?.addEventListener(
      'click',
      () => {
        hasDemoError = !hasDemoError
        setFieldError(
          errorField,
          hasDemoError ? 'Revisa este valor de ejemplo antes de continuar.' : null,
        )
        toggleErrorBtn.textContent = hasDemoError
          ? 'Quitar error de prueba'
          : 'Mostrar error de prueba'
      },
      { signal },
    )

    // Dynamic live notice demo
    const liveNoticeBtn = container.querySelector('[data-trigger-live-notice]')
    const liveNoticeSlot = container.querySelector('[data-live-notice-slot]')
    let liveNoticeCount = 0

    liveNoticeBtn?.addEventListener(
      'click',
      () => {
        if (!liveNoticeSlot) return
        liveNoticeCount += 1
        liveNoticeSlot.innerHTML = notice({
          tone: 'success',
          title: 'Aviso anunciado',
          text: `Actualización dinámica n.º ${liveNoticeCount} con role="status".`,
          live: true,
        })
      },
      { signal },
    )

    // Button loading state toggle demo
    const loadingTarget = container.querySelector('[data-loading-target]')
    const loadingToggle = container.querySelector('[data-loading-toggle]')
    let isLoading = false

    loadingToggle?.addEventListener(
      'click',
      () => {
        isLoading = !isLoading
        setButtonLoading(loadingTarget, isLoading, 'Guardando…')
        loadingToggle.textContent = isLoading ? 'Detener carga' : 'Activar carga'
      },
      { signal },
    )

    return () => {
      cleanupTabs()
      controller.abort()
    }
  },
}
