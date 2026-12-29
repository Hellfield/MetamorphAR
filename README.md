# Silhouette

Aplicación móvil de seguimiento antropométrico: registro de medidas corporales y visualización de su evolución con modelos 3D deformables y realidad aumentada (RA). Prototipo evolutivo de un trabajo de grado.

> **Estado:** v0.6.0, prototipo web navegable que **guarda las medidas en el navegador del dispositivo** (IndexedDB): registrar, ver el historial, editar y borrar. Inicio, Mi cuerpo y Progreso muestran los valores guardados. Mi cuerpo muestra un **avatar 3D que toma la forma de esas medidas** y se puede girar, acercar y ver de frente, de lado y de espalda. Progreso dibuja la **evolución de cada medida** y **compara dos fechas**, con sus avatares lado a lado y sus diferencias. El avatar es una representación aproximada, sin validar con personas. Aún no tiene rutinas ni RA y no implementa autenticación. Las pantallas pendientes lo indican explícitamente; no se muestran datos inventados.

Silhouette no es una herramienta médica ni de diagnóstico, y no estima la composición corporal.

**Nombre anterior:** la app se llamaba MetamorphAR. Conservan ese nombre el repositorio, la dirección web, los archivos del modelo 3D y el almacenamiento local, para no romper enlaces ni dejar atrás los registros ya guardados.

**Versión web de prueba:** <https://hellfield.github.io/MetamorphAR/> (se publica automáticamente desde `main`).

## Requisitos

- Node.js `^20.19.0` o `>=22.12.0` (probado con Node.js 26.14.0 y npm 11.21.3)
- Git (probado con 2.56.1)

## Instalación y uso

```bash
npm install        # instala las dependencias
npm run dev        # servidor de desarrollo: http://localhost:5173
npm run build      # build de producción en dist/
npm run preview    # sirve dist/ localmente: http://localhost:4173
npm test           # pruebas de los cálculos y del avatar en Node.js, sin navegador
npm run model:build  # regenera el GLB optimizado del avatar (ver "Modelo 3D")
```

## Modelo 3D

El avatar se crea en Blender (fuera del repositorio) y se exporta a `modelos app/MetamorphAR_avatar_base.glb`, con 14 *shape keys* que en glTF se llaman *morph targets*. Git ignora esa carpeta salvo el script que genera las *shape keys* (`build_neutral_keys.py`) y sus notas (`MetamorphAR_avatar_base_NOTAS.md`).

`npm run model:build` usa gltfpack para cuantizar y comprimir ese GLB (3,6 MB → 293 KB) y lo guarda en `public/assets/models/metamorphar-avatar-base.glb`, que es el archivo que carga la app. Hay que ejecutarlo de nuevo cada vez que se reexporte el modelo desde Blender y, después, `npm test`, que mide el modelo publicado. El GLB comprimido usa `EXT_meshopt_compression`, así que para abrirlo en otro visor hace falta un cargador con el decodificador de meshopt.

### Cómo toma la forma de las medidas

La app mide la malla del avatar con una cinta virtual, a las alturas en que pide medirse, y busca las influencias de los *morph targets* con las que cada contorno coincide con los centímetros registrados. La estatura se fija directamente y el peso solo orienta el volumen general. Una zona sin medida queda como en el modelo base o, si hay peso, sigue ese volumen. Si una medida supera lo que el modelo puede mostrar, Mi cuerpo lo avisa.

Con siete cuerpos sintéticos, los contornos de la figura difieren 0,1 cm o menos de los escritos. Eso no mide el parecido con una persona: unas pocas medidas no determinan un cuerpo, y el avatar no se ha comparado con cuerpos reales. Método, alcance del modelo y límites en [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md), entrada "Avatar según las medidas (v0.5.0)".

## Publicación en GitHub Pages

