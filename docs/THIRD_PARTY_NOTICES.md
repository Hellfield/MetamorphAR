# Avisos de terceros

Software y recursos de terceros que MetamorphAR distribuye o usa para construirse. Actualizar esta lista cada vez que se agregue, quite o actualice una dependencia.

## Distribuidos con la aplicación

Estos recursos se incluyen en el build (`dist/`) y en futuras versiones móviles.

| Recurso | Versión | Licencia | Autoría | Texto de la licencia |
|---|---|---|---|---|
| Inter (fuente variable), vía `@fontsource-variable/inter` | 5.3.1 | SIL Open Font License 1.1 | © 2016 The Inter Project Authors — <https://github.com/rsms/inter> | [public/licenses/Inter-OFL-1.1.txt](../public/licenses/Inter-OFL-1.1.txt) |
| Manrope (fuente variable), vía `@fontsource-variable/manrope` | 5.3.2 | SIL Open Font License 1.1 | © 2019 The Manrope Project Authors — <https://github.com/googlefonts/manrope> | [public/licenses/Manrope-OFL-1.1.txt](../public/licenses/Manrope-OFL-1.1.txt) |

La OFL 1.1 permite usar, incluir y redistribuir las fuentes siempre que cada copia vaya acompañada del aviso de copyright y de la licencia. Por eso los textos de las licencias se copian en `public/licenses/` y se publican junto con el build. Las fuentes no se venden por separado ni se modifican.

## Herramientas de desarrollo (no se distribuyen)

| Herramienta | Versión | Licencia | Uso |
|---|---|---|---|
| Vite | 8.4.1 | MIT | Servidor de desarrollo y build |

## Recursos propios

- Iconos de interfaz (`src/components/icons.js`): dibujados originalmente para MetamorphAR.
- Logotipo (`public/brand/`) y favicon (`public/favicon.svg`): versión plana del logotipo del proyecto, dibujada para MetamorphAR. El nombre usa contornos de la fuente Manrope (OFL 1.1, que no restringe su uso en logotipos ni gráficos).

## Recursos excluidos

- **Imágenes y GIF de Gym visual** del dataset de ejercicios: **no se usan.** Están excluidos de la licencia MIT del repositorio del dataset y requieren una autorización independiente (ver la sección 9.2 de la guía técnica).
