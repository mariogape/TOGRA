# TOGRA

TOGRA (Toledo y Granada) es un juego de cartas de control de territorios para 2 a 5 jugadores.
En la mesa hay territorios de las dos ciudades. En su turno, cada jugador juega una carta de influencia
en uno de ellos: las cartas dan puntos naranjas (Toledo), azules (Granada) o grises (valen por
cualquiera de los dos) y algunas tienen una habilidad. Cuando un jugador reúne en un territorio las
cartas que marca la regla, se proclama un desafío; los rivales tienen su turno para responder y el
territorio se lo lleva la pila más fuerte. Gana quien conquista los territorios que fija la regla.

![Las cartas de la baraja física](imprenta/muestrario.jpg)

Este repositorio contiene tres cosas:

- **El juego digital**: una aplicación web para jugar en local contra la IA o entre varias personas en la
  misma pantalla.
- **El simulador y el evaluador**: juegan miles de partidas entre IAs para comparar reglas.
- **La baraja física**: ilustraciones, cartas maquetadas y scripts para generar los PDF de imprenta, en
  [`imprenta/`](imprenta/).

## Estado

La regla vigente es la **versión de producción**, que el autor fijó el 16-12-2026. En el código es la
lista `PRODUCTION` de [`src/rules/config.ts`](src/rules/config.ts) y es la que viene cargada al abrir la
aplicación. El reglamento original y las demás variantes que se probaron siguen disponibles en la
pantalla de preparación.

El **reglamento** de la versión de producción, para jugar en mesa con la baraja física, es un cuadernillo
A6 de 32 páginas:

- [Leerlo en pantalla](imprenta/reglamento/pdf/TOGRA-reglamento-pantalla.pdf).
- [Imprimirlo en casa](imprenta/reglamento/pdf/TOGRA-reglamento-cuadernillo-A4.pdf): cuatro hojas A4 a
  doble cara que se cortan, se doblan y se grapan; la última página explica cómo.
- [Llevarlo a una imprenta](imprenta/reglamento/pdf/TOGRA-reglamento-imprenta.pdf): páginas sueltas con
  3 mm de sangrado.

## Requisitos

- **Node.js 24 o posterior**, con npm. Es lo único que hace falta para jugar, simular y pasar los tests.
- Para rehacer la baraja física: Python 3 y Google Chrome o Chromium. Ver
  [`imprenta/README.md`](imprenta/README.md).

## Jugar una partida en local

1. Clona el repositorio y entra en su carpeta.
2. Instala las dependencias:
   ```bash
   npm ci
   ```
3. Arranca la aplicación:
   ```bash
   npm run dev
   ```
4. Abre <http://localhost:5173> en el navegador.
5. En la pantalla de preparación, elige en **Jugadores** cuántos sois (de 2 a 5) y, para cada uno, si es
   humano o IA y con qué nivel: Fácil, Normal, Difícil o Experto. La primera vez hay un jugador humano
   contra una IA de nivel Normal.
6. La primera vez, la versión de producción ya viene activa. Si has cambiado las reglas, abre
   **Variantes de reglas** y pulsa **Versión de producción**. Debajo del botón se eligen las opciones que
   esa versión deja abiertas: cartas en la mano, territorios para ganar y cómo acaba la partida.
7. Pulsa **Empezar la partida**.

Para parar la aplicación, pulsa Ctrl+C en la terminal.

En la mesa, el botón **Reglas** muestra las reglas de la partida en curso y **Guardar historial**
descarga la partida en un archivo de texto. Al empezar una partida, la aplicación guarda los ajustes de
la pantalla de preparación en el navegador.

Con varios humanos en la misma pantalla, las manos se ocultan al cambiar de turno. Sin humanos, la
partida se ve como espectador. Con 4 jugadores se puede jugar por equipos.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Aplicación web en <http://localhost:5173> |
| `npm run build` | Comprueba los tipos y genera la versión estática en `dist/` |
| `npm run preview` | Sirve lo generado en `dist/` |
| `npm test` | Tests automáticos (Vitest) |
| `npm run test:watch` | Tests en modo continuo |
| `npm run typecheck` | Comprobación de tipos |
| `npm run sim -- --help` | Simulador de partidas entre IAs |
| `npm run evaluar -- run --configs …` | Mide variantes de reglas y les pone nota |
| `npm run validar -- anclas` | Comprobaciones de validez de esa nota |

El simulador, el evaluador y la IA están explicados en
[`docs/simulador-e-ia.md`](docs/simulador-e-ia.md).

## Mapa de carpetas

