# MetamorphAR · Avatar base v0.3.0 (cuerpo neutro realista)

Archivos:
- `MetamorphAR_avatar_base.blend`: escena de trabajo. Incluye tus colecciones originales "Body Female - Realistic" y "Body Male - Realistic", sin modificar.
- `MetamorphAR_avatar_base.glb`: exportación para Three.js (Y arriba, metros, frente hacia +Z, morph targets con normales, 3,6 MB sin comprimir).
- `build_neutral_keys.py`: script que regenera las 14 shape keys dentro de Blender.
- `respaldo_2026-12-28/`: copia de la v0.2.0 (el .blend, el .glb, el script y estas notas) antes de ampliar las shape keys.
- `respaldo_2026-12-08/`: copia del estado anterior (escena con el maniquí y tus modelos, el .blend y .glb del maniquí v0.1.0 y su script).

## Origen de la malla
- Base: `GEO-body_female_realistic` y `GEO-body_male_realistic`, del paquete Human Base Meshes v1.4.1 de Blender Studio, que blender.org lista como CC0. Los dos comparten topología y orden de vértices (10.582).
- `MetamorphAR_Body` = mezcla al 50 % de los dos a nivel base, sin el detalle del Multires. En la zona del pecho la mezcla se inclina hacia la malla masculina (hasta 95 %) para que no se lea como busto.
- Ojos: la media de los ojos de ambos modelos, unidos a la misma malla con el material `MetamorphAR_Eye`, para que se muevan con la shape key de altura.
- Altura base 1,66 m, pose A, pies en z = 0, centrado en el origen.
- 11.674 vértices y unos 23.300 triángulos. En glTF quedan 2 primitivas: piel (12.010 vértices exportados) y ojos (1.092).

## Shape keys / morph targets (influencia 0–1)
Valores medidos en la malla con la cinta virtual de la app (`src/modules/avatarFit.js`), con una sola shape key en 1:

| Medida | Nivel de la cinta | Modelo base | `_minus` = 1 | `_plus` = 1 |
|---|---|---:|---:|---:|
| Pecho, `chest` | z = 1,21 m, justo bajo la axila | 96,4 cm | 78,6 cm (−18 %) | 123,8 cm (+28 %) |
| Cintura, `waist` | z = 1,04 m, entre la última costilla y la cresta ilíaca | 72,7 cm | 56,5 cm (−22 %) | 110,3 cm (+52 %) |
| Cadera, `hips` | z = 0,85 m, parte más saliente de los glúteos | 92,4 cm | 75,8 cm (−18 %) | 123,0 cm (+33 %) |
| Muslos, `thighs` | z = 0,68 m, mitad del muslo | 51,0 cm | 40,9 cm (−20 %) | 69,6 cm (+37 %) |
| Brazos, `arms` | z = 1,23 m, mitad del brazo y perpendicular a él | 30,3 cm | 21,9 cm (−28 %) | 44,7 cm (+48 %) |
| Altura, `height` | | 166,5 cm | 130,1 cm (−22 %) | 202,9 cm (+22 %) |
| Peso, `weight` | volumen de la malla | 59,0 L | 45,5 L (−23 %) | 109,3 L (+85 %) |

- `weight` cambia el volumen general: la cintura más que el pecho, la cadera y las extremidades, y casi nada la cabeza, las manos y los pies. Se suma a las demás: con `waist_plus` y `weight_plus` en 1, la cintura mide 157,0 cm.
- `height` estira por debajo del cuello; la cabeza se desplaza sin estirarse.
- Usa solo una de cada par a la vez (por ejemplo, `waist_plus` = 0,4 y `waist_minus` = 0). Todas se suman sobre `Basis`.
- El efecto de cada zona baja a cero en el nivel vecino, y los desplazamientos están suavizados para que no salgan pliegues ni anillos. Por eso una zona arrastra un poco a sus vecinas: por cada 10 cm de más en la cintura, el pecho sube 1,2 cm y la cadera 1 cm.

## Cambios de la v0.3.0
- Más alcance en las 14 shape keys. Los porcentajes de las notas de la v0.2.0 eran parámetros del script, no el cambio real de la malla: la cintura, por ejemplo, crecía un 12 % y no un 30 %. Los de la tabla de arriba están medidos.
- Mismos nombres de las shape keys y misma forma `Basis`. Las colecciones originales no cambian.

| Medida | v0.2.0 (de `_minus` = 1 a `_plus` = 1) | v0.3.0 |
|---|---:|---:|
| Pecho | 90,0 a 104,6 cm | 78,6 a 123,8 cm |
| Cintura | 67,1 a 81,1 cm | 56,5 a 110,3 cm |
| Cadera | 85,7 a 100,8 cm | 75,8 a 123,0 cm |
| Muslos | 46,0 a 58,4 cm | 40,9 a 69,6 cm |
| Brazos | 27,3 a 35,6 cm | 21,9 a 44,7 cm |
| Altura | 145,5 a 187,5 cm | 130,1 a 202,9 cm |

## Limitaciones
- El reparto de cada shape key (cuánto crece por delante, por los lados o hacia las zonas vecinas) es una decisión de modelado. No sale de datos de personas ni está validado.
- El cuerpo base es una mezcla neutra, con una sola proporción entre tronco y piernas.
- El detalle esculpido del Multires (nivel 3, ~1,35 M triángulos) no se exporta. Si hace falta, se puede pasar a un normal map.
- Sin esqueleto/rig ni texturas.

## Uso en la app (v0.5.0)
- La app mide la malla con una cinta virtual y busca las influencias que dan los centímetros registrados. No usa los porcentajes de estas tablas. Método, error y límites en `docs/DEVELOPMENT.md`, entrada "Avatar según las medidas (v0.5.0)".
- Si cambian los niveles de una zona en `build_neutral_keys.py`, hay que cambiar también `AVATAR_TAPES` en `src/modules/avatarFit.js`.
- La app no carga este GLB directamente: `npm run model:build` lo optimiza con gltfpack (cuantización y compresión meshopt, 3,6 MB → 293 KB) y lo guarda en `public/assets/models/metamorphar-avatar-base.glb`. Hay que repetirlo después de cada exportación y luego ejecutar `npm test`, que mide el modelo publicado.
- gltfpack quita los `extras` de complementos de Blender y las UV (no hay texturas), y conserva los nombres de los morph targets.
- Git solo versiona este archivo y `build_neutral_keys.py`; los `.blend`, el GLB sin optimizar y `respaldo_*` se quedan en el equipo.
