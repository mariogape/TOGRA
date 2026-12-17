# TOGRA — Simulador, evaluador e inteligencia artificial

Cómo se juegan miles de partidas entre IAs desde la línea de comandos, cómo se comparan reglas y cómo
está hecho el código. Todos los comandos se lanzan desde la raíz del repositorio, después de `npm ci`.

## Arquitectura

```
src/
  cards/    catálogo de cartas y territorios (solo datos)
  rules/    configuración de reglas, variantes y validación
  engine/   motor: estado, jugadas legales, habilidades, desafíos, puntuación, información oculta
  ai/       bots: aleatorio, heurístico con estilos e ISMCTS
  sim/      simulador masivo, estadísticas, informe, nota de diversión y validación
  ui/       aplicación web (React)
tests/      tests automáticos (Vitest)
scripts/    baterías de experimentos, utilidades y listas de variantes (scripts/listas/)
```

`ui` y `sim` usan `ai` y `engine`; `engine` usa `rules` y `cards`. El mismo motor en TypeScript corre en
el navegador y en el simulador: Node ejecuta los `.ts` directamente, sin compilar.

## Simulación masiva

```bash
# 2000 partidas con 2, 3, 4 y 5 jugadores
npm run sim -- --players 2,3,4,5 --games 2000 --bots ismcts:400 --out results/base

# Comparar reglas: la primera configuración es la referencia
npm run sim -- --players 2 --games 3000 --bots ismcts:400 \
  --configs oficial,solo-4-puntuan,scoring.bonus.balance:3,mano-5+tres-territorios

# Comparar estilos de juego en la misma mesa
npm run sim -- --players 4 --games 2000 --bots ismcts:600,greedy,rusher,saboteur
```

Opciones (`npm run sim -- --help` las explica):

| Opción | Significado |
|---|---|
| `--players 2,3,4` | Números de jugadores |
| `--games N` | Partidas por configuración y número de jugadores |
| `--bots a,b,…` | Bots. Uno solo ocupa todos los asientos; varios rotan de asiento en cada partida |
| `--configs a,b,…` | Reglas a comparar. Cada una es `oficial`, o variantes y ajustes unidos con `+` |
| `--teams` | Duelo por equipos |
| `--seed N` | Semilla base. Todas las configuraciones juegan con las mismas semillas |
| `--workers N` | Hilos (por defecto, núcleos − 1) |
| `--out prefijo` | Guarda `prefijo.md` y `prefijo.json` (`--records` añade el detalle de cada partida) |
| `--brief` | Solo la ficha comparativa, una fila por configuración |
| `--list` | Lista las variantes de reglas |

Bots disponibles: `random`, `greedy`, `rusher`, `saboteur`, `builder` e
`ismcts[:iteraciones[:opciones]]` (por ejemplo `ismcts:2000` o `ismcts:0:ms=1500`).

Un ajuste por ruta cambia cualquier valor de la configuración: `scoring.bonus.balance:3`,
`handSize:5`, `deck.copies.toledo-cutpurse:2`, `abilities.messenger.maxValue:2`.

La carpeta `results/` no se versiona: es donde los scripts dejan sus salidas.

## Cambiar las reglas

- **Un valor** (bonos, tamaño de mano, copias de una carta…): edita `OFFICIAL` en `src/rules/config.ts`,
  o pruébalo sin tocar código con `--configs ruta:valor`.
- **Una variante con nombre**: añade una entrada a `VARIANTS` en el mismo archivo. Aparece sola en la
  pantalla de preparación y en el simulador.
- **La composición de la baraja**: en la pantalla de preparación, el apartado «Baraja» deja fijar cuántas
  copias hay de cada carta para esa partida.
- **Una carta**: edita `src/cards/catalog.ts`.
- **Una mecánica nueva**: añade su parámetro a `RuleConfig` y léelo en `src/engine/engine.ts`.

La versión de producción es la lista de variantes `PRODUCTION` de `src/rules/config.ts`. Las decisiones
que deja abiertas (cartas en la mano, territorios para ganar y cómo acaba la partida) están en
`PRODUCTION_OPEN` y se eligen en la pantalla de preparación.

## Evaluar variantes: la nota de diversión

