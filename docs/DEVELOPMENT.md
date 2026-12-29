# Desarrollo de Silhouette

Registro de decisiones técnicas y de las pruebas realizadas. Distingue lo que se implementó de lo que se verificó.

La app se llamó MetamorphAR hasta el 2026-12-28; las entradas anteriores conservan ese nombre, sus colores y sus fuentes.

## Entorno

| Herramienta | Versión | Instalación |
|---|---|---|
| Node.js (LTS) | 26.14.0 | `winget install OpenJS.NodeJS.LTS` |
| npm | 11.21.3 | Incluido con Node.js |
| Git | 2.56.1 | `winget install Git.Git` |
| Vite | 8.4.1 | Plantilla `create-vite@9.4.0`, `--template vanilla` |

Vite 8.4.1 requiere Node.js `^20.19.0 || >=22.12.0` (campo `engines` del paquete, consultado con `npm view`).

## Decisiones

### 2026-12-07 — Repositorio local

- Rama principal `main`, sin repositorio remoto por ahora (ver la entrada del 2026-12-08 sobre GitHub).
- `.gitattributes` con `eol=lf` para que los saltos de línea sean uniformes entre sistemas.
- `.gitignore` ampliado con secretos (`.env*`, `*.pem`, `*.key`) y datos personales (`/private/`, `*.personal.json`).

### 2026-12-07 — Contraste de colores (WCAG 2.x)

Razones de contraste calculadas con la fórmula de luminancia relativa de WCAG:

| Combinación | Razón | Texto normal (4.5:1) | Texto grande / UI (3:1) |
|---|---:|:---:|:---:|
| `#202C39` texto sobre `#F5F7FA` fondo | 13.21 | ✅ | ✅ |
| `#249D8F` primario sobre blanco | 3.34 | ❌ | ✅ |
| Blanco sobre `#249D8F` primario | 3.34 | ❌ | ✅ |
| `#16796E` primario fuerte sobre blanco | 5.26 | ✅ | ✅ |
| `#16796E` primario fuerte sobre `#F5F7FA` | 4.90 | ✅ | ✅ |
| `#526FE5` RA sobre blanco | 4.41 | ❌ | ✅ |
| `#83C5BE` menta sobre blanco | 1.96 | ❌ | ❌ |
| `#202C39` texto sobre `#83C5BE` menta | 7.22 | ✅ | ✅ |

Consecuencias:

- Los botones principales usan `#16796E` con texto blanco, no `#249D8F`.
- El turquesa y el azul de marca se reservan para texto grande, iconos y bordes. La menta se reserva para decoración y gráficas.
- Colores derivados agregados (no están en la guía): `--color-ar-strong #4058C9` (6.07:1), `--color-text-muted #55626F` (6.24:1), `--color-border #8794A1` (3.10:1, bordes de campos), `--color-error #B3261E` (6.54:1, solo errores de formulario o sistema).
- La sección activa de la barra se indica con color, fondo y negrita, no solo con color.

### 2026-12-07 — Fuentes locales

Inter y Manrope se instalaron con `@fontsource-variable` (OFL-1.1) en lugar de cargarlas desde Google Fonts: no hacen peticiones a terceros y funcionan sin conexión en el futuro build móvil. El build incluye un archivo `.woff2` por alfabeto, pero el navegador descarga solo los que necesita el texto, gracias a `unicode-range`.

### 2026-12-07 — Navegación

- Router por hash (`#/inicio`…), que funciona en hosting estático y en Capacitor sin configurar el servidor.
- Al navegar, el foco pasa al `h1` de la nueva vista para los lectores de pantalla. En la carga inicial no se mueve el foco.
- La etiqueta de la pestaña de entrenamiento es **"Entrenar"**: "Entrenamiento" no cabe en una pestaña de 64 px a 320 px de ancho. El título de la página sí es "Entrenamiento". Decisión aprobada por el autor.
- `#/medidas` es una acción y no una pestaña, por lo que no marca ninguna sección activa.

### 2026-12-08 — Diseño con texto agrandado

Las cuadrículas usan `minmax(0, 1fr)` y `auto-fit` con mínimos en `rem`. Así, con el texto al 200 % las palabras largas se parten y las tarjetas se apilan en vez de salirse de la pantalla.

### 2026-12-08 — Componentes de interacción (iteración 2, paso 1)

- Componentes nuevos: campo de formulario (`formField`, `parseDecimal`, `setFieldError`), chips y control segmentado (sobre `radio` y `checkbox` nativos), pestañas con el patrón WAI-ARIA, avisos con 4 tonos, variantes de botón y estado de carga, y `escapeHtml` para todo el texto que se inserta en el HTML.
- Los campos decimales usan `type="text"` con `inputmode="decimal"`, porque en español se escribe la coma decimal ("72,5"). `parseDecimal` acepta coma o punto y devuelve `null` (nunca 0) si el campo está vacío o el valor no es válido.
- Galería de componentes en `#/dev/componentes`, **solo en desarrollo** (`import.meta.env.DEV`); no se incluye en el build de producción. Si falla al cargarse, la app arranca igual.
- Con el texto muy agrandado, los botones, avisos y pestañas pueden cortar palabras (`overflow-wrap: anywhere`) en lugar de desbordar la pantalla.

### 2026-12-08 — Primer inicio: splash, bienvenida y entrada (iteración 2, paso 2)

- **Splash:** marca estática dentro de `index.html`, visible solo mientras carga el JavaScript; `main.js` la reemplaza al arrancar, sin esperas artificiales. Incluye `<noscript>`.
- **Bienvenida:** una ruta por pantalla (`#/onboarding/1` … `/3`) para que funcione el botón Atrás del navegador. "Paso N de 3" en texto visible; los puntos son decorativos y la pantalla actual se distingue también por la forma, no solo por el color. "Omitir" lleva a la entrada y no marca la bienvenida como completada.
- **Entrada (`#/entrada`):** "Crear perfil local" y "Explorar sin cuenta". "Iniciar sesión" y "Crear cuenta" se muestran deshabilitados con un aviso que explica por qué; no hay autenticación falsa.
- **Perfil local (`#/perfil-local`):** pide un nombre o alias (obligatorio, máximo 40 caracteres) con validación, pero **no lo guarda**, y lo dice en pantalla. Las medidas iniciales y la revisión se conectarán cuando exista el formulario de medidas.
- **Qué se guarda:** solo `metamorphar:onboardingCompleted` en `localStorage` (`src/services/preferences.js`), al elegir "Explorar sin cuenta" o completar el perfil local. Si `localStorage` no está disponible, se usa un valor en memoria para la sesión. Las medidas irán a IndexedDB (v0.3.0), nunca a `localStorage`.
- **Redirección del primer inicio:** el router acepta una función `guard` que se ejecuta antes de elegir la vista. Mientras la bienvenida no esté completada, cualquier ruta que no sea de bienvenida, entrada o perfil local redirige a `#/onboarding/1` con `location.replace`, para que Atrás no vuelva a la ruta rechazada. Las rutas `/dev/` quedan exentas.
- **Pantalla completa:** las vistas con `layout: 'fullscreen'` ocultan la barra inferior.
- **Perfil:** "Ver la bienvenida de nuevo" (no borra nada; al terminar vuelve a Inicio) y "Borrar datos de este dispositivo", con confirmación.
- Correcciones tras la revisión del código: el `aria-label` de "Atrás", que ocultaba el texto visible (WCAG 2.5.3); un subtítulo que prometía usar el alias; el pie de la bienvenida, que no quedaba abajo; y un desbordamiento previo del estado vacío con texto al 200 %.

### 2026-12-08 — Formulario de medidas (iteración 2, paso 3)

- **Solo interfaz:** el formulario, la revisión y la confirmación funcionan, pero **nada se guarda**. Al confirmar, la pantalla dice que los valores se descartaron. Entre el formulario y la revisión, los datos se conservan solo en memoria (`src/state/drafts.js`), separados de la futura persistencia, y se pierden al recargar.
- **Medidas y unidades:** peso (kg), estatura, pecho, cintura, cadera, brazo y muslo (cm), agrupadas en Generales, Tronco y Extremidades. Coinciden con las regiones de las *shape keys* del avatar base. Las definiciones están en `src/services/anthropometry.js`; las unidades canónicas son kg y cm.
- **Actualización parcial:** basta una medida. Los campos vacíos significan "no medido en esta fecha": quedan `null` y nunca se completan con 0 ni con valores anteriores. La revisión los lista como "Sin medir en esta fecha".
- **Fecha:** obligatoria, hoy por defecto (zona horaria del dispositivo), sin fechas futuras ni días inexistentes (p. ej., 31 de febrero). Se guarda como `YYYY-MM-DD` y se muestra en formato largo en español, sin desfase por zona horaria.
- **Validación de números:** coma o punto decimal, como máximo un decimal. Los límites por medida (p. ej., peso 20–300 kg, estatura 100–250 cm, cintura 40–200 cm) son **amplios a propósito y solo detectan errores de escritura**, como escribir la estatura en metros; **no son rangos de referencia de salud** y no juzgan el cuerpo. El rango se comprueba antes que los decimales, para que "1,75" en estatura dé un mensaje útil ("se esperan entre 100 y 250 cm"). Los límites suponen población adulta, que aún no está definida (sección 13 de la guía).
- **Guía "Cómo medir":** un panel desplegable por medida con indicaciones simplificadas para medirse en casa, basadas en el manual STEPS de la OMS (peso, estatura, cintura y cadera) y adaptadas de los estándares de la ISAK (pecho, brazo y muslo). El punto del muslo es una aproximación casera al de la ISAK. Textos revisados por el autor el 2026-12-08.
- **Referencia al valor anterior:** cada campo muestra "Anterior: sin registro", porque todavía no hay historial.
- **Perfil local:** el alias pasa a las medidas iniciales y a una revisión con un aviso de que la representación 3D está pendiente. "Omitir por ahora" lleva a Inicio sin medidas. La bienvenida se marca como completada al confirmar o al omitir, ya no al escribir el alias.
- Correcciones tras la revisión del código: la pista del alias decía que se usaría para saludar, pero no se guarda; y la lista de medidas sin tomar ahora usa "y" antes del último elemento.

### 2026-12-08 — Mi cuerpo (iteración 2, paso 4)