Cada envío a `main` ejecuta el flujo [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml): instala con `npm ci`, compila con la ruta base `/MetamorphAR/` y publica `dist/` en GitHub Pages. También se puede lanzar a mano desde la pestaña *Actions* ("Run workflow"). Requiere, una sola vez, *Settings → Pages → Source: GitHub Actions*.

La ruta base solo se aplica en esa compilación (variable `BASE_PATH`, ver [`vite.config.js`](vite.config.js)); en local la app se sirve desde `/`. Para reproducir la compilación de Pages en tu equipo:

```bash
BASE_PATH=/MetamorphAR/ npm run build     # en Git Bash, antepón MSYS_NO_PATHCONV=1
BASE_PATH=/MetamorphAR/ npm run preview   # http://localhost:4173/MetamorphAR/
```

La página publicada es pública para cualquiera que tenga el enlace. La app no envía datos a ningún servidor: las medidas se guardan solo en el navegador de quien la usa.

## Alcance de esta iteración

| Incluido | Pendiente (próximas iteraciones o versiones) |
|---|---|
| Proyecto Vite sin frameworks de UI | Catálogo de ejercicios, rutinas y sesiones (v0.7.0) |
| Sistema de diseño: tokens, tipografía y componentes base | Población objetivo (edad) para ajustar los límites de validación |
| Router por hash y barra inferior con 5 secciones | Guardar el nombre o alias del perfil local |
| Pantalla de Inicio con el último valor guardado de peso, cintura y cadera, y accesos rápidos | Cuentas reales (por definir) |
| Estados "En desarrollo" y "Página no encontrada" | RA (v0.8.0) |
| Splash, bienvenida (3 pantallas) y entrada con perfil local o exploración, sin autenticación falsa | |
| Componentes de interacción: campos, chips, pestañas, avisos | |
| Formulario de medidas con guía para medirse, valor anterior, validación, revisión y confirmación; también como medidas iniciales del perfil local | |
| Persistencia local de medidas con IndexedDB y esquema versionado (v0.3.0): guardar, historial, editar y borrar | |
| Mi cuerpo: selector 3D / RA, comprobación real de compatibilidad con WebXR (sin iniciar la RA) y panel con las 7 medidas guardadas | Prueba de RA en un dispositivo compatible con ARCore (aplazada) |
| Visor 3D (v0.4.0) con Three.js: rotación, zoom, vistas de frente, lado y espalda, carga diferida y estados de carga, error y sin WebGL | Prueba del visor en un teléfono real |
| Avatar según las medidas (v0.5.0): forma ajustada a la estatura y los contornos guardados, avisos de zonas sin medir o fuera del modelo, e imagen del avatar en Inicio | Comparación del avatar con personas |
| Progreso (v0.6.0): Evolución, con una gráfica por medida y periodo; Historial (editar y borrar), y Comparar, con los avatares y las diferencias de dos fechas | Prueba de la gráfica y de la comparación en un teléfono real |
| Entrenamiento: pestañas Explorar, Mis rutinas e Historial con estados vacíos; sin ejercicios ni imágenes | Unidades imperiales, objetivo personal, recordatorios y exportación de datos |
| Perfil: perfil local, unidades (solo métrico), privacidad y permisos, borrado de todos los datos del dispositivo, funciones próximas y licencias | |

## Rutas

| Ruta | Vista |
|---|---|
| `#/inicio` | Inicio (ruta por defecto) |
| `#/mi-cuerpo` | Mi cuerpo, pestaña 3D (visor del avatar) |
| `#/mi-cuerpo/ra` | Mi cuerpo, pestaña de RA (compatibilidad; la RA aún no está implementada) |
| `#/progreso` | Progreso: evolución, historial y comparación; `?seccion=historial` abre el historial y `?seccion=comparar`, la comparación |
| `#/entrenamiento` | Entrenamiento: explorar, rutinas e historial (estados vacíos) |
| `#/perfil` | Perfil: preferencias, privacidad, datos del dispositivo y licencias |
| `#/medidas` | Registrar medidas: acción accesible desde Inicio, no es una pestaña |
| `#/medidas/revisar` | Revisar y guardar las medidas anotadas (nuevas o editadas) |
| `#/medidas/editar?id=…` | Editar un registro guardado (desde el historial) |
| `#/onboarding/1` … `#/onboarding/3` | Bienvenida (pantalla completa, sin barra inferior) |
| `#/entrada` | Elegir cómo empezar: perfil local o explorar sin cuenta (pantalla completa) |
| `#/perfil-local` | Configurar el perfil local; todavía no se guarda (pantalla completa) |
| `#/perfil-local/medidas`, `#/perfil-local/revisar` | Medidas iniciales y revisión del perfil local (pantalla completa) |

