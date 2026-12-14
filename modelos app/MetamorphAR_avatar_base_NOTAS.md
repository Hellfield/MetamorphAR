# MetamorphAR · Avatar base v0.2.0 (cuerpo neutro realista)

Archivos:
- `MetamorphAR_avatar_base.blend`: escena de trabajo. Incluye tus colecciones originales "Body Female - Realistic" y "Body Male - Realistic", sin modificar.
- `MetamorphAR_avatar_base.glb`: exportación para Three.js (Y arriba, metros, frente hacia +Z, morph targets con normales, 3,8 MB sin comprimir).
- `build_neutral_keys.py`: script que regenera las 14 shape keys dentro de Blender.
- `respaldo_2026-12-08/`: copia del estado anterior (escena con el maniquí y tus modelos, el .blend y .glb del maniquí v0.1.0 y su script).

## Origen de la malla
- Base: `GEO-body_female_realistic` y `GEO-body_male_realistic`, del paquete Human Base Meshes v1.4.1 de Blender Studio, que blender.org lista como CC0. Los dos comparten topología y orden de vértices (10.582).
- `MetamorphAR_Body` = mezcla al 50 % de los dos a nivel base, sin el detalle del Multires. En la zona del pecho la mezcla se inclina hacia la malla masculina (hasta 95 %) para que no se lea como busto.
- Ojos: la media de los ojos de ambos modelos, unidos a la misma malla con el material `MetamorphAR_Eye`, para que se muevan con la shape key de altura.
- Altura base 1,66 m, pose A, pies en z = 0, centrado en el origen.
- 11.674 vértices y unos 23.300 triángulos. En glTF quedan 2 primitivas: piel (12.010 vértices exportados) y ojos (1.092).

## Shape keys / morph targets (influencia 0–1)
| Medida | Más | Menos | Efecto aproximado con influencia 1 |
|---|---|---|---|
| Pecho | `chest_plus` | `chest_minus` | +25 % / −20 % de radio en la banda del pecho (z ≈ 1,24 m) |
| Cintura | `waist_plus` | `waist_minus` | +30 % / −20 % en la cintura (mínimo del tronco, z ≈ 1,04 m) |
| Cadera | `hips_plus` | `hips_minus` | +25 % / −20 % en pelvis, glúteos y parte alta de los muslos (z ≈ 0,85 m) |
| Muslos | `thighs_plus` | `thighs_minus` | +30 % / −20 % de grosor del muslo (z ≈ 0,68 m) |
| Brazos | `arms_plus` | `arms_minus` | +35 % / −20 % de grosor del brazo superior (z ≈ 1,22 m) |
| Peso | `weight_plus` | `weight_minus` | Volumen general (tronco más, extremidades menos; cara, manos y pies casi nada) y algo de abdomen al subir |
| Altura | `height_plus` | `height_minus` | ±15 % de altura bajo el cuello; la cabeza se desplaza sin estirarse (≈ 1,87 m / ≈ 1,45 m) |

Usa solo una de cada par a la vez (por ejemplo, `waist_plus` = 0,4 y `waist_minus` = 0). Todas se suman sobre `Basis`. Los desplazamientos están suavizados para que no salgan pliegues en axilas ni hombros.

Medidas de la malla base (perímetro del contorno convexo, aproximado): pecho ≈ 99 cm a 1,24 m, cintura ≈ 73 cm a 1,04 m, muslo ≈ 52–57 cm.

## Limitaciones
- Los porcentajes son rangos geométricos elegidos a mano, **no están calibrados** con medidas reales. La relación entre centímetros e influencia queda para la v0.5.0.
- El detalle esculpido del Multires (nivel 3, ~1,35 M triángulos) no se exporta. Si hace falta, se puede pasar a un normal map.
- Sin esqueleto/rig ni texturas. El GLB no está comprimido; se puede usar Draco o Meshopt más adelante.

## Uso en la app (v0.4.0)
- La app no carga este GLB directamente: `npm run model:build` lo optimiza con gltfpack (cuantización y compresión meshopt, 3,8 MB → 275 KB) y lo guarda en `public/assets/models/metamorphar-avatar-base.glb`. Hay que repetirlo después de cada exportación.
- gltfpack quita los `extras` de complementos de Blender y las UV (no hay texturas), y conserva los nombres de los morph targets.
- Git solo versiona este archivo y `build_neutral_keys.py`; los `.blend`, el GLB sin optimizar y `respaldo_*` se quedan en el equipo.