- **Selector 3D / RA:** las pestañas accesibles existentes (WAI-ARIA). `#/mi-cuerpo` abre en "Vista 3D" y `#/mi-cuerpo/ra` en "Realidad aumentada"; el acceso "Ver en RA" de Inicio usa la segunda. Cambiar de pestaña no cambia la URL.
- **Vista 3D:** escenario neutro con un marcador provisional explícito ("Vista previa no disponible"); no hay *canvas* ni modelo. Aviso de que el avatar será una representación aproximada, no un escaneo ni un diagnóstico (secciones 2 y 8.1 de la guía). La rotación, el zoom, las vistas frente / lado / espalda y la selección de regiones esperan al modelo 3D (v0.4.0–v0.5.0).
- **RA:** comprobación real de compatibilidad en `src/modules/augmentedReality.js`: contexto seguro (HTTPS), presencia de `navigator.xr` e `isSessionSupported('immersive-ar')`. No pide permiso de cámara ni inicia ninguna sesión. Cada resultado tiene su mensaje; incluso si el dispositivo es compatible, la pantalla dice que la RA todavía no está implementada. "Iniciar realidad aumentada" está deshabilitado con su explicación. El resultado se anuncia en una región `role="status"` que permanece en la página (al reemplazar la región entera, los lectores de pantalla pueden no anunciarlo).
- **Panel "Tus medidas":** las 7 medidas como "Sin registro", "Último registro: ninguno todavía" y acceso a "Registrar medidas".
- Corrección tras la revisión del código: la región de estado de RA se reemplazaba completa en lugar de cambiar solo su contenido.

### 2026-12-08 — Prueba temprana de RA aplazada

La guía (secciones 8.2 y 10) pide una prueba técnica de RA temprana en un dispositivo físico. Se intentó con el teléfono disponible del autor, un POCO X6 Pro 5G, conectado por USB con reenvío de puertos de `edge://inspect`, pero la sesión de depuración no llegó a funcionar. Además, ese modelo **no figura en la lista oficial de dispositivos compatibles con ARCore** (consultada el 2026-12-08), por lo que WebXR `immersive-ar` probablemente no está disponible en él.

Decisión del autor: aplazar la prueba de RA hasta tener una app prototipo, con un dispositivo compatible con ARCore. Mientras tanto, la app solo comprueba la compatibilidad (paso 4) y no afirma que la RA funcione. Riesgo abierto: no se sabe aún si WebXR servirá dentro del empaquetado móvil o si hará falta una integración nativa (sección 8.2).

### 2026-12-08 — Progreso (iteración 2, paso 5)

- **Tres pestañas** (mismo componente que Mi cuerpo): Evolución, Historial y Comparar (sección 5.2 de la guía).
- **Evolución:** selector de periodo (Semana, Mes, Trimestre, Todo) y de medida (las 7, como radios). Al cambiarlos se actualiza la tarjeta: título, periodo y un mensaje vacío concreto ("Aún no hay registros de cintura en los últimos tres meses…") que explica que hacen falta al menos dos registros para ver una gráfica y un cambio. Primer registro, último registro y cambio se muestran como "Sin registro". No hay gráfica: Chart.js se añadirá en la v0.6.0, cuando existan registros.
- **Historial:** estado vacío con acceso a "Registrar medidas" y la aclaración de que el guardado llegará en una próxima versión.
- **Comparar:** dos selectores de fecha deshabilitados, con la razón asociada ("Necesitas al menos dos registros para comparar") y un aviso de que solo se comparan registros reales, sin cuerpos hipotéticos ni predicciones.
- Todo se genera a partir de `records = []`. Cuando exista la persistencia (v0.3.0), la lógica para un solo registro, huecos en los datos y periodos sin registros deberá tratarse sin inventar tendencias (sección 5.2).

### 2026-12-08 — Entrenamiento y Perfil (iteración 2, paso 6)

- **Entrenamiento:** pestañas Explorar, Mis rutinas e Historial (sección 9.4 de la guía). El buscador aparece deshabilitado con su razón; el catálogo se importará en la v0.7.0. No se muestran ejercicios, cifras ni imágenes: los recuentos deberán calcularse a partir de los datos importados (sección 9.1) y las imágenes y GIF de Gym visual no se usan sin autorización (sección 9.2). "Crear rutina" está deshabilitado con su explicación. Un aviso recuerda que el entrenamiento es complementario.
- **Perfil:** el aviso genérico "en desarrollo" se reemplazó por secciones concretas: Tu perfil (no hay perfil guardado; enlace para configurarlo), Preferencias (unidades: solo sistema métrico; imperial deshabilitado con su razón), Privacidad y permisos, Datos de este dispositivo (bienvenida y borrado, sin cambios), Próximamente (objetivo personal opcional, recordatorios, exportar y borrar registros) y Acerca de (no es una herramienta médica; enlaces a las licencias de las fuentes, con la ruta base de Vite).
- Correcciones tras la revisión: los enlaces a las licencias estaban dentro del texto (≈ 17 px de alto); WCAG lo admite como excepción, pero la guía pide áreas táctiles de 48 px, así que pasaron a botones de texto. Además, el paso añadió reglas globales para campos deshabilitados, el control segmentado y el estado vacío; la regresión de los pasos anteriores las cubrió.

### 2026-12-08 — Verificación final de la v0.1.0 (iteración 2, paso 7)

- **Causa del `EPERM` de `npm ci`:** no era OneDrive. Al repetirlo fuera de OneDrive volvió a fallar, y la causa era un servidor de desarrollo de Vite abierto que mantenía cargado `rolldown-binding.win32-x64-msvc.node`. Al cerrarlo, `npm ci` funcionó a la primera.
- Versión subida a `0.1.0` en `package.json` y `package-lock.json`.

Estado de los entregables de la sección 11 de la guía:

| Entregable | Estado |
|---|---|
| Proyecto con Vite, sin frameworks de UI | ✅ |
| Estructura modular y README con comandos y alcance | ✅ |
| Tokens CSS, tipografía y componentes básicos (sección 4) | ✅ |
| Router y navegación entre las 5 secciones, historial del navegador y rutas inválidas | ✅ |
| Splash, bienvenida y entrada con perfil local o exploración, sin autenticación falsa | ✅ |
| Inicio con tarjetas, resumen vacío y accesos funcionales | ✅ |
| Mi cuerpo con marcador 3D provisional, acceso al formulario y estado de RA no disponible | ✅ (con comprobación real de compatibilidad con WebXR) |
| Formularios de medidas como interfaz, sin guardar datos | ✅ |
| Progreso con estados vacíos, historial y comparación, sin datos inventados | ✅ |
| Entrenamiento con Explorar, Mis rutinas e Historial | ✅ (sin catálogo, previsto para la v0.7.0) |
| Perfil y preferencias básicas con estados explícitos para lo pendiente | ✅ |
| Diseño adaptable, accesibilidad básica y estados de interacción | ✅ en Edge de escritorio; ⚠️ sin probar en dispositivos ni con lectores de pantalla |
| Build web local verificado; despliegue remoto solo si se autoriza | ✅ local; sin despliegue remoto (no autorizado) |

Criterios de aceptación: 1–3 y 6–8 se comprobaron con pruebas automatizadas (ver registro). 4 y 5 se comprobaron en Edge de escritorio a 320, 390, 430 y 1280 px con texto al 100 % y 200 %; falta probarlos en dispositivos físicos y con lectores de pantalla.

### 2026-12-08 — Repositorio en GitHub y publicación en GitHub Pages

- **Repositorio:** <https://github.com/Hellfield/MetamorphAR>, creado por el autor sin README, `.gitignore` ni licencia generados (el proyecto ya los tenía o, en el caso de la licencia, queda pendiente de decidir) y con SHA-1, el formato del repositorio local. Se subieron `main` y el tag `v0.1.0`; la autenticación se hizo con Git Credential Manager. Se creó privado y el autor lo hizo **público** después, para poder usar GitHub Pages sin plan de pago. Sin licencia, el código es visible pero no se concede permiso para reutilizarlo. El autor decidió mantener su correo como autor de los commits.
- **Publicación:** flujo `.github/workflows/deploy-pages.yml`, basado en el de la documentación de Vite (vite.dev, "Deploying a Static Site → GitHub Pages", consultada el 2026-12-08). Las acciones se fijaron al commit de cada etiqueta (checkout v7.0.1, setup-node v7.1.0, configure-pages v6.0.0, upload-pages-artifact v5.0.0, deploy-pages v5.0.1); los hashes se comprobaron con `git ls-remote` contra los repositorios oficiales. Node.js `lts/*`.
- **Ruta base:** el sitio vive en `/MetamorphAR/`. `vite.config.js` toma la base de la variable `BASE_PATH`, que solo define el flujo de publicación; en local sigue siendo `/`, así que los comandos y las pruebas locales no cambian. El enrutado por hash no necesita reescrituras en el servidor. En Git Bash (Windows), al definir `BASE_PATH` a mano hay que anteponer `MSYS_NO_PATHCONV=1`, porque Git Bash convierte `/MetamorphAR/` en una ruta de Windows.
- La página publicada es pública para cualquiera con el enlace. La app no guarda ni envía datos personales; antes de pruebas con participantes sigue pendiente revisar consentimiento y protección de datos (sección 7 de la guía).

### 2026-12-14 — Acabado visual (auditoría estética)

A partir de una revisión de la estética contra la sección 4 de la guía, se refinó el acabado sin salir de la paleta, las fuentes ni el estilo claro y minimalista. Cambios:

- **Azul de RA solo para 3D/RA.** Las etiquetas de estado (`.badge`) y los avisos informativos pasan a ser neutros; `.badge--ar` se usa solo en el avatar. El foco visible pasa del azul al turquesa oscuro `#16796E` (5.26:1 sobre blanco, 4.90:1 sobre el fondo).
- **Escenario del avatar.** El marcador de posición de Inicio y Mi cuerpo es ahora una silueta genérica punteada dentro de esquinas de visor RA, con una base y una cinta de medición en la cintura (motivo del logo). Es decorativo (`aria-hidden`), no representa medidas y el texto lo aclara.
- **Superficies.** Tarjetas con borde fino y sombra mínima en lugar de solo sombra; un fondo hundido (`--color-surface-sunken #EEF2F6`) para mosaicos de medidas, avisos neutros y botones deshabilitados, que ya no parecen botones con borde.
- **Tipografía.** Títulos con interletrado negativo (Manrope), `h1` en 800 y valores de la revisión de medidas a 24 px (la guía pide 24–32 px para cifras).
- **Formulario de medidas.** La leyenda de cada grupo quedaba montada sobre el borde de la tarjeta; ahora va dentro y las medidas se separan con divisores.
- **Tokens.** Sin colores fijos fuera de `variables.css`: `--color-primary-hover`, `--shadow-nav`, `--color-border-control`, `--tracking-*`. Espaciado de la barra inferior en la escala de 4/8 px.
- **`responsive.css`.** Creado (lo citaba `global.css` pero no existía). A partir de 48em: contenido más ancho, barra de navegación flotante y centrada, accesos en cuatro columnas y avatar junto a su descripción.
- La menta `#83C5BE` se usa en la base del escenario y en los marcadores de listas.