```bash
npm run evaluar -- run --configs oficial,tres-territorios,mano-5+carta-heraldo   # medir y comparar
npm run evaluar -- matrix --tag base                                               # matriz de lo ya medido
npm run evaluar -- cards --configs oficial                                         # equilibrio de cartas
bash scripts/exploracion.sh sueltas    # mide una de las listas de scripts/listas/
bash scripts/validacion.sh             # mediciones que validan la nota
npm run validar -- anclas              # comprobaciones de validez sobre lo medido
```

Cada variante se juega con varios números de jugadores y recibe una nota de 0 a 10 con seis pilares
(lucha, pelear hasta el final, justicia, estrategia, tensión y sencillez).
[`sistema-evaluacion.md`](sistema-evaluacion.md) explica qué mide, cómo se ha validado y sus límites.
Con `--perfil autor` la nota usa el criterio del autor.

Las mediciones se guardan en `docs/evaluacion/datos/<etiqueta>/`, un JSON por variante, y lo ya medido no
se repite. Los nombres de archivo largos se acortan con un código; la variante completa va dentro del
archivo.

Las listas de `scripts/listas/` son las tandas que se midieron: una variante o combinación por línea.

## Experimentos del primer estudio

```bash
bash scripts/experimentos.sh                 # todas las baterías (varias horas)
bash scripts/experimentos.sh lucha combos    # solo algunas
GAMES=300 bash scripts/experimentos.sh mano  # más rápido, menos preciso
```

Cada batería compara varias reglas con las mismas semillas y deja su ficha en
`docs/historico/experimentos/`. Son las del informe histórico
([`historico/informe-equilibrio.md`](historico/informe-equilibrio.md)).

## Utilidades

```bash
node scripts/showgame.ts 5 3 ismcts:1500      # historial de una partida: semilla, jugadores, bot
node scripts/speed.ts ismcts:2000              # iteraciones por segundo de una configuración de bot
node scripts/ficha.ts "oficial"                # reglas y lista de cartas de una configuración
```

`scripts/extract_cards.py` extrajo las imágenes de `public/cards/` del PDF original de las cartas, que no
está en el repositorio. Necesita Python con `pymupdf` y Pillow:

```bash
python -I scripts/extract_cards.py "ruta/al/PDF de cartas.pdf" public/cards
```

## Inteligencia artificial

La IA usa **ISMCTS** (Information Set Monte Carlo Tree Search, variante de observador único) de Cowling,
Powley y Whitehouse, «Information Set Monte Carlo Tree Search», *IEEE Transactions on Computational
Intelligence and AI in Games* 4(2), 2012. La estructura de `src/ai/ismcts.ts` sigue la implementación de
referencia de OpenSpiel (`open_spiel/algorithms/ismcts`, Apache-2.0) y la de los autores del algoritmo:
un único árbol compartido por todas las determinizaciones y selección UCB1 corregida por la
disponibilidad de cada jugada.

**Información oculta.** Un bot nunca recibe el estado real. Recibe una *observación*: un estado posible
desde su punto de vista, en el que las cartas que no puede ver se han sorteado (`src/ai/bot.ts` y
`src/engine/observe.ts`). Los tests lo comprueban.

Niveles de la interfaz (`DIFFICULTY` en `src/ai/index.ts`): Fácil (heurístico), Normal (600 simulaciones
por jugada), Difícil (5000) y Experto (3 segundos por jugada).

Por defecto cada simulación se corta a los 6 turnos y la posición se valora con la heurística
(`ISMCTS_DEFAULTS` en `src/ai/ismcts.ts`).

### Calidad medida durante el desarrollo

Estas cifras son de diciembre de 2026 y no se han vuelto a medir para esta publicación. El número tras
ISMCTS son las simulaciones por jugada.

| Enfrentamiento | Partidas | Resultado |
|---|---|---|
| Heurístico contra aleatorio, 2 jugadores | 400 | 97 % |
| ISMCTS 600 contra aleatorio, 2 jugadores | 300 | 99 % |
| ISMCTS 600 contra heurístico, 2 jugadores | 400 | 70 % |
| ISMCTS 5000 contra ISMCTS 600, 2 jugadores | 300 | 61 % |
| ISMCTS 600 contra tres heurísticos de distinto estilo, 4 jugadores | 600 | 41 % (al azar sería 25 %) |
| ISMCTS 600 contra heurístico y aleatorio, 3 jugadores | 450 | 73 % (al azar sería 33 %) |
