# TOGRA

TOGRA (Toledo y Granada) es un juego de cartas de control de territorios para 2 a 5 jugadores.
En la mesa hay territorios de las dos ciudades. En su turno, cada jugador juega una carta de influencia
en uno de ellos: las cartas dan puntos naranjas (Toledo), azules (Granada) o grises (valen por
cualquiera de los dos) y algunas tienen una habilidad. Cuando un jugador reúne en un territorio las
cartas que marca la regla, se proclama un desafío; los rivales tienen su turno para responder y el
territorio se lo lleva la pila más fuerte. Gana quien conquista los territorios que fija la regla.

**[Jugar ahora](https://mariogape.github.io/TOGRA/)**: en el ordenador o en el móvil, sin instalar nada. Contra la IA,
varios en la misma pantalla o [cada uno en su dispositivo](#jugar-cada-uno-en-su-dispositivo).

![Las cartas de la baraja física](imprenta/muestrario.jpg)

Este repositorio contiene tres cosas:

- **El juego digital**: una aplicación web, en español y en inglés, para jugar contra la IA, entre varias
  personas en la misma pantalla o cada una en su dispositivo.
- **El simulador y el evaluador**: juegan miles de partidas entre IAs para comparar reglas.
- **La baraja física**: ilustraciones, cartas maquetadas y scripts para generar los PDF de imprenta, en
  [`imprenta/`](imprenta/).

> **In English**: TOGRA is a territory-control card game for 2 to 5 players.
> [Play it in your browser](https://mariogape.github.io/TOGRA/) and press **EN**: against the AI, on a shared screen, or
> each player on their own device with a room code. There is also an English
> [rulebook](imprenta/reglamento/pdf/TOGRA-rulebook-screen.pdf). The rest of the documentation is in Spanish.

## Estado

La regla vigente es la **versión de producción**, que el autor fijó el 16-12-2026. En el código es la
lista `PRODUCTION` de [`src/rules/config.ts`](src/rules/config.ts) y es la que viene cargada al abrir la
aplicación. El reglamento original y las demás variantes que se probaron siguen disponibles en la
pantalla de preparación.

El **reglamento** de la versión de producción es un cuadernillo A6 de 32 páginas, en español y en inglés. La
aplicación lo enseña al pulsar **Reglas**, y también está en PDF:

| | Español | Inglés |
|---|---|---|
| Leerlo en pantalla | [pantalla](imprenta/reglamento/pdf/TOGRA-reglamento-pantalla.pdf) | [screen](imprenta/reglamento/pdf/TOGRA-rulebook-screen.pdf) |
| Imprimirlo en casa: cuatro hojas A4 a doble cara que se cortan, se doblan y se grapan (la última página explica cómo) | [cuadernillo](imprenta/reglamento/pdf/TOGRA-reglamento-cuadernillo-A4.pdf) | [booklet](imprenta/reglamento/pdf/TOGRA-rulebook-booklet-A4.pdf) |
| Llevarlo a una imprenta: páginas sueltas con 3 mm de sangrado | [imprenta](imprenta/reglamento/pdf/TOGRA-reglamento-imprenta.pdf) | [print](imprenta/reglamento/pdf/TOGRA-rulebook-print.pdf) |

## Requisitos

- **Node.js 24 o posterior**, con npm. Es lo único que hace falta para jugar, simular y pasar los tests.
- Para rehacer la baraja física: Python 3 y Google Chrome o Chromium. Ver
  [`imprenta/README.md`](imprenta/README.md).

## Jugar cada uno en su dispositivo

1. Quien organiza la partida elige **Cada uno en el suyo** y pulsa **Crear la sala**.
2. Los demás entran con el enlace o el código QR que aparece, o con **Entrar con una clave** y las seis letras de la
   sala.
3. Cuando están todos, quien la creó pulsa **Empezar la partida**. Su página tiene que seguir abierta: la partida se
   lleva desde ahí.

Se puede recargar la página o perder la conexión y volver al mismo sitio. Los mensajes van cifrados y pasan por
servidores públicos gratuitos, que no dan garantía de servicio. El detalle está en
[`docs/partidas-en-linea.md`](docs/partidas-en-linea.md).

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
5. En la pantalla de preparación, deja **En este dispositivo** y elige en **Jugadores** cuántos sois (de 2 a 5) y, para cada uno, si es
   humano o IA y con qué nivel: Fácil, Normal, Difícil o Experto. La primera vez hay un jugador humano
   contra una IA de nivel Normal.
6. La primera vez, la versión de producción ya viene activa. Si has cambiado las reglas, abre
   **Variantes de reglas** y pulsa **Versión de producción**. Debajo del botón se eligen las opciones que
   esa versión deja abiertas: cartas en la mano y territorios para ganar.
7. Pulsa **Empezar la partida**.

Para parar la aplicación, pulsa Ctrl+C en la terminal.

Los botones **ES** y **EN** cambian el idioma de todo (interfaz, cartas y reglamento) en cualquier momento,
también a media partida.

En la mesa:

- **Reglas** abre el reglamento maquetado, con su índice, y desde ahí se puede ampliar, abrir en PDF o
  descargar. Otra pestaña resume las reglas de la partida en curso, que cambian si se juega con variantes.
- El **historial** dibuja cada jugada en una línea: quién, qué carta, en qué territorio y qué provocó. Al pasar
  el cursor se lee la jugada entera. **Descargar** guarda la partida completa en un archivo de texto.
- Al pasar el cursor por una carta o un territorio, se ve ampliado. En una pantalla táctil, se amplía al mantenerlo
  pulsado.

Al empezar una partida, la aplicación guarda los ajustes de la pantalla de preparación en el navegador.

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
| `npm run publicar` | Actualiza la web publicada (hace falta permiso para subir al repositorio) |
| `npm run sim -- --help` | Simulador de partidas entre IAs |
| `npm run evaluar -- run --configs …` | Mide variantes de reglas y les pone nota |
| `npm run validar -- anclas` | Comprobaciones de validez de esa nota |

El simulador, el evaluador y la IA están explicados en
[`docs/simulador-e-ia.md`](docs/simulador-e-ia.md).

La web publicada no cambia sola: `npm run publicar` compila lo que hay en el último commit y lo sube a la rama
`gh-pages`, que es la que sirve GitHub Pages.

## Mapa de carpetas

```
src/
  cards/      catálogo de cartas y territorios
  rules/      configuración de reglas y variantes (OFFICIAL, VARIANTS, PRODUCTION)
  engine/     motor del juego
  ai/         bots: aleatorio, heurístico e ISMCTS
  sim/        simulador, estadísticas y evaluador
  net/        partidas en línea: salas, mensajes y cifrado
  ui/         aplicación web (React)
tests/        tests automáticos
scripts/      baterías de experimentos y utilidades; listas de variantes en scripts/listas/
public/cards/ imágenes de las cartas que muestra la aplicación (las de la baraja impresa; en inglés, en en/)
public/reglas/ páginas del reglamento que muestra la aplicación, en es/ y en/
docs/         documentos de diseño y mediciones (índice en docs/README.md)
imprenta/     baraja física: ilustraciones, cartas maquetadas, fuentes y scripts
```

En el código, los nombres de carpetas, archivos e identificadores de `src/` y las claves de las cartas
(`toledo-cutpurse`, `t-alhambra`…) están en inglés; los comentarios y los documentos, en español. Los textos
de la interfaz van en los dos idiomas, uno junto a otro: `tr('Mazo', 'Deck')` (`src/ui/i18n.ts`). Los nombres
de las cartas y los textos de las variantes en inglés están en `src/cards/catalog.en.ts` y
`src/rules/variants.en.ts`. `tests/idioma.test.ts` comprueba que no falte ninguna traducción ni quede texto en
español con la aplicación en inglés.

## La baraja física y la aplicación

Llevan las mismas cartas: 68 de mano (el Trujamán del Rey, *Royal Interpreter*, está retirado de las dos) y
20 territorios, dos de cada uno de los 10 lugares. Una prueba (`tests/produccion.test.ts`) comprueba que la
baraja de la aplicación coincide con la de imprenta.

También se ven igual: la aplicación enseña las cartas maquetadas para imprimir, sin el sangrado. La edición en
inglés de las cartas solo está en la aplicación y en las figuras del reglamento inglés; los PDF para imprimir
la baraja son en español.

La baraja de la aplicación sale de la variante `mazo-produccion` de `src/rules/config.ts`; la de imprenta,
de `imprenta/plantillas/copias.json`.

[`imprenta/README.md`](imprenta/README.md) explica las medidas, cómo imprimir y cortar, y cómo rehacer
las cartas. Los PDF de impresión no están en el repositorio: se generan con
`python imprenta/plantillas/tirada.py` y se publicarán también como descarga aparte.

## Documentos

El índice completo, con el estado de cada documento, está en [`docs/README.md`](docs/README.md).

Vigentes:

- [`docs/partidas-en-linea.md`](docs/partidas-en-linea.md): cómo se juega en línea, qué se envía y sus límites.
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

- Los códigos QR de las salas los dibuja [`uqr`](https://github.com/unjs/uqr) (licencia MIT).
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