Contraste de las combinaciones nuevas: texto secundario sobre fondo hundido 5.55:1, `#4058C9` sobre `#EAEEFC` 5.25:1, `#16796E` sobre `#E3F3F1` 4.60:1, blanco sobre `#11665D` 6.81:1.

### 2026-12-14 — Logotipo y favicon

El logotipo original (`Imagenes/`, PNG con degradados neón, violeta y brillos) no seguía la paleta de la sección 4.1. Se decidió adaptar el logo a la guía y no al revés: se trazó una versión plana en SVG que conserva la idea (mariposa facetada, figura humana, cinta de medición en la cintura y esquinas de visor RA) con los colores de la guía y sin violeta.

- `public/brand/metamorphar-vertical.svg`: splash (`index.html`) y pantalla de entrada.
- `public/brand/metamorphar-horizontal.svg`: cabecera de la bienvenida.
- `public/brand/metamorphar-isotipo.svg`: símbolo solo, para usos futuros (icono de la app móvil).
- `public/favicon.svg`: versión simplificada para 16–48 px, sobre un cuadrado blanco redondeado para verse en pestañas oscuras.
- El nombre usa contornos de Manrope ExtraBold convertidos a trazos, así que el SVG no depende de la fuente.
- Las imágenes se cargan con `<img>` y `alt="MetamorphAR"`. Las rutas usan `publicUrl()` (`src/utils/url.js`, antes una función local de `profile.js`) para funcionar bajo `/MetamorphAR/` en GitHub Pages.

### 2026-12-14 — Persistencia de medidas con IndexedDB (v0.3.0)

Las medidas confirmadas se guardan en el navegador con IndexedDB nativo, sin librerías. Plan aprobado por el autor antes de implementarlo.

- **Base de datos:** `metamorphar`, versión de esquema 1 (`DB_VERSION` en `src/services/storage.js`). Un almacén `measurementRecords` con `keyPath: 'id'` y un índice `recordedOn`. Las migraciones futuras se añaden como pasos `if (oldVersion < N)` en `upgrade`, de modo que cualquier versión antigua llegue a la actual. La conexión se cierra en `onversionchange` para no bloquear la actualización o el borrado desde otra pestaña.
- **Registro (`schemaVersion: 1`):** `id` (aleatorio; `crypto.randomUUID` o, fuera de un contexto seguro, `crypto.getRandomValues`), `recordedOn` (`YYYY-MM-DD`, día local), `measurements` con las 7 claves en kg y cm (`null` si no se midió, nunca 0), `source: 'manual'`, `createdAt` y `updatedAt` (ISO 8601). No se guarda la versión de parámetros del avatar porque aún no existe (v0.4.0–v0.5.0).
- **Sin arrastre de valores:** cada registro guarda solo lo medido ese día. `latestValues` combina registros únicamente para mostrar el último valor de cada medida; si viene de un registro anterior al último, Inicio y Mi cuerpo muestran su fecha ("Del 1 dic 2026").
- **Flujo:** el formulario valida y deja un borrador en memoria; "Confirmar" en la revisión guarda (nuevo o edición). Si IndexedDB falla, se muestra "No se pudo guardar" con `role="alert"`, el botón se reactiva y el borrador se conserva. El flujo de medidas iniciales también guarda; el alias sigue sin guardarse.
- **Edición:** `#/medidas/editar?id=…` reutiliza el formulario con los valores guardados (coma decimal). El borrador lleva `recordId`; un borrador de edición abandonado no se convierte en un registro nuevo. La edición conserva `id`, `source` y `createdAt` y actualiza `updatedAt`. El valor "Anterior" de cada campo excluye el propio registro y los posteriores a su fecha.
- **Historial (Progreso):** registros del más reciente al más antiguo (por fecha y, el mismo día, por creación), con las medidas tomadas, las que faltan y botones Editar y Borrar con nombre accesible que incluye la fecha. Borrar pide confirmación, anuncia el resultado en una región `role="status"` persistente y mueve el foco al título del historial. `#/progreso?seccion=historial` abre esa pestaña.
- **Evolución:** para la medida y el periodo elegidos muestra el primer y el último valor con su fecha y el cambio con signo, redondeado a un decimal; con 0 o 1 registros lo dice y no calcula cambio. Periodos contados hacia atrás desde hoy: semana (hoy y los 6 días anteriores), mes y trimestre (mismo día del mes, 1 o 3 meses antes) y todo. La gráfica queda para la v0.6.0.
- **Comparar:** deshabilitado hasta la v0.6.0, con la razón asociada a los selectores.
- **Perfil:** "Borrar datos de este dispositivo" elimina la base de datos completa (`indexedDB.deleteDatabase`) y después la preferencia de bienvenida; si falla, lo avisa y no borra nada más. El texto de privacidad aclara que IndexedDB no está cifrado.
- **Vistas asíncronas:** las vistas pintan su estructura y el `h1` de forma síncrona (el router mueve el foco ahí) y rellenan los datos al leer IndexedDB; antes de escribir comprueban que la vista siga activa.
- Pendiente: exportar los datos, guardar el alias del perfil local, y repetir las pruebas en Edge de escritorio y en un teléfono.

### 2026-12-14 — Visor 3D del avatar (v0.4.0)

Mi cuerpo muestra el modelo base del avatar en 3D con Three.js. Plan aprobado por el autor antes de implementarlo; incluye versionar el script de las *shape keys* y sus notas, pero no los archivos de Blender.

- **Modelo de origen:** `modelos app/MetamorphAR_avatar_base.glb` (avatar v0.2.0: mezcla neutra al 50 % de *Human Base Meshes* v1.4.1, CC0). Una malla con dos primitivas (piel y ojos), 13 102 vértices exportados, unos 23 300 triángulos y 14 *morph targets* (`chest`, `waist`, `hips`, `thighs`, `arms`, `weight` y `height`, cada uno `_plus` y `_minus`). Mide 1,66 m, con Y hacia arriba, los pies en 0 y el frente hacia +Z. Sin texturas, esqueleto ni animaciones. Pesa 3,8 MB, y más de la mitad son las normales de los *morph targets*.
- **Carpeta `modelos app/`:** queda dentro del proyecto, pero git la ignora salvo `build_neutral_keys.py` (genera las *shape keys* en Blender) y `MetamorphAR_avatar_base_NOTAS.md`. Los `.blend` (unos 38 MB cada uno), el GLB sin optimizar y los respaldos no se suben.
- **Optimización:** `npm run model:build` ejecuta gltfpack (`-cc -vp 16`): cuantiza los atributos (KHR_mesh_quantization), los comprime con meshopt (EXT_meshopt_compression) y elimina los datos sobrantes de complementos de Blender (`extras`) y las UV, que no se usan porque no hay texturas. Conserva los nombres de los *morph targets* (`extras.targetNames`). Resultado: 3,8 MB → 275 KB en `public/assets/models/metamorphar-avatar-base.glb`. Se descartó Draco porque no comprime los *morph targets* (3,4 MB en la prueba). Si en el futuro se añaden texturas, habrá que revisar las opciones para conservar las UV.
- **Fidelidad comprobada:** se compararon en Node.js el GLB original y el optimizado (con `GLTFLoader` y `MeshoptDecoder` de Three.js): error máximo de posición de 0,5 mm en la malla base y de 0,03 mm en los desplazamientos de los 14 *morph targets*. Los 14 nombres llegan a `morphTargetDictionary`.
- **Dependencias:** `three` 0.187.0 (MIT), cargado solo con `import()` dinámico al abrir la pestaña 3D: el fragmento ocupa 667 kB minificado (167 kB con gzip) e Inicio no lo descarga. `gltfpack` 1.3.0 (MIT) solo como dependencia de desarrollo; es WebAssembly, sin binarios nativos. `chunkSizeWarningLimit` en `vite.config.js` sube a 700 kB por ese fragmento.
- **Módulo `src/modules/avatar3d.js`:** independiente de la interfaz (`createAvatarViewer(container)` → `ready`, `setView('front' | 'side' | 'back')`, `zoomIn`, `zoomOut`, `reset`, `getMorphTargetNames`, `dispose`). Cada visor tiene su propio *renderer*, así que podrá haber dos en Comparar (v0.6.0). Cámara de 30° encuadrada según la altura del modelo y el ancho disponible; `OrbitControls` sin desplazamiento, con zoom entre 0,5 y 1,6 veces la distancia de encuadre y ángulo vertical limitado. Luz neutra (hemisférica, principal frontal y contraluz para la vista de espalda) y un disco de suelo en el color secundario. Dibuja solo cuando algo cambia (patrón *render on demand* del manual de Three.js), limita el *pixel ratio* a 2, y `dispose` libera geometrías, materiales, el contexto WebGL (`forceContextLoss`) y el *canvas*.
- **Mi cuerpo:** el *canvas* va sobre el marcador provisional, cuyas esquinas y fondo se conservan como marco; la silueta discontinua solo se ve mientras carga o si falla. El visor arranca la primera vez que el escenario es visible (`IntersectionObserver`), así que `#/mi-cuerpo/ra` no descarga Three.js hasta abrir la pestaña 3D. Estados: carga (con *spinner*), listo (anuncio oculto "Modelo 3D cargado."), error (aviso y botón Reintentar) y sin WebGL (aviso; botones e instrucciones ocultos; Three.js no se descarga). Los anuncios van en una región `role="status"` persistente.
- **Accesibilidad:** el *canvas* tiene `role="img"` y una descripción. Además de arrastrar y pellizcar, hay botones Frente, Lado, Espalda, Acercar, Alejar y Restablecer, que son la alternativa de un solo toque a los gestos (WCAG 2.5.1 y 2.5.7). Con `prefers-reduced-motion` se desactivan la inercia y las transiciones animadas. La altura del escenario usa `vh` acotado en px y no `rem`, para que con el texto agrandado el *canvas*, que captura los arrastres, no ocupe casi toda la pantalla.
- **Textos:** la insignia dice "Modelo base genérico", y Mi cuerpo, Inicio y la revisión de medidas aclaran que el modelo todavía no refleja las medidas. Perfil › Acerca de acredita Three.js, meshoptimizer y el origen del modelo.
- **Fuera de alcance:** la deformación por medidas y su calibración (v0.5.0); todos los *morph targets* quedan en 0. Tampoco se toca la RA.
- **Limitaciones:** el zoom se centra en la mitad del cuerpo (no hay desplazamiento lateral). En pantallas táctiles, arrastrar sobre el *canvas* gira el modelo en vez de desplazar la página; se puede desplazar tocando fuera del escenario. Las pruebas usaron WebGL por software (SwiftShader) en un entorno virtual; falta probar en Edge de escritorio y en un teléfono real (rendimiento, gestos táctiles y memoria).

