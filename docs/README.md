# Documentos de TOGRA

El juego vigente es la **versión de producción**: la lista `PRODUCTION` de
[`src/rules/config.ts`](../src/rules/config.ts). Es la que carga la aplicación al abrirse.

Los informes de esta carpeta se escribieron durante el diseño, entre el 12 y el 16 de diciembre de 2026,
como respuesta al autor del juego: por eso le hablan de tú («lo que pedías», «tu criterio»). Cada uno
recoge lo que se sabía en su fecha; los más antiguos tienen arriba una nota que dice qué los supera.

## Vigentes

| Documento | Qué contiene |
|---|---|
| [`partidas-en-linea.md`](partidas-en-linea.md) | Cómo se juega cada uno en su dispositivo, cómo funciona por dentro, qué se envía y sus límites |
| [`simulador-e-ia.md`](simulador-e-ia.md) | Cómo usar el simulador y el evaluador, cómo cambiar las reglas y cómo funciona la IA |
| [`sistema-evaluacion.md`](sistema-evaluacion.md) | La nota de diversión con la que se comparan las variantes: qué mide, cómo se validó y sus límites |
| [`reglamento-interpretacion.md`](reglamento-interpretacion.md) | El reglamento original (`OFFICIAL` en el código), las aclaraciones del autor y la definición de cada variante, también de las que forman la versión de producción (apartado 4). No la describe como juego completo |
| [`evaluacion/produccion.md`](evaluacion/produccion.md), [`produccion-g1.md`](evaluacion/produccion-g1.md), [`produccion-recuento.md`](evaluacion/produccion-recuento.md) | Mediciones de la versión de producción, tomadas el 16-12-2026 mientras se fijaba. Son la salida del evaluador, sin comentar; las listas que se midieron son `scripts/listas/variantes-produccion*.txt` |
| [`evaluacion/datos/`](evaluacion/datos/) | Las mediciones guardadas, una por variante y etiqueta. Las lee y las escribe `npm run evaluar` |

El reglamento de la versión de producción, para jugar en mesa, es
[`imprenta/reglamento/pdf/TOGRA-reglamento-pantalla.pdf`](../imprenta/reglamento/pdf/TOGRA-reglamento-pantalla.pdf)
(en inglés, [`TOGRA-rulebook-screen.pdf`](../imprenta/reglamento/pdf/TOGRA-rulebook-screen.pdf)). Su texto está en
[`imprenta/reglamento/contenido.py`](../imprenta/reglamento/contenido.py) y, en inglés, en
[`contenido_en.py`](../imprenta/reglamento/contenido_en.py). Se maqueta con
`python imprenta/reglamento/reglamento.py` (ver [`imprenta/README.md`](../imprenta/README.md)).

## Anteriores a la versión de producción

| Documento | Estado |
|---|---|
| [`alternativas-finales.md`](alternativas-finales.md) | 16-12-2026. Tres juegos completos y, en el apartado 9, el juego que describió el autor, del que sale la versión de producción |
| [`matriz-final.md`](matriz-final.md) | 12 a 15-12-2026. Todas las variantes y combinaciones medidas. Sus recomendaciones quedaron superadas por el documento anterior |

## Históricos

En [`historico/`](historico/). Se conservan como registro del primer estudio.

| Documento | Estado |
|---|---|
| [`historico/informe-equilibrio.md`](historico/informe-equilibrio.md) | 12-12-2026. Primer informe, superado por `matriz-final.md`: es anterior a dos correcciones del autor y a la nota de diversión |
| [`historico/experimentos/`](historico/experimentos/) | Fichas de las baterías de ese informe. Las genera `scripts/experimentos.sh` |
| [`historico/simulaciones/`](historico/simulaciones/) | Informes detallados de simulación del reglamento original y de la propuesta de ese informe |
