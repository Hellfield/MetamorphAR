# MetamorphAR

Aplicación móvil de seguimiento antropométrico: registro de medidas corporales y visualización de su evolución con modelos 3D deformables y realidad aumentada (RA). Prototipo evolutivo de un trabajo de grado.

> **Estado:** primera iteración de la v0.1.0 (prototipo web navegable). La versión todavía **no guarda datos, no tiene modelo 3D ni RA** y no implementa autenticación. Las pantallas pendientes lo indican explícitamente; no se muestran datos inventados.

MetamorphAR no es una herramienta médica ni de diagnóstico, y no estima la composición corporal.

## Requisitos

- Node.js `^20.19.0` o `>=22.12.0` (probado con Node.js 26.14.0 y npm 11.21.3)
- Git (probado con 2.56.1)

## Instalación y uso

```bash
npm install        # instala las dependencias
npm run dev        # servidor de desarrollo: http://localhost:5173
npm run build      # build de producción en dist/
npm run preview    # sirve dist/ localmente: http://localhost:4173
```

## Alcance de esta iteración

| Incluido | Pendiente (próximas iteraciones o versiones) |
|---|---|
| Proyecto Vite sin frameworks de UI | Splash y onboarding, entrada con perfil local |
| Sistema de diseño: tokens, tipografía y componentes base | Contenido de Mi cuerpo, Progreso, Entrenamiento y Perfil |
| Router por hash y barra inferior con 5 secciones | Formulario de medidas (UI) |
| Pantalla de Inicio con resumen vacío y accesos rápidos | Persistencia local (IndexedDB) — v0.3.0 |
| Estados "En desarrollo" y "Página no encontrada" | Modelo 3D (v0.4.0–v0.5.0), gráficas (v0.6.0), catálogo de ejercicios (v0.7.0), RA (v0.8.0) |

## Rutas

| Ruta | Vista |
|---|---|
| `#/inicio` | Inicio (ruta por defecto) |
| `#/mi-cuerpo` | Mi cuerpo (3D/RA, pendiente) |
| `#/progreso` | Progreso (pendiente) |
| `#/entrenamiento` | Entrenamiento (pendiente) |
| `#/perfil` | Perfil (pendiente) |
| `#/medidas` | Registrar medidas: acción accesible desde Inicio, no es una pestaña (pendiente) |

Cualquier otra ruta muestra "Página no encontrada".

En desarrollo (`npm run dev`) existe además `#/dev/componentes`, una galería con todos los componentes y sus estados para revisarlos a mano. No forma parte del build de producción.

## Estructura

```text
MetamorphAR/
├── index.html                 Documento base (lang="es")
├── public/
│   ├── favicon.svg            Icono provisional original
│   └── licenses/              Licencias de las fuentes (se publican con el build)
├── docs/
│   ├── DEVELOPMENT.md         Decisiones técnicas y registro de pruebas
│   └── THIRD_PARTY_NOTICES.md Licencias de terceros
└── src/
    ├── main.js                Punto de entrada: armazón y rutas
    ├── router.js              Router por hash
    ├── components/            Navbar, encabezado, estados, tarjetas, formularios, chips, pestañas, avisos, iconos
    ├── utils/                 Utilidades (escape de HTML)
    ├── views/                 Una vista por sección (+ galería de componentes, solo en desarrollo)
    └── styles/
        ├── variables.css      Tokens de diseño (colores, tipografía, espaciado…)
        ├── global.css         Reset, tipografía base, foco, movimiento reducido
        └── components.css     Estilos de componentes
```

Cada vista exporta `{ title, render(container) }`. `render` puede devolver una función de limpieza que el router ejecuta antes de mostrar la siguiente vista (para liberar *listeners*, gráficas, *canvas* o sesiones de RA).

## Sistema de diseño

- Colores de marca: turquesa `#249D8F`, menta `#83C5BE` y azul tecnológico `#526FE5`, sobre fondo claro `#F5F7FA`.
- Para texto y botones se usan variantes oscuras (`#16796E` y `#4058C9`), porque los colores de marca no alcanzan el contraste WCAG AA de 4.5:1 en texto normal. Detalles en [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).
- Tipografía: Manrope (títulos) e Inter (interfaz y números), servidas localmente.
- Diseño *mobile-first* con referencia de 390 × 844 px, tamaños en `rem` (respetan el tamaño de texto del usuario), áreas táctiles de al menos 48 px y `prefers-reduced-motion`.

## Privacidad

Esta versión no solicita, guarda ni envía datos personales o medidas corporales. El `.gitignore` excluye secretos (`.env`, claves) y la carpeta `/private/`, destinada a cualquier dato real de prueba, para que nunca entren al repositorio.

## Limitaciones conocidas

- Solo se probó en Edge de escritorio, simulando tamaños de celular; no se ha probado en dispositivos físicos.
- Con el texto al 200 %, las etiquetas de la barra inferior se cortan a mitad de palabra y la barra ocupa unos 133 px de alto.
- La silueta del avatar en Inicio es un icono provisional.

## Licencias

Las fuentes Inter y Manrope se distribuyen bajo la SIL Open Font License 1.1. Ver [docs/THIRD_PARTY_NOTICES.md](docs/THIRD_PARTY_NOTICES.md). Las imágenes y GIF de Gym visual del dataset de ejercicios no se usan.