### 2026-12-20 — Detalles estéticos con los recursos gráficos de la marca

El autor pidió más detalles estéticos para que la interfaz no se viera tan apagada. Plan aprobado por el autor antes de implementarlo, a partir de dos imágenes de propuesta; se trabajó en la rama `feat/detalles-esteticos`. Todo sigue el manual de marca del proyecto: paleta y proporciones, escala tipográfica y los tres recursos gráficos que salen del logotipo (visor, facetas y cinta métrica), con uno por composición. Sin dependencias nuevas y sin cambios de textos, datos ni rutas.

- **Pies del visor 3D.** El modelo flotaba unos 21 cm sobre el disco de Mi cuerpo. Causa: `GLTFLoader` agranda la caja de límites de cada malla, por todos los lados, con el mayor desplazamiento de sus *morph targets* (los de estatura), y el visor encuadraba con esa caja (`Box3.setFromObject(model)`), como si el modelo midiera 2,08 m en vez de 1,66 m. Ahora mide los vértices reales (`setFromObject(model, true)`), y el margen de encuadre pasa de 1,15 a 1,25 para que el cuerpo quede dentro de las esquinas del visor. Comprobado en Node.js con el GLB del repositorio: la caja aproximada empieza en y = −0,21 m y la precisa en 0.
- **Portadas con facetas.** Inicio abre con una franja Menta suave con el logotipo horizontal a 32 px y facetas a la derecha, y la tarjeta del avatar sube sobre su borde inferior. La entrada pone el logotipo vertical entre facetas a ambos lados. Las facetas son un SVG propio (`src/assets/facetas.svg`) en una sola familia de color (Menta, Turquesa y blanco) y son decorativas. A partir de 48em la franja de Inicio pasa a ser un panel redondeado del ancho de las tarjetas.
- **Modelo base en Inicio.** La tarjeta del avatar muestra el modelo base como imagen fija (`src/assets/avatar-base-frente.webp`, 14 KB, 428 × 816 px) dentro del visor azul de RA, con la cinta de medida en la cintura y la base del suelo. Inicio sigue sin descargar Three.js ni el GLB. La imagen se generó con el propio visor de la app (vista de frente, sin el disco de suelo y con fondo transparente) en Edge sin interfaz, recortada y guardada como WebP; si cambia el modelo, hay que regenerarla. La insignia sigue diciendo "Modelo base genérico": la imagen no refleja medidas. La cinta se colocó a ojo a la altura de la cintura según la definición de `anthropometry.js` (punto medio entre la última costilla y la cresta ilíaca); es decorativa.
- **Accesos rápidos.** "Registrar medidas" es la única tarjeta en Turquesa profundo (la acción principal, una por pantalla), con el título en blanco y la descripción en Menta suave. Las demás muestran el icono sobre Menta suave.
- **Cinta métrica.** Marcas cada 4 unidades y una mayor cada 5, dibujadas con degradados CSS (decorativas, no llegan a los lectores de pantalla). Va bajo el título de Progreso, Entrenamiento, Perfil y el formulario de medidas, y como eje del marco vacío de la gráfica en Progreso. No se usa en Mi cuerpo, cuyo recurso es el visor, ni en Inicio, que ya tiene la portada. Con el texto agrandado se acorta para no desbordar.
- **Bienvenida.** Ilustraciones propias en lugar de iconos: el modelo con la cinta en la cintura (paso 1), el modelo dentro de las esquinas del visor sobre Azul suave (paso 2, 3D y RA) y una cinta métrica con tres marcas de registro de la misma altura (paso 3: registros en el tiempo, sin metas ni juicios). La ilustración se encoge en pantallas bajas (`33svh`) para que cada paso quepa sin desplazar desde 640 px de alto. Los puntos del indicador son más suaves; la posición la indica el texto "Paso n de 3".
- **Tipografía y superficies.** Títulos de tarjeta y de sección a 20 px en SemiBold (nivel "subtítulo" del manual; la propuesta los mostraba en negrita). Sombras nuevas `--shadow-card` y `--shadow-card-raised` (línea de contacto más una caída suave y desplazada) en tarjetas, accesos, estados vacíos y el escenario de Mi cuerpo. Los mosaicos de medidas pasan del gris hundido a Niebla. La selección de texto y el cursor de escritura usan colores de la marca.
- **Movimiento breve.** Cada vista entra con un fundido y una subida de 6 px en 200 ms, sin dejar transformaciones al terminar. Botones y accesos se encogen al 98 % al pulsarlos. La cinta se dibuja alrededor de la cintura la primera vez que se abre Inicio tras cargar la app y en el paso 1 de la bienvenida. El modelo 3D aparece con un fundido de 400 ms sobre el marcador de carga. Con `prefers-reduced-motion` todo es inmediato.
- **Contraste** de las combinaciones nuevas: Menta suave sobre Turquesa profundo 4.60:1, Turquesa profundo sobre Menta suave 4.60:1, Pizarra sobre Niebla 5.82:1, Grafito sobre Menta (selección) 7.22:1 y el icono blanco sobre su fondo en la tarjeta principal 3.87:1 (objeto gráfico, mínimo 3:1). El texto sobre las facetas se midió en los píxeles reales del fondo de cada línea: mínimo 4.93:1.
- **Limitaciones.** La imagen de Inicio es el modelo base; cuando el avatar refleje medidas (v0.5.0) habrá que sustituirla por el visor o por una imagen del avatar de la persona. A 320 × 568 px la bienvenida necesita desplazar unos 40 px. Las pruebas se hicieron en un entorno virtual con Edge sin interfaz; falta probar en un teléfono real.

### 2026-12-28 — Cambio de marca: Silhouette

El autor cambió el nombre y el logotipo de la aplicación: MetamorphAR pasa a llamarse **Silhouette**, con la versión verde y amarilla del logotipo (una mariposa formada por dos cintas, una de ellas una cinta métrica). La app sigue el manual de marca 2.0. Se trabajó en la rama `feat/marca-silhouette`, que parte de `feat/detalles-esteticos`. No cambian las rutas, los datos ni las funciones. Esta entrada sustituye los colores, las fuentes y los recursos gráficos de las anteriores, que se conservan como historial.

- **Nombre.** Cambia en todas las pantallas, el título de la página, la descripción, la carga inicial (`index.html`), los avisos y `package.json`.
- **Lo que conserva el nombre anterior, a propósito.** La base de datos local (`metamorphar`) y la preferencia `metamorphar:onboardingCompleted`: renombrarlas dejaría sin sus registros a quien ya usa la app. También el repositorio, la dirección de GitHub Pages (`/MetamorphAR/`) y los archivos del modelo 3D. Si más adelante se renombra el repositorio, hay que cambiar `BASE_PATH` en el flujo de publicación, y la dirección web anterior deja de funcionar (GitHub no redirige las páginas de proyecto).
- **Logotipo.** `public/brand/silhouette-vertical.svg` (carga inicial y entrada), `silhouette-horizontal.svg` (portada de Inicio y bienvenida, a 32 px de alto) y `silhouette-isotipo.svg` (para usos futuros). La versión horizontal usa el dibujo reducido del manual, sin las marcas de la cinta, porque a ese tamaño se empastan. El favicon es el símbolo reducido sobre un cuadrado Verde. Son trazados: no dependen de ninguna fuente. Ningún texto entra en su zona de seguridad (4x, página 15 del manual).
- **Paleta.** Tres colores principales (Verde `#005A2A`, Verde profundo `#00411E`, Amarillo `#FFD953`) y tres de apoyo (Niebla `#F5F8F4`, Verde suave `#DEEFE0`, Pizarra `#536458`). El Verde tiene contraste suficiente para cualquier tamaño de texto, así que desaparecen las variantes `-strong`; los tokens `--color-ar*` y `--color-secondary` se reemplazan por `--color-accent` (Amarillo). Las líneas y los bordes son Pizarra aclarada. `--color-error` no cambia: es funcional, no de marca.
- **Tipografía.** Solo Manrope. Se quitaron `@fontsource-variable/inter`, su licencia y las variables `--font-heading` y `--font-body` (queda `--font-family`). Las cifras siguen alineadas con `tabular-nums`, que Manrope incluye.
- **Cinta métrica.** Pasa de ser una regla dibujada con degradados a la cinta del logotipo: banda Amarilla con una marca larga y una corta por turno, en las mismas proporciones (`src/assets/cinta.svg`, `cinta-vertical.svg`). Va bajo el título de Progreso, Entrenamiento, Perfil y el formulario de medidas, como eje del marco de la gráfica, al pie de la portada de entrada y, en vertical, junto al avatar en Inicio y Mi cuerpo, donde reemplaza las esquinas del visor. El *canvas* del visor 3D ocupa el espacio a la derecha de la cinta.
- **Cintura del avatar.** El anillo es ahora la misma cinta: la mitad de atrás, en sombra, pasa por detrás del cuerpo y la de delante lleva las marcas. Conserva la animación de entrada.
- **Portada de Inicio.** Las facetas se reemplazan por las alas del símbolo ampliadas (`src/assets/alas.svg`). Los textos no quedan encima de ellas: el subtítulo va en dos líneas y, con el texto agrandado en un teléfono, las alas se ocultan.
- **Bienvenida.** En el paso 2 la cinta se cierra en un círculo alrededor del modelo (`src/assets/cinta-circular.svg`), y en el paso 3 los tres registros se apoyan en ella.
- **Recuadros de medidas.** En teléfonos de menos de 360 px pasan de tres a dos columnas: los valores de tres cifras, como 171,5, se salían del recuadro (también ocurría con Inter).

| Combinación | Razón | Texto normal (4.5:1) | Texto grande / UI (3:1) |
|---|---:|:---:|:---:|
| `#00411E` texto sobre `#F5F8F4` fondo | 11.05 | ✅ | ✅ |
| `#00411E` texto sobre `#DEEFE0` Verde suave | 9.88 | ✅ | ✅ |
| `#00411E` texto sobre `#FFD953` Amarillo | 8.62 | ✅ | ✅ |
| `#005A2A` Verde sobre blanco, o blanco sobre Verde | 8.41 | ✅ | ✅ |
| `#005A2A` Verde sobre `#DEEFE0` Verde suave | 7.02 | ✅ | ✅ |
| `#536458` Pizarra sobre blanco | 6.30 | ✅ | ✅ |
| `#536458` Pizarra sobre `#F5F8F4` fondo | 5.89 | ✅ | ✅ |
| `#536458` Pizarra sobre `#DEEFE0` Verde suave | 5.26 | ✅ | ✅ |
| `#8A968D` borde de campos sobre blanco | 3.08 | no se usa en texto | ✅ |
| `#FFD953` Amarillo sobre blanco | 1.37 | ❌ | ❌ |