Mientras no se haya completado la bienvenida, cualquier ruta que no sea de bienvenida, entrada o perfil local lleva a `#/onboarding/1`. Una vez completada, cualquier ruta desconocida muestra "Página no encontrada".

En desarrollo (`npm run dev`) existe además `#/dev/componentes`, una galería con todos los componentes y sus estados para revisarlos a mano. No forma parte del build de producción.

## Estructura

```text
MetamorphAR/
├── index.html                 Documento base (lang="es")
├── vite.config.js             Ruta base (variable BASE_PATH para GitHub Pages)
├── .github/workflows/         Publicación automática en GitHub Pages
├── public/
│   ├── favicon.svg            Favicon (símbolo reducido sobre Verde)
│   ├── brand/                 Logotipo en SVG (vertical, horizontal e isotipo)
│   ├── assets/models/         GLB optimizado del avatar (npm run model:build)
│   └── licenses/              Licencias de la fuente y las librerías (se publican con el build)
├── modelos app/               Fuentes del avatar: solo el script de shape keys y sus notas están en git
├── docs/
│   ├── DEVELOPMENT.md         Decisiones técnicas y registro de pruebas
│   └── THIRD_PARTY_NOTICES.md Licencias de terceros
├── tests/                     Pruebas automáticas de los cálculos y del avatar (npm test)
└── src/
    ├── main.js                Punto de entrada: armazón y rutas
    ├── router.js              Router por hash
    ├── assets/                Imagen del modelo base y recursos gráficos de la marca (cinta métrica y alas)
    ├── components/            Navbar, encabezado, estados, tarjetas, formularios, chips, pestañas, avisos, iconos, visor del avatar, evolución y comparación
    ├── services/              IndexedDB (storage.js), registros de medidas, su evolución y comparación, preferencias de interfaz (localStorage) y validación de medidas
    ├── state/                 Datos temporales en memoria: borradores (formulario → revisión) e imagen del avatar
    ├── modules/               Módulos especializados (ajuste del avatar a las medidas, visor 3D con Three.js, gráfica con Chart.js, compatibilidad con WebXR)
    ├── utils/                 Utilidades (escape de HTML, fechas, escalas de la gráfica, URL, detección de WebGL)
    ├── views/                 Una vista por sección (+ galería de componentes, solo en desarrollo)
    └── styles/
        ├── variables.css      Tokens de diseño (colores, tipografía, espaciado…)
        ├── global.css         Reset, tipografía base, foco, movimiento reducido
        ├── components.css     Estilos de componentes
        └── responsive.css     Ajustes para tableta y escritorio (≥ 48em)
```

Cada vista exporta `{ title, render(container) }` y, si ocupa toda la pantalla sin barra inferior, `layout: 'fullscreen'`. `render` puede devolver una función de limpieza que el router ejecuta antes de mostrar la siguiente vista (para liberar *listeners*, gráficas, *canvas* o sesiones de RA).

## Sistema de diseño