```
src/
  cards/      catálogo de cartas y territorios
  rules/      configuración de reglas y variantes (OFFICIAL, VARIANTS, PRODUCTION)
  engine/     motor del juego
  ai/         bots: aleatorio, heurístico e ISMCTS
  sim/        simulador, estadísticas y evaluador
  ui/         aplicación web (React)
tests/        tests automáticos
scripts/      baterías de experimentos y utilidades; listas de variantes en scripts/listas/
public/cards/ imágenes de las cartas que muestra la aplicación (las de la baraja impresa)
docs/         documentos de diseño y mediciones (índice en docs/README.md)
imprenta/     baraja física: ilustraciones, cartas maquetadas, fuentes y scripts
```

En el código, los nombres de carpetas, archivos e identificadores de `src/` y las claves de las cartas
(`toledo-cutpurse`, `t-alhambra`…) están en inglés; los textos de la interfaz, los comentarios y los
documentos, en español.

## La baraja física y la aplicación

Llevan las mismas cartas: 68 de mano (el Trujamán del Rey, *Royal Interpreter*, está retirado de las dos) y
20 territorios, dos de cada uno de los 10 lugares. Una prueba (`tests/produccion.test.ts`) comprueba que la
baraja de la aplicación coincide con la de imprenta.

Lo que cambia es el aspecto: la aplicación usa las cartas originales, con nombres y textos en inglés, y dibuja
con un esquema, sin ilustración, las cartas nuevas (Volteador y Alguacil); la baraja física lleva ilustraciones
nuevas, con nombres y textos en español.

La baraja de la aplicación sale de la variante `mazo-produccion` de `src/rules/config.ts`; la de imprenta,
de `imprenta/plantillas/copias.json`.

[`imprenta/README.md`](imprenta/README.md) explica las medidas, cómo imprimir y cortar, y cómo rehacer
las cartas. Los PDF de impresión no están en el repositorio: se generan con
`python imprenta/plantillas/tirada.py` y se publicarán también como descarga aparte.

## Documentos

El índice completo, con el estado de cada documento, está en [`docs/README.md`](docs/README.md).

Vigentes:

- [`docs/simulador-e-ia.md`](docs/simulador-e-ia.md): simulador, evaluador, cómo cambiar las reglas e IA.
- [`docs/sistema-evaluacion.md`](docs/sistema-evaluacion.md): la nota con la que se comparan las variantes.
- [`docs/reglamento-interpretacion.md`](docs/reglamento-interpretacion.md): el reglamento original, las
  aclaraciones del autor y la definición de cada variante.
- [`docs/evaluacion/`](docs/evaluacion/): mediciones guardadas, incluidas las de la versión de producción.
- [`imprenta/README.md`](imprenta/README.md): la baraja física.

Anteriores a la versión de producción e históricos:

- [`docs/alternativas-finales.md`](docs/alternativas-finales.md) y
  [`docs/matriz-final.md`](docs/matriz-final.md): los estudios de variantes de los que sale la versión de
  producción.
- [`docs/historico/`](docs/historico/): el primer informe de equilibrio y sus experimentos.

## Créditos y licencias

- Las ilustraciones de las cartas (`imprenta/ilustraciones/`, que también usa la aplicación desde
  `public/cards/`) se generaron con Gemini.
- La IA implementa ISMCTS a partir del artículo de Cowling, Powley y Whitehouse (2012) y sigue la
  estructura de la implementación de referencia de OpenSpiel (Apache-2.0).
- Las tipografías de `imprenta/fuentes/` (IM Fell English SC, EB Garamond y Cinzel) y las de la aplicación
  (Josefin Sans y PT Serif, que se instalan con npm) tienen licencia SIL Open Font License 1.1. El texto
  de la licencia y los avisos de copyright están en [`imprenta/fuentes/OFL.txt`](imprenta/fuentes/OFL.txt)
  y en los paquetes `@fontsource`.

## Licencia

Copyright © 2026 mariopeces. El uso comercial queda reservado al autor.

- El código tiene licencia [PolyForm Noncommercial 1.0.0](LICENSES/PolyForm-Noncommercial-1.0.0.md):
  se puede usar, estudiar y modificar para fines no comerciales.
- Las reglas tal como están escritas, el reglamento, las cartas, las ilustraciones y la documentación
  tienen licencia [CC BY-NC-ND 4.0](LICENSES/CC-BY-NC-ND-4.0.txt): se pueden copiar y compartir sin
  modificar, citando al autor y sin fines comerciales.

El detalle, carpeta a carpeta, está en [`LICENSE.md`](LICENSE.md).