**Limitaciones.** Las pruebas se hicieron en un entorno virtual con Chrome sin interfaz; falta ver los colores y la cinta en un teléfono real.

### 2026-12-28 — Avatar según las medidas (v0.5.0)

El avatar toma la forma de las medidas registradas. Plan aprobado por el autor antes de implementarlo; se trabajó en la rama `feat/avatar-medidas`. Sigue siendo una representación aproximada: el método no se ha validado con personas.

**Método** (`src/modules/avatarFit.js`, que no depende de Three.js ni de la interfaz). No hay una tabla de coeficientes. La app mide la malla del avatar con una cinta virtual y busca las influencias de los *morph targets* con las que esos contornos coinciden con los centímetros registrados.

- **Cinta virtual.** La malla base se corta con un plano a la altura en que la app pide medirse: pecho a 1,21 m, cintura a 1,04 m, cadera a 0,85 m y muslo a 0,68 m, en un cuerpo de 1,66 m. El brazo se corta a 1,23 m, perpendicular a su eje. Los puntos del corte quedan sobre las aristas de la malla y se mueven con los *morph targets*, así que solo se corta una vez. El contorno es el perímetro de la envolvente convexa, porque una cinta tensa pasa por encima de los huecos.
- **Estatura.** Fija directamente `height_plus` o `height_minus`.
- **Contornos.** Cada uno mueve solo las *shape keys* de su zona. Se ajustan todos a la vez por mínimos cuadrados (Levenberg-Marquardt), con una tolerancia de 0,1 cm, influencias entre 0 y 1 y nunca las dos de un par.
- **Peso.** Orienta el volumen general, y solo si está registrado: volumen de la malla × 1 kg/L, con una tolerancia de 5 kg. Si contradice a los contornos, mandan los contornos. La densidad es un valor redondeado, no una medición: la real cambia con la respiración y la composición corporal. Como referencia, una estimación con escáner 3D de una sola persona da 1,01 kg/L (<https://arxiv.org/pdf/1805.05330>).
- **Zona sin medida.** Queda como en el modelo base o, si hay peso, sigue el volumen general. También acompaña un poco a sus vecinas para que la superficie sea continua: con solo la cintura en 95 cm, el pecho sube 2,6 cm y la cadera 2,3 cm.
- **Medida fuera del modelo.** La zona se queda en su límite y las demás se ajustan sin ella. Con 150 kg, cintura de 175 cm y cadera de 170 cm, la figura muestra 139,9 y 147,4 cm, y el pecho, el brazo y el muslo siguen coincidiendo. Mi cuerpo avisa cuando la diferencia pasa de 0,5 cm y dice qué se registró y qué muestra la figura.

**Modelo v0.3.0.** Con la v0.2.0, una cintura de 112 cm se quedaba en unos 105 cm. Se amplió el alcance de las 14 *shape keys* sin cambiar sus nombres, la forma base ni las colecciones originales de Blender, y con una copia previa de los archivos. **Los porcentajes de las notas de la v0.2.0 no se deben citar:** eran parámetros del script, y la malla cambiaba menos (la cintura crecía un 12 %, no un 30 %). Alcance medido en la malla, con la *shape key* de la zona en 1:

| Medida (cm) | Modelo base | v0.2.0 | v0.3.0 | v0.3.0, con la de peso también en 1 |
|---|---:|---:|---:|---:|
| Pecho | 96,4 | 90,0–104,6 | 78,6–123,8 | 66,1–158,7 |
| Cintura | 72,7 | 67,1–81,1 | 56,5–110,3 | 40,9–157,0 |
| Cadera | 92,4 | 85,7–100,8 | 75,8–123,0 | 63,2–158,1 |
| Brazo | 30,3 | 27,3–35,6 | 21,9–44,7 | 17,6–57,2 |
| Muslo | 51,0 | 46,0–58,4 | 40,9–69,6 | 34,2–88,1 |
| Estatura | 166,5 | 145,5–187,5 | 130,1–202,9 | |

Por eso el alcance depende de si hay un peso registrado: una cintura de 125 cm sola se queda en 110,3 cm, y con 100 kg se ajusta.

**Diferencia entre la figura y las medidas escritas.** Siete cuerpos sintéticos, de 48 a 112 kg y de 152 a 180 cm, con las siete medidas. `npm test` corta la malla ya deformada del GLB publicado con un cálculo distinto del que guía el ajuste (fórmula de Cauchy: perímetro = π × ancho medio):

| Medida | Diferencia media (cm) | Diferencia mayor (cm) |
|---|---:|---:|
| Estatura | < 0,01 | < 0,01 |
| Pecho | 0,06 | 0,09 |
| Cintura | < 0,01 | < 0,01 |
| Cadera | 0,02 | 0,03 |
| Brazo | 0,01 | 0,03 |
| Muslo | < 0,01 | < 0,01 |

**Esta tabla no mide el parecido con una persona.** Solo dice que la figura tiene los contornos que se escribieron; no se ha comparado con ningún cuerpo real. El peso que corresponde al volumen de esas figuras quedó a 7,2 kg o menos del inventado.

**En la app**

- **Mi cuerpo.** El visor espera a tener el modelo y las medidas, para no mostrar el cuerpo genérico como si fuera el de la persona. Usa el último valor de cada medida (`latestValues`). La insignia dice "Representación aproximada" o "Modelo base genérico", y la tarjeta "Qué refleja tu avatar" nombra las medidas usadas, las zonas sin medir y las que el modelo no alcanza, y explica el método en "Cómo se ajusta".
- **Inicio.** Si hay registros, la tarjeta muestra una imagen del avatar de la persona con la cinta en su cintura (`avatarPortrait.js`): un solo fotograma con el mismo modelo, luces y cámara que el visor, después del cual se libera el contexto WebGL. Sin registros sigue la imagen del modelo base, y Three.js y el GLB no se descargan. La imagen vive en memoria (`src/state/avatarPortrait.js`) y se borra con los datos del dispositivo; no se escribe en `localStorage` ni en IndexedDB.
- **Revisión de medidas.** Avisa de que el avatar es aproximado, y al guardar ofrece "Ver mi avatar".
- **Fallos.** Sin WebGL o sin el GLB, Inicio conserva la imagen del modelo base y dice que no se pudo dibujar el avatar; Mi cuerpo muestra el aviso y, si falló la descarga, el botón Reintentar. Si no se pueden leer los registros, el visor muestra el modelo base y lo dice.

**Registros y versiones.** El esquema no cambia. La forma del avatar no se guarda: se calcula cada vez a partir del registro, con el modelo y el método de la versión instalada. Así, al comparar dos fechas (v0.6.0), las dos figuras usarán siempre el mismo modelo. La versión de la app identifica a ambos: la v0.5.0 usa el modelo v0.3.0.

**Pruebas automáticas.** `npm test` usa el ejecutor de pruebas de Node.js, sin dependencias nuevas: cuerpos hechos de cilindros, con contornos y volumen conocidos, para la cinta y el ajuste; los textos del avatar; el último valor de cada medida, y el modelo publicado.

**Limitaciones**

- Cinco contornos, la estatura y el peso no determinan un cuerpo. Dos personas con las mismas medidas verán la misma figura. Se puede afirmar que la figura reproduce los contornos escritos; no que se parezca a la persona ni que muestre su composición corporal.
- El cuerpo base es una mezcla neutra, simétrica y con una sola proporción entre tronco y piernas. El reparto de cada *shape key* es una decisión de modelado, no un dato antropométrico.
- La cinta se coloca a una altura fija del modelo, que solo cambia con la estatura.
- Las pruebas de pantalla se hicieron con Edge sin interfaz. Falta medir el rendimiento y probar los gestos en un teléfono.

### 2026-12-29 — Gráfica y comparación de dos fechas (v0.6.0)

Progreso dibuja la evolución de cada medida y compara dos registros con sus avatares (sección 5.2 de la guía). Es la segunda etapa del plan aprobado por el autor; se trabajó en la rama `feat/grafica-y-comparacion`.

**Evolución**

- **Chart.js 4.6.3** (MIT), prevista en la guía. Se importan solo las piezas de una gráfica de líneas (163 kB minificados, 58 kB con gzip) y se descargan cuando hay dos valores que dibujar: sin registros no se descargan.
- **Qué se dibuja.** Un punto por cada registro que tiene esa medida dentro del periodo. Las líneas son rectas y solo unen los puntos: no hay curvas suavizadas, tendencia ni predicción, y los días sin registro no se rellenan. Con más de 20 valores va la línea sola, porque los puntos la tapaban.
- **Eje de fechas.** Es lineal, en días, así que la distancia entre dos puntos es el tiempo real entre ellos. Usa números de día en lugar del eje de tiempo de Chart.js, que obliga a instalar además un adaptador de fechas. En Semana, Mes y Trimestre llega hasta hoy, para que un valor antiguo no parezca reciente.
- **La cinta métrica es ese eje**, como en el estado vacío: cada fecha escrita cae en una marca larga.
- **Eje de valores.** No empieza en cero, porque los cambios de un cuerpo no se verían, pero abarca al menos 5 kg o 5 cm para que unas décimas no parezcan un cambio grande.
- **Lectura.** Al tocar la gráfica o pasar el ratón se lee el día más cercano, con todos los valores de ese día.
- **Cambio.** Es el último valor menos el primero del periodo, con su signo. Ni la gráfica ni las cifras usan colores que califiquen un cambio como bueno o malo.
- **Con menos de dos valores** no hay gráfica ni cambio. El mensaje dice cuántos registros hay en el periodo y si en todo el historial hay más.
- **Accesibilidad.** Un lector de pantalla no lee un *canvas*, así que los mismos valores están en una tabla desplegable y al cambiar de medida o de periodo se anuncia un resumen. Las letras de la gráfica crecen con el texto del navegador hasta el 150 %, porque más grandes las fechas se chocan en un teléfono; la tabla crece por completo.
- **Línea de tiempo.** La guía la pide para esta versión. La cubren el eje de fechas y Historial, ordenado por fecha; no hay una pantalla aparte.

**Comparar**

- **Fechas.** Se eligen entre los registros guardados y empieza con el más antiguo y el más reciente. La primera siempre es anterior a la segunda, para que el cambio se lea siempre en el mismo sentido. Si una elección rompe ese orden, la otra fecha pasa al registro más cercano que lo cumple y la pantalla lo dice. Los registros de un mismo día se numeran.
- **Qué da forma a los avatares.** Solo lo que se midió en las dos fechas. Una zona medida una sola vez se vería distinta solo porque a la otra figura le falta el dato, como si el cuerpo hubiera cambiado. La pantalla nombra las medidas usadas y dice cómo queda el resto de la figura.
- **Estatura.** Es la excepción, porque en una persona adulta casi no cambia. Si falta en alguna de las fechas, las dos figuras usan la misma: la más reciente de esas dos fechas o, si ninguna la tiene, la más reciente del historial. La pantalla dice de qué día es, y la tabla no la presenta como medida ese día.
- **Una sola cámara.** Las dos figuras se dibujan con el mismo modelo, la misma cámara, la misma escala y el mismo giro, en un *canvas* dividido en dos columnas. Basta un contexto WebGL, y los navegadores limitan cuántos puede haber abiertos. Cambiar una fecha conserva el giro y el zoom, y no altera el tamaño de la otra figura.
- **Tabla de cambios.** Muestra el valor de cada fecha y la diferencia. Si falta uno, dice "Sin registro" y no hay diferencia.
- **Sin nada en común.** Si las dos fechas no comparten ninguna medida además de la estatura, no se dibujan avatares y se explica por qué; la tabla sigue.
- **Solo registros reales.** No hay cuerpos hipotéticos ni predicciones. La pantalla avisa de que las figuras son aproximadas y de que un cambio de pocos centímetros casi no se nota en ellas.

**En el código.** Los cálculos están en `src/services/evolution.js`, `src/services/comparison.js` y `src/utils/chartScale.js`, sin interfaz. `src/modules/charts.js` es el único archivo que importa Chart.js. `src/components/avatarViewer.js` es el visor que comparten Mi cuerpo y Comparar, y `avatar3d.js` acepta las medidas de una o de varias figuras. El esquema de los registros no cambia y no se guarda nada nuevo.

**Limitaciones**

- Falta probar en un teléfono la lectura de la gráfica con el dedo y la fluidez de los dos avatares. Tampoco se ha probado con un lector de pantalla real ni en Firefox o Safari.
- El avatar de una fecha en Comparar puede no ser igual al de Mi cuerpo, que combina el último valor de cada medida.
- Dos figuras parecidas no significan que el cuerpo no haya cambiado: el modelo solo conoce la estatura, el peso y cinco contornos.

## Registro de pruebas

Pruebas automatizadas ad hoc con Microsoft Edge en modo *headless*, controlado mediante Chrome DevTools Protocol, sobre el build de producción (`npm run preview`). Desde el 2026-12-14 las pruebas se hacen en un entorno virtual (Linux) con Chrome *headless*. Los scripts de prueba de pantalla no forman parte del repositorio. Las pruebas automáticas, del avatar desde la v0.5.0 y de la evolución y la comparación desde la v0.6.0, están en `tests/` y se ejecutan con `npm test`.

| Fecha | Prueba | Resultado |
|---|---|---|
| 2026-12-07 | `npm run build` y `npm run dev` con la plantilla inicial | ✅ |
| 2026-12-07 | Navegación por las 5 rutas: título, `h1` y pestaña activa | ✅ |
| 2026-12-07 | Atrás / adelante del navegador | ✅ |
| 2026-12-07 | Ruta inválida y subruta inexistente → "Página no encontrada" sin pestaña activa | ✅ (la subruta marcaba "Progreso" activa; corregido) |
| 2026-12-07 | Teclado: Tab muestra "Saltar al contenido" y Enter enfoca `<main>` | ✅ |
| 2026-12-07 | Anchos de 320, 390, 430 y 1280 px: sin desbordamiento horizontal ni contenido tapado por la barra | ✅ |
| 2026-12-07 | Texto al 200 % (navegación) | ✅ tras corregir el desbordamiento del título y de la barra |
| 2026-12-08 | Inicio: cada acceso rápido lleva a su vista y las áreas táctiles miden ≥ 48 px | ✅ |
| 2026-12-08 | Inicio: los valores ausentes se muestran como "Sin registro" y nunca como 0 | ✅ |
| 2026-12-08 | Inicio con texto al 200 % | ✅ tras corregir el desbordamiento de las cuadrículas |
| 2026-12-08 | Errores de consola en todas las pruebas | ✅ ninguno |
| 2026-12-08 | Instalación limpia (`npm ci`) | ⚠️ El primer intento falló con `EPERM` al borrar un binario de `node_modules`; el segundo funcionó (ver abajo) |
| 2026-12-08 | Verificación final: `npm run build`, `npm run dev`, `npm run preview`, licencias servidas en `/licenses/` y repetición de todas las pruebas anteriores | ✅ |
| 2026-12-08 | Galería: contraste ≥ 4.5:1 en todo el texto, áreas táctiles ≥ 44 px | ✅ |
| 2026-12-08 | `parseDecimal`: "72,5" y "72.5" → 72.5; "abc", vacío y "1.234,5" → no válido, con `aria-invalid` | ✅ |
| 2026-12-08 | Pestañas con teclado (flechas, Inicio, Fin) y limpieza de *listeners* al salir de la vista | ✅ |
| 2026-12-08 | Chips con barra espaciadora y foco visible; opción deshabilitada no seleccionable; estado de carga del botón | ✅ |
| 2026-12-08 | Galería a 320, 390 y 1280 px y con texto al 200 % | ✅ tras corregir desbordes de botones, avisos y pestañas a 320 px con texto al 200 % |
| 2026-12-08 | La galería no aparece en `dist/` | ✅ |
| 2026-12-08 | Tras mover el proyecto a `E:\`: `git status`, historial y `npm run build` | ✅ |
| 2026-12-08 | Primer inicio sin datos guardados: la ruta vacía, una sección y una ruta inválida redirigen a `#/onboarding/1`; barra inferior oculta | ✅ |
| 2026-12-08 | Bienvenida: Siguiente, Omitir, Empezar, "Paso N de 3", foco en el `h1`, Atrás / adelante del navegador | ✅ |
| 2026-12-08 | Entrada: cuentas deshabilitadas con descripción; "Explorar sin cuenta" guarda solo `onboardingCompleted` y abre Inicio con la barra visible | ✅ |
| 2026-12-08 | Perfil local: alias vacío, solo espacios y de 41 caracteres → error con `aria-invalid` y foco; el error se limpia al escribir; al continuar el alias no queda guardado en ninguna parte | ✅ |
| 2026-12-08 | Perfil: ver la bienvenida de nuevo; borrar cancelado no cambia nada; borrar confirmado vacía el almacenamiento; un solo *listener* tras entrar y salir varias veces | ✅ |
| 2026-12-08 | Pantallas nuevas, Perfil e Inicio a 320, 390, 430 y 1280 px con texto al 100 % y 200 %: sin desbordamiento horizontal, áreas táctiles ≥ 44 px, pie de la bienvenida abajo | ✅ tras corregir el estado vacío de Perfil a 320 px con texto al 200 % (3 px de desborde) |
| 2026-12-08 | Errores de consola durante todo el flujo | ✅ ninguno |
| 2026-12-08 | Validación de medidas y fechas en Node.js: vacío, coma y punto, dos decimales, letras, negativos, límites exactos, fuera de rango, fecha futura, 31 de febrero y 29 de febrero en año bisiesto | ✅ tras corregir que se aceptaba el 31 de febrero |
| 2026-12-08 | Formulario: grupos por región, 7 medidas con su unidad en la etiqueta accesible, teclado decimal, campos vacíos, "Anterior: sin registro", guías cerradas que se abren, fecha de hoy con máximo hoy | ✅ |
| 2026-12-08 | Validación en pantalla: sin medidas, dos decimales, estatura en metros, letras, fecha futura; foco en el primer error, aviso con `role="alert"`, el error se limpia al corregir y no aparecen errores nuevos al escribir | ✅ tras dar prioridad al mensaje de rango |
| 2026-12-08 | Revisión: fecha en español sin desfase, solo las medidas tomadas con coma decimal, lista de medidas sin tomar; Editar conserva lo escrito; Atrás del navegador | ✅ |
| 2026-12-08 | Confirmación: dice que no se guardó, foco en el `h1`, `role="status"`; tras confirmar, cancelar o recargar, el borrador desaparece y `localStorage` solo contiene la preferencia de bienvenida | ✅ |
| 2026-12-08 | Perfil local → medidas iniciales → revisión con alias y aviso de representación pendiente → Inicio; Atrás conserva el alias; Omitir por ahora; el alias se descarta al terminar | ✅ |
| 2026-12-08 | Un solo envío del formulario tras entrar y salir varias veces | ✅ |
| 2026-12-08 | Formulario (con guías abiertas y errores) y revisiones a 320, 390, 430 y 1280 px con texto al 100 % y 200 %: sin desbordamiento, áreas táctiles ≥ 44 px, nada tapado por la barra inferior | ✅ |
| 2026-12-08 | Repetición de las pruebas del paso 2 (regresión) | ✅ |
| 2026-12-08 | Mi cuerpo: pestaña inicial según la ruta, "Mi cuerpo" activo en ambas rutas, marcador 3D sin *canvas*, aviso de representación aproximada, 7 medidas "Sin registro", enlace a Registrar medidas, "Ver en RA" desde Inicio | ✅ |
| 2026-12-08 | Pestañas 3D / RA con teclado (flechas, Fin) y un solo cambio por clic tras entrar varias veces | ✅ |
| 2026-12-08 | Comprobación de RA con el WebXR real de Edge de escritorio (resultado: no compatible) y con `navigator.xr` simulado: compatible, no compatible, sin WebXR, error y sin HTTPS; ningún mensaje dice que la RA funcione | ✅ |
| 2026-12-08 | Un resultado tardío de WebXR no escribe en otra vista tras navegar | ✅ |
| 2026-12-08 | Mi cuerpo (3D y RA) a 320, 390, 430 y 1280 px con texto al 100 % y 200 %: sin desbordamiento, áreas táctiles ≥ 44 px, nada tapado por la barra. Con texto al 200 % a 320 px, "Realidad aumentada" se corta a mitad de palabra en su pestaña | ✅ |
| 2026-12-08 | Repetición de las pruebas de los pasos 2 y 3 (regresión) | ✅ |
| 2026-12-08 | Progreso: Mes y Peso por defecto, 7 medidas como radios con leyendas; al cambiar medida y periodo (ratón y teclado) se actualizan título, periodo y mensaje; el foco se queda en el radio; todo sigue en "Sin registro"; no hay *canvas* ni SVG de datos | ✅ |
| 2026-12-08 | Historial vacío con enlace a Registrar medidas; Comparar con selectores deshabilitados, razón asociada, solo "Sin registros" y aviso sin cuerpos hipotéticos; texto del selector deshabilitado con contraste ≈ 5,8:1 | ✅ |
| 2026-12-08 | Un solo repintado por cambio tras entrar y salir varias veces | ✅ |
| 2026-12-08 | Las tres pestañas a 320, 390, 430 y 1280 px con texto al 100 % y 200 %: sin desbordamiento, áreas táctiles ≥ 44 px, nada tapado por la barra | ✅ |
| 2026-12-08 | Repetición de las pruebas de los pasos 2, 3 y 4 (regresión) | ✅ |
| 2026-12-08 | Entrenamiento: tres pestañas (también con teclado), buscador deshabilitado con etiqueta y razón, sin cifras ni ejercicios, sin recursos de Gym visual, "Crear rutina" deshabilitado con razón, historial vacío | ✅ |
| 2026-12-08 | Perfil: seis secciones, sin el aviso genérico, IDs únicos, unidades métricas con imperial no seleccionable y su razón, "Configurar perfil local", licencias servidas (200, texto plano), borrado de datos y un solo *listener* | ✅ |
| 2026-12-08 | Entrenamiento (tres pestañas) y Perfil a 320, 390, 430 y 1280 px con texto al 100 % y 200 %: sin desbordamiento, áreas táctiles ≥ 44 px, nada tapado por la barra | ✅ tras convertir los enlaces de licencias en botones de texto (la regresión del paso 2 los detectó) |
| 2026-12-08 | Repetición de las pruebas de los pasos 2 a 5 (regresión) | ✅ |
| 2026-12-08 | `npm ci` en `E:\` | ⚠️ Falló con `EPERM` por un servidor de Vite abierto; tras cerrarlo, ✅ sin vulnerabilidades (`npm audit`) y con las versiones del lockfile |
| 2026-12-08 | Aceptación en `npm run dev`: primer inicio, 5 secciones con pestaña activa y título, atrás / adelante, 3 rutas inválidas, atajos de Inicio, "Saltar al contenido" con teclado, nombre accesible en todos los controles de 9 pantallas, resumen sin valores, sin peticiones a terceros, galería disponible, licencias servidas, sin errores de consola | ✅ 27/27 |
| 2026-12-08 | Aceptación en el build de producción (`npm run preview`), con la galería ausente de `dist/` | ✅ 27/27 |
| 2026-12-08 | Repetición en producción de todas las pruebas de los pasos 2 a 6 | ✅ 154/154 |
| 2026-12-08 | Búsqueda de credenciales, archivos sensibles y medidas fijas en los archivos versionados | ✅ ninguno |
| 2026-12-08 | Compilación con `BASE_PATH=/MetamorphAR/`: HTML, JS, CSS, fuentes y favicon bajo `/MetamorphAR/`; la compilación local sigue en `/` | ✅ (en Git Bash, tras desactivar la conversión de rutas) |
| 2026-12-08 | Aceptación (27) y pruebas de los pasos 2 a 6 (154) sobre esa compilación servida en `http://localhost:4173/MetamorphAR/`, incluidos los enlaces a las licencias | ✅ 181/181 |
| 2026-12-14 | Acabado visual (Chrome headless en un entorno virtual; pendiente repetir en Edge de escritorio): `vite build` correcto; 9 pantallas a 320, 390 y 1280 px sin desbordamiento horizontal ni errores de consola | ✅ |
| 2026-12-14 | Acabado visual: 9 pantallas a 320 px con texto al 200 %, sin desbordamiento; controles visibles ≥ 44 px (los únicos menores son radios ocultos cuya etiqueta es el área táctil) | ✅ |
| 2026-12-14 | Foco visible con teclado en el nuevo color turquesa | ✅ |
| 2026-12-14 | Logotipo: build con `BASE_PATH=/MetamorphAR/`; favicon y logo del splash reescritos a `/MetamorphAR/...` y los tres SVG copiados a `dist/brand/`. Splash (sin JavaScript), entrada y bienvenida a 390 px sin peticiones fallidas | ✅ (Chrome headless en un entorno virtual) |
| 2026-12-14 | v0.3.0 (Chrome headless en un entorno virtual, sobre `vite preview`; pendiente repetir en Edge de escritorio): `vite build` correcto | ✅ |
| 2026-12-14 | Guardar: registro con forma del esquema v1, valores en kg/cm, ausentes en `null` (no 0); `localStorage` solo con la preferencia de bienvenida; confirmación con foco en el `h1` y `role="status"` | ✅ |
| 2026-12-14 | Tras recargar: Inicio y Mi cuerpo muestran el último valor de cada medida, con la fecha cuando viene de un registro anterior; "Sin registro" en las no medidas | ✅ |
| 2026-12-14 | Formulario: "Anterior" muestra el valor previo con su fecha o "sin registro"; en edición excluye el propio registro | ✅ |
| 2026-12-14 | Evolución: primer y último valor y cambio (−0,7 kg) con dos registros; mensaje sin cambio con uno; mensaje sin registros en la semana | ✅ |
| 2026-12-14 | Historial: orden por fecha, medidas sin tomar, editar (precarga, "Editar" desde la revisión conserva lo escrito, mismo número de registros, `updatedAt` nuevo), id inexistente → estado vacío, edición abandonada no afecta a un registro nuevo | ✅ |
| 2026-12-14 | Borrar: cancelar no cambia nada; confirmar borra solo ese registro, se anuncia y el foco va al título; un solo diálogo por clic tras entrar y salir varias veces | ✅ |
| 2026-12-14 | Perfil: borrar todo elimina la base de datos y `localStorage` y lleva a la bienvenida; el flujo inicial guarda el primer registro y no guarda el alias | ✅ |
| 2026-12-14 | IndexedDB no disponible (simulado): Inicio y el formulario lo indican; al confirmar, aviso `role="alert"`, botón reactivado y borrador conservado | ✅ |
| 2026-12-14 | Inicio, Mi cuerpo, Progreso (Evolución e Historial), formulario y Perfil con datos a 320, 390 y 1280 px con texto al 100 % y 200 %: sin desbordamiento horizontal; sin errores de consola inesperados | ✅ 54/54 comprobaciones |
| 2026-12-14 | v0.4.0 (Chrome headless con WebGL por software en un entorno virtual, sobre `vite preview`; pendiente repetir en Edge de escritorio y en un teléfono): `vite build` correcto; el fragmento de Three.js (167 kB gzip) se separa del principal | ✅ |
| 2026-12-14 | Modelo optimizado frente al original: 14 *morph targets* con sus nombres; error ≤ 0,5 mm en la malla y ≤ 0,03 mm en los desplazamientos | ✅ |
| 2026-12-14 | Inicio no descarga Three.js ni el GLB; Mi cuerpo carga el modelo una sola vez, habilita los botones y anuncia "Modelo 3D cargado." | ✅ |
| 2026-12-14 | Frente, Lado y Espalda producen vistas distintas; Acercar y Alejar respetan los límites; Restablecer vuelve al encuadre inicial; arrastrar con el ratón gira y la rueda acerca | ✅ |
| 2026-12-14 | 21 ciclos de entrar y salir de Mi cuerpo: un solo *canvas*, ninguno al salir; salir durante la carga no deja *canvas* | ✅ |
| 2026-12-14 | `#/mi-cuerpo/ra`: el visor no arranca ni descarga el GLB hasta abrir la pestaña 3D | ✅ |
| 2026-12-14 | Fallo de descarga del GLB (simulado): aviso de error y Reintentar; al reintentar carga el modelo y el botón se oculta | ✅ |
| 2026-12-14 | Sin WebGL (`--disable-3d-apis`): aviso, botones deshabilitados, instrucciones ocultas y Three.js sin descargar | ✅ |
| 2026-12-14 | `prefers-reduced-motion`: el cambio de vista es inmediato | ✅ |
| 2026-12-14 | Mi cuerpo a 320, 390, 430 y 1280 px y con texto al 200 %: sin desbordamiento horizontal ni errores de consola (salvo avisos de rendimiento del propio WebGL por software al capturar pantalla) | ✅ |
| 2026-12-14 | Compilación con `BASE_PATH=/MetamorphAR/`: el GLB y el fragmento de Three.js se piden bajo `/MetamorphAR/` y el modelo carga | ✅ |
| 2026-12-14 | `npm run dev`: el visor carga y la galería `#/dev/componentes` sigue funcionando | ✅ |
| 2026-12-14 | Perfil: los cuatro enlaces de licencias (Inter, Manrope, Three.js, meshoptimizer) responden 200; Inicio muestra el nuevo texto del avatar | ✅ (34/34 comprobaciones automáticas del visor en total) |
| 2026-12-20 | Visor 3D: los pies del modelo apoyan en el disco y el cuerpo queda dentro de las esquinas del visor a 390 y 1280 px; en Node.js, la caja precisa del GLB empieza en y = 0 y la aproximada en −0,21 m | ✅ |
| 2026-12-20 | Servidor de desarrollo con datos sintéticos: Inicio, Mi cuerpo, Progreso (evolución e historial), Entrenamiento, Perfil, formulario de medidas, entrada y los tres pasos de la bienvenida a 320, 390, 430 y 1280 px, y a 320 y 390 px con texto al 200 % (66 capturas): sin desbordamiento horizontal ni errores de consola | ✅ tras limitar el ancho de la cinta del encabezado, que desbordaba Progreso a 390 px con texto al 200 % |
| 2026-12-20 | Bienvenida a 320 × 640, 360 × 640, 375 × 667, 390 × 844, 430 × 932 y 1280 × 800 px: cada paso cabe sin desplazar | ✅ tras encoger la ilustración en pantallas bajas (desplazaba 23 px a 320 × 640); a 320 × 568 desplaza unos 40 px |
| 2026-12-20 | Contraste del texto sobre las facetas (Inicio y entrada, 320 a 1280 px, texto al 100 % y al 200 %), medido en los píxeles del fondo con el texto oculto | ✅ mínimo 4.93:1 |
| 2026-12-20 | Movimiento: la cinta se dibuja en la primera visita a Inicio y aparece ya dibujada en la segunda; las vistas no conservan transformaciones al terminar de entrar; con `prefers-reduced-motion` la cinta está completa desde el principio y las entradas de vista y las transiciones de los botones son inmediatas | ✅ |
| 2026-12-20 | Teclado: el acceso "Registrar medidas", con fondo Turquesa profundo, muestra el foco visible | ✅ |
| 2026-12-20 | Inicio no descarga Three.js ni el GLB (solo la imagen WebP del modelo) | ✅ |
| 2026-12-20 | `npm run build` y compilación con `BASE_PATH=/MetamorphAR/`: la imagen del modelo se publica con *hash* bajo `/MetamorphAR/assets/`, las facetas van incrustadas en el CSS, y Inicio, la entrada, la bienvenida y Mi cuerpo cargan sin errores con `vite preview` bajo `/MetamorphAR/` | ✅ |
| 2026-12-20 | Detector automático de antipatrones de diseño (skill *impeccable*) sobre los archivos cambiados | ✅ sin hallazgos |
| 2026-12-28 | Marca Silhouette: bienvenida, entrada, Inicio, Mi cuerpo (3D y RA), Progreso, formulario de medidas, Entrenamiento y Perfil a 320, 390, 430, 768 y 1280 px, y a 390 px con texto al 200 %; Inicio, Mi cuerpo, Progreso y entrada también a 320 y 1280 px con texto al 200 %: sin desbordamiento horizontal ni errores de consola | ✅ |
| 2026-12-28 | Recorrido con datos sintéticos a 320, 390 y 1280 px: bienvenida → entrada → dos registros → Inicio, evolución e historial; el visor 3D carga y cambia de vista; las tres licencias enlazadas en Perfil responden 200; solo hay peticiones al propio servidor | ✅ tras pasar los recuadros de medidas a dos columnas a 320 px |
| 2026-12-28 | Un registro guardado con la versión anterior sigue en Historial al abrir la nueva en el mismo navegador, y la bienvenida no vuelve a aparecer | ✅ |
| 2026-12-28 | Compilación con `BASE_PATH=/MetamorphAR/`: el recorrido completo funciona bajo `/MetamorphAR/`, con logotipos, licencias y modelo 3D | ✅ |
| 2026-12-28 | Portada de Inicio de 320 a 600 px con texto de 16 a 32 px (25 combinaciones): ningún texto queda sobre las alas | ✅ |
| 2026-12-28 | Bienvenida a 320 × 640, 360 × 640, 375 × 667, 390 × 844 y 1280 × 800 px: cada paso cabe sin desplazar | ✅ a 320 × 568 desplaza 42 px, como antes |
| 2026-12-28 | Teclado: foco visible en "Registrar medidas", "Ver en 3D" y la barra inferior. Animación de la cinta en el paso 1. `npm run dev`: la galería `#/dev/componentes` funciona | ✅ |
| 2026-12-28 | v0.5.0, `npm test` con Node.js 26.14.0: cinta virtual, ajuste, textos, último valor de cada medida y modelo publicado | ✅ 22/22. Con el GLB de la v0.2.0, la prueba del modelo falla, como debe: un brazo de 25 cm se queda en 26,8 |
| 2026-12-28 | Archivo de Blender: mallas, objetos, colecciones, materiales y forma `Basis` iguales antes y después de regenerar las *shape keys*, con los mismos nombres; copia previa comprobada byte a byte | ✅ |
| 2026-12-28 | Tiempo de cálculo en un equipo de escritorio: preparar la malla, de 21 a 34 ms; ajustar los siete cuerpos sintéticos, de 22 a 82 ms cada uno | Medido; falta en un teléfono |
| 2026-12-28 | Con la tarjeta gráfica del equipo en lugar de WebGL por software: Inicio muestra el avatar en 1,5 s y Mi cuerpo en 1,0 s; al girarlo, un fotograma cada 8,3 ms (mediana) y 16,8 ms como máximo; sin errores | ✅ falta en un teléfono |
| 2026-12-28 | Pantallas de la v0.5.0 (Edge sin interfaz, WebGL por software, `vite preview`, datos sintéticos): Inicio y Mi cuerpo a 320, 390, 430 y 1280 px y a 390 px con texto al 200 %, sin registros, con las siete medidas y con medidas parciales o fuera del modelo: sin desbordamiento horizontal ni errores de consola | ✅ 15/15, tras corregir que el atributo `hidden` no ocultaba tarjetas ni insignias |
| 2026-12-28 | Revisión de medidas, "Medidas guardadas" y Comparar a 320, 390 y 1280 px y a 390 px con texto al 200 % | ✅ |
| 2026-12-28 | Sin registros, Inicio no descarga Three.js ni el GLB. Con registros, el avatar se dibuja una vez y se reutiliza al volver, y el GLB se pide una sola vez. En `localStorage` solo está la preferencia de bienvenida | ✅ |
| 2026-12-28 | Recorrido: registrar, guardar y "Ver mi avatar"; editar la cintura cambia la imagen de Inicio; borrar los datos vuelve al modelo base | ✅ |
| 2026-12-28 | Sin WebGL, con el GLB sin responder (y luego Reintentar) y con IndexedDB bloqueada: Inicio conserva la imagen del modelo base, y Mi cuerpo explica qué pasó | ✅ |
| 2026-12-28 | 24 visitas alternas a Inicio y Mi cuerpo, con medidas distintas cada vez: sin contextos WebGL perdidos ni errores; salir mientras carga no deja *canvas* | ✅ |
| 2026-12-28 | Inicio no cambia de alto mientras dibuja el avatar; con `prefers-reduced-motion` no hay animaciones | ✅ tras fijar el alto de la vista previa, que saltaba 20 px |
| 2026-12-28 | Bienvenida, que reutiliza la imagen del modelo, a 320 × 640, 360 × 640, 375 × 667, 390 × 844, 430 × 932 y 1280 × 800 px: cada paso cabe sin desplazar | ✅ a 320 × 568 desplaza 42 px, como antes |
| 2026-12-28 | Compilación con `BASE_PATH=/MetamorphAR/` y `npm run dev`: Inicio y Mi cuerpo muestran el avatar, el GLB se pide bajo la ruta base y no hay peticiones a otros sitios; la galería `#/dev/componentes` funciona | ✅ |
| 2026-12-28 | v0.6.0, compilación con `BASE_PATH=/MetamorphAR/` y `npm run dev`: la gráfica y la comparación funcionan, las cinco licencias enlazadas en Perfil responden 200 y no hay peticiones a otros sitios | ✅ |
| 2026-12-28 | v0.6.0, con la tarjeta gráfica del equipo: la gráfica aparece en 0,2 s, los dos avatares en 0,9 s y al cambiar una fecha en 0,3 s; al girarlos, un fotograma cada 8,3 ms (mediana) y 8,8 ms como máximo | ✅ falta en un teléfono |
| 2026-12-28 | v0.6.0, Inicio y Mi cuerpo con el visor compartido, a 320 y 390 px y a 390 px con texto al 200 %: pantallas, descargas, recorrido de registrar, editar y borrar, fallos de carga, 24 visitas alternas y `prefers-reduced-motion` | ✅ sin cambios respecto a la v0.5.0 |
| 2026-12-29 | v0.6.0, `npm test`: valores de cada periodo, escalas de la gráfica, elección de las dos fechas, diferencias y forma de los avatares, además de las pruebas anteriores. `npm audit --omit=dev` | ✅ 49/49 y ninguna vulnerabilidad conocida |
| 2026-12-29 | Progreso (Edge sin interfaz, WebGL por software, `vite preview`, datos sintéticos) a 320, 390, 430 y 1280 px, a 844 × 390 px, y a 320 y 390 px con texto al 200 %; sin registros, con uno, con un historial y con los valores más largos: sin desbordamiento horizontal ni errores de consola, y áreas táctiles de 48 px o más | ✅ 28/28 |
| 2026-12-29 | Descargas: con uno o ningún registro no se piden ni Chart.js ni Three.js ni el GLB; Evolución pide solo Chart.js; Comparar pide el GLB una vez y usa un solo *canvas* | ✅ |
| 2026-12-29 | Gráfica: ocupa su lugar aunque se cree en una pestaña oculta, sigue el ancho de la pantalla y se lee con el ratón y con toques simulados, también con dos registros del mismo día | ✅ tras mostrar todos los valores del día, porque solo aparecía uno |
| 2026-12-29 | Comparar: empieza con la fecha más antigua y la más reciente; corrige y avisa si se cruzan; un botón gira los dos avatares; cambiar una fecha conserva giro, zoom y escala. Dos figuras de 150 y 180 cm miden 363 y 436 px, la misma proporción (0,833) | ✅ |
| 2026-12-29 | Fechas sin medidas en común, medidas fuera del modelo, registros del mismo día y borrado de registros hasta quedar uno: la gráfica y la comparación se actualizan y dicen qué falta | ✅ |
| 2026-12-29 | Sin WebGL, con el GLB sin responder (y luego Reintentar con otras fechas), con Chart.js sin responder y con IndexedDB ilegible: la pantalla explica qué pasó y las cifras siguen disponibles cuando se pueden leer | ✅ |
| 2026-12-29 | Teclado: orden de foco, flechas para cambiar de medida, tabla con Enter y fechas sin perder el foco. Tras 10 visitas, o al salir mientras carga, no quedan *canvas* | ✅ |

### Incidencia conocida: carpeta dentro de OneDrive

El proyecto está en una carpeta sincronizada con OneDrive. Durante `npm ci`, Windows impidió borrar `node_modules/@rolldown/.../rolldown-binding.win32-x64-msvc.node` (`EPERM`), probablemente porque OneDrive o el antivirus lo tenían abierto. Al reintentar funcionó. También se observó de forma intermitente, en el servidor de desarrollo y justo después de editar archivos, el error `Failed to fetch dynamically imported module`, que desapareció al repetir la prueba; probablemente se debe a que la sincronización activa el vigilante de cambios de Vite. Si se repite, conviene mover el proyecto a una carpeta fuera de OneDrive (por ejemplo `C:\dev\MetamorphAR`) y usar Git como respaldo.

### 2026-12-08 — Traslado del proyecto fuera de OneDrive

Por la incidencia anterior, el autor movió la carpeta del proyecto desde el Escritorio sincronizado con OneDrive a `E:\MetamorphAR`, en un disco que OneDrive no sincroniza. Se movió la carpeta completa, incluido el historial de Git (`.git`), por lo que no cambia ningún commit ni el contenido del repositorio: el proyecto no usa rutas absolutas y Vite resuelve todo de forma relativa a la carpeta.

Comprobado tras el traslado: `git status` sin cambios pendientes, historial intacto (6 commits en `main`) y `npm run build` correcto en la nueva ubicación con Node.js 26.14.0 y npm 11.21.3.

Consecuencias:

- OneDrive ya no hace copia de seguridad del proyecto. El respaldo queda a cargo de Git; mientras no haya un repositorio remoto, conviene copiar la carpeta (o un `git bundle`) a otro medio de vez en cuando.
- Los archivos del avatar 3D (Blender y GLB) siguen en OneDrive, fuera de este repositorio. Se incorporarán cuando el modelo entre en la app (v0.4.0).
- Queda por comprobar si desaparecen el `EPERM` de `npm ci` y el error intermitente de `Failed to fetch dynamically imported module`.

**No probado aún:** dispositivos móviles físicos, lectores de pantalla reales (NVDA, TalkBack), Safari/iOS, Firefox, y usabilidad con personas.