- Colores principales: Verde `#005A2A`, Verde profundo `#00411E` y Amarillo `#FFD953`. De apoyo: Niebla `#F5F8F4` (fondo), Verde suave `#DEEFE0` y Pizarra `#536458` (texto secundario).
- El Verde es el color de acción (botones, selección, foco) y el Verde profundo, el del texto. El Amarillo solo se usa como relleno, con Verde profundo encima: es el color de la cinta métrica y de lo relacionado con 3D y RA. Los avisos informativos y las etiquetas de estado son neutros. Contrastes en [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).
- Recursos gráficos: la cinta métrica y las alas ampliadas del símbolo, uno como protagonista en cada pantalla.
- Tipografía: Manrope, servida localmente, en todos los textos y números.
- Diseño *mobile-first* con referencia de 390 × 844 px, tamaños en `rem` (respetan el tamaño de texto del usuario), áreas táctiles de al menos 48 px y `prefers-reduced-motion`.

## Privacidad

Las medidas confirmadas se guardan en IndexedDB, solo en el navegador del dispositivo; la app no las envía a ningún servidor. IndexedDB no está cifrado: cualquiera con acceso a ese perfil del navegador puede leerlas. Cada registro se puede editar o borrar desde Progreso › Historial, y Perfil › "Borrar datos de este dispositivo" elimina la base de datos completa y la preferencia de bienvenida. La forma del avatar se calcula en el dispositivo a partir de los registros y no se guarda. El nombre o alias del perfil local todavía no se guarda: solo vive en memoria durante la configuración. En `localStorage` solo está la preferencia `metamorphar:onboardingCompleted`. Aún no hay exportación de datos. El `.gitignore` excluye secretos (`.env`, claves) y la carpeta `/private/`, destinada a cualquier dato real de prueba, para que nunca entren al repositorio.

## Limitaciones conocidas

- La persistencia (v0.3.0) se probó en Chrome *headless* dentro de un entorno virtual (Linux); falta repetirla en Edge de escritorio y en un teléfono. Si el navegador borra el almacenamiento del sitio (por ejemplo, por falta de espacio o al limpiar datos de navegación), los registros se pierden.
- Solo se probó en navegadores de escritorio, simulando tamaños de celular; no se ha probado en dispositivos físicos, con lectores de pantalla reales (NVDA, TalkBack) ni en Firefox o Safari.
- No se ha probado la realidad aumentada en un dispositivo: la prueba quedó aplazada hasta tener una app prototipo y un teléfono compatible con ARCore.
- Los límites de validación de las medidas son amplios y solo detectan errores de escritura; suponen población adulta, que aún no está definida.
- Con el texto al 200 %, las etiquetas de la barra inferior y de algunas pestañas se cortan a mitad de palabra, y la barra ocupa unos 133 px de alto.
- El visor 3D se probó en un equipo de escritorio; falta probarlo en un teléfono (rendimiento, gestos táctiles y memoria).
- El avatar es aproximado. Dos personas con las mismas medidas ven la misma figura, que parte de un cuerpo neutro y simétrico. No se ha comparado con cuerpos reales.
- En pantallas táctiles, arrastrar sobre el modelo lo gira en lugar de desplazar la página; para desplazarse hay que tocar fuera del escenario. El zoom se centra en la mitad del cuerpo.
- Inicio muestra una imagen fija del avatar, no el visor 3D.
- En Comparar, los dos avatares solo se ajustan a las medidas que están en ambas fechas; el resto de la figura no indica un cambio real.
- Con el texto al 200 %, las letras de la gráfica crecen solo hasta el 150 %. Los mismos valores están en una tabla que sí crece por completo.
- Si `npm ci` falla con `EPERM`, probablemente hay un servidor de Vite abierto (`npm run dev` o `npm run preview`) que bloquea un binario de `node_modules`: ciérralo y repite.

## Licencias

La fuente Manrope se distribuye bajo la SIL Open Font License 1.1, y Three.js, el decodificador de meshoptimizer, Chart.js y `@kurkle/color` bajo la licencia MIT. El modelo base del avatar deriva de *Human Base Meshes* de Blender Studio (CC0). Ver [docs/THIRD_PARTY_NOTICES.md](docs/THIRD_PARTY_NOTICES.md). Las imágenes y GIF de Gym visual del dataset de ejercicios no se usan.
