# Avisos de terceros

Software y recursos de terceros que Silhouette distribuye o usa para construirse. Actualizar esta lista cada vez que se agregue, quite o actualice una dependencia.

## Distribuidos con la aplicación

Estos recursos se incluyen en el build (`dist/`) y en futuras versiones móviles.

| Recurso | Versión | Licencia | Autoría | Texto de la licencia |
|---|---|---|---|---|
| Manrope (fuente variable), vía `@fontsource-variable/manrope` | 5.3.2 | SIL Open Font License 1.1 | © 2019 The Manrope Project Authors — <https://github.com/googlefonts/manrope> | [public/licenses/Manrope-OFL-1.1.txt](../public/licenses/Manrope-OFL-1.1.txt) |
| Three.js (`three`): motor 3D, `GLTFLoader` y `OrbitControls` | 0.187.0 | MIT | © 2010-2026 three.js authors — <https://github.com/mrdoob/three.js> | [public/licenses/three.js-MIT.txt](../public/licenses/three.js-MIT.txt) |
| Decodificador de meshoptimizer (`three/addons/libs/meshopt_decoder.module.js`, incluido en `three`) | 1.1 | MIT | © 2016-2026 Arseny Kapoulkine — <https://github.com/zeux/meshoptimizer> | [public/licenses/meshoptimizer-MIT.txt](../public/licenses/meshoptimizer-MIT.txt) |
| Chart.js (`chart.js`): gráfica de evolución | 4.6.3 | MIT | © 2014-2024 Chart.js Contributors — <https://github.com/chartjs/Chart.js> | [public/licenses/chart.js-MIT.txt](../public/licenses/chart.js-MIT.txt) |
| `@kurkle/color`, que Chart.js usa para los colores | 0.6.6 | MIT | © 2018-2024 Jukka Kurkela — <https://github.com/kurkle/color> | [public/licenses/kurkle-color-MIT.txt](../public/licenses/kurkle-color-MIT.txt) |
| Modelo base del avatar (`public/assets/models/metamorphar-avatar-base.glb`), derivado de *Human Base Meshes* | 1.4.1 (paquete de origen) | CC0 1.0 (dominio público) | Blender Studio — <https://www.blender.org/download/demo/asset-bundles/human-base-meshes/> | No requiere aviso; se acredita igualmente |

La OFL 1.1 permite usar, incluir y redistribuir la fuente siempre que cada copia vaya acompañada del aviso de copyright y de la licencia. Por eso el texto de la licencia se copia en `public/licenses/` y se publica junto con el build. La fuente no se vende por separado ni se modifica.

La licencia MIT también exige conservar el aviso de copyright en las copias. El build minificado de Vite no conserva los comentarios de licencia de Three.js, meshoptimizer ni Chart.js, así que sus textos se copian en `public/licenses/` y se enlazan desde Perfil › Acerca de.

**Modelo del avatar.** Silhouette mezcla al 50 % los cuerpos `GEO-body_female_realistic` y `GEO-body_male_realistic` del paquete *Human Base Meshes* v1.4.1 de Blender Studio y les añade 14 *shape keys* propias (ver `modelos app/MetamorphAR_avatar_base_NOTAS.md`). El paquete se publica bajo CC0, según la página de descarga de blender.org y el anuncio de su lanzamiento ([CG Channel, 2023](https://www.cgchannel.com/2023/06/download-blender-studios-free-human-base-meshes/)). CC0 no obliga a atribuir la obra, pero se acredita su origen en este archivo y en la app.

## Herramientas de desarrollo (no se distribuyen)

| Herramienta | Versión | Licencia | Uso |
|---|---|---|---|
| Vite | 8.4.1 | MIT | Servidor de desarrollo y build |
| gltfpack (meshoptimizer) | 1.3.0 | MIT | `npm run model:build`: optimiza y comprime el GLB del avatar |
| Blender | 5.2 | GPL 2.0 o posterior | Creación del avatar y sus *shape keys* (fuera del repositorio; los archivos creados con Blender no quedan sujetos a la GPL) |

## Recursos propios

- Iconos de interfaz (`src/components/icons.js`): dibujados originalmente para esta aplicación.
- Logotipo (`public/brand/`) y favicon (`public/favicon.svg`): trazado vectorial del logotipo Silhouette, a partir de la imagen que entregó el autor. El símbolo y las letras del nombre son curvas propias; no usan los contornos de ninguna fuente.
- Alas de la portada (`src/assets/alas.svg`), cinta métrica (`src/assets/cinta*.svg`) e ilustraciones de la bienvenida (SVG en `src/views/onboarding.js` y `src/components/avatarStage.js`): dibujadas para la aplicación a partir de los recursos gráficos del manual de marca.
- Imagen del modelo base en Inicio (`src/assets/avatar-base-frente.webp`): render propio, hecho con el visor de la app, del modelo base del avatar, que deriva de *Human Base Meshes* (CC0 1.0, ver arriba).

## Recursos excluidos

- **Imágenes y GIF de Gym visual** del dataset de ejercicios: **no se usan.** Están excluidos de la licencia MIT del repositorio del dataset y requieren una autorización independiente (ver la sección 9.2 de la guía técnica).
