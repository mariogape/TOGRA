# TOGRA — Informe de equilibrio y propuesta de reglas

> **Este informe está superado por [`matriz-final.md`](../matriz-final.md).** Se escribió antes de dos
> correcciones del autor (Ladrón y Mensajero solo sobre la última carta de cada pila; el Candado no se
> puede jugar yendo por delante), así que sus cifras de partida ya no son las del reglamento oficial, y
> antes de que existiera la nota de diversión validada (`../sistema-evaluacion.md`). Se conserva como
> registro del primer estudio. Su conclusión principal —menos territorios en mesa— se mantiene.

Noche del 12-12-2026. Unas 400 000 partidas simuladas entre IAs, en 17 baterías de experimentos.
Las fichas con todos los números están en `docs/historico/experimentos/`; se regeneran con `bash scripts/experimentos.sh`.

## 1. Resumen

Lo que pedías: estrategia ligera, lucha atractiva por cada territorio, poca ventaja para el primero que coloca,
que nadie se aburra por ver un territorio perdido, y nada complicado.

**Propuesta: un solo cambio. En mesa hay siempre 3 territorios, sea cual sea el número de jugadores.**
Todo lo demás se queda como está, con el Candado solo en inferioridad.

Es una regla más simple que la actual (desaparece la tabla «jugadores + 1») y es, con diferencia, lo que más
mejora la lucha. Con 4 jugadores:

| | Reglamento (5 territorios) | Propuesta (3 territorios) |
|---|---|---|
| Territorios disputados por 2 o más jugadores | 73 % | 88 % |
| Decididos por 2 puntos o menos | 47 % | 58 % |
| «Paseos» (sin rival o por 6 puntos o más) | 34 % | 21 % |
| Cambios de líder por territorio | 2,2 | 3,3 |
| Gana quien puso la primera carta | 57 % | 49 % |
| Gana quien inicia el desafío | 60 % | 48 % |
| Opciones al empezar el turno | 20 | 12 |
| Duración | 36 turnos (~18 min) | 40 turnos (~20 min) |

Con 2 jugadores no cambia nada (ya eran 3 territorios). Con 3 mejora algo y con 5 mejora mucho (sección 4.1).

**Lo que conviene no tocar**, porque es justo lo que mantiene las peleas vivas:

- Que puntúe cualquiera con cartas en el territorio. Con la regla del Word (solo quien tiene 4), los territorios
  reñidos caen del 49 % al 14 % y los paseos suben al 69 %.
- El bono de equilibrio a +5 y los bonos con una sola carta. Parecen excesivos, pero son el mecanismo que permite
  a quien llega tarde disputar un territorio. Bajarlos apaga la lucha.
- Las habilidades tal como están en el Word. «Solo cartas destapadas» y «Mensajero solo cartas propias» empeoran
  la lucha; no las recomiendo.

**Lo que no aporta lo suficiente para su coste en reglas:** victoria por puntos o con canje, las tres cartas nuevas,
cambiar el tamaño de la mano y robar carta al perder.

**Segundo cambio, si quieres simplificar:** dejar solo dos bonos, equilibrio (+5) y todo del color del territorio
(+4). Hay menos que explicar y las peleas salen algo más reñidas (secciones 8 y 9).

**Puntos abiertos que solo puedes decidir tú** (sección 9): el Candado en inferioridad casi no bloquea, hay dos
opciones si quieres todavía más pelea (desafío a 3 cartas o dos turnos de respuesta) y, con 2 jugadores, una carta
extra para quien no empieza corrige la ventaja del primer jugador (53 % → 49 %).

## 2. Cómo se ha medido

- **Jugadores:** IA ISMCTS con 300 simulaciones por jugada (400 en las validaciones finales). No ve cartas ocultas.
- **Tamaño:** 1000 partidas por configuración y número de jugadores en las baterías de exploración; 2000–3000 en
  las validaciones. Todas las configuraciones de una batería juegan con las mismas semillas.
- **Robustez:** las comparaciones clave se repitieron con una IA más simple (heurística, 3000 partidas) y con una
  más fuerte (1200 simulaciones). Las conclusiones no cambian (sección 7).
- **Duración en minutos:** estimada a medio minuto por turno. Es una referencia, no una medida.

Con 1000 partidas, el margen de error de un porcentaje es de unos ±3 puntos. Las diferencias pequeñas entre filas
no son fiables; las que cito en el texto son grandes o están repetidas en varias baterías.

### Las métricas

| Métrica | Qué mide | Para tus objetivos |
|---|---|---|
| Disputados | Territorios resueltos con cartas de 2 o más jugadores | Más es mejor |
| Reñidos | Disputados y decididos por 2 puntos o menos | Más es mejor: nadie lo veía perdido |
| Paseos | Sin rival, o ganados por 6 puntos o más | Menos es mejor: son los territorios «aburridos» |
| Cambios de líder | Veces que cambia quién va ganando un territorio | Más es mejor: tira y afloja |
| Gana el primero en colocar | El territorio lo gana quien puso la primera carta | Cerca de 1 / jugadores presentes |
| Gana el iniciador | El desafío lo gana quien lo proclamó | Algo por encima de lo justo, no mucho más |
| Vuelcos | Gana alguien distinto de quien iba ganando al proclamarse | Mide si el turno de respuesta sirve |
| Cartas perdidas | Cartas en pilas que no ganaron su territorio | Coste de pelear |
| 1.er conquistador gana | Quien conquista primero acaba ganando la partida | Bola de nieve |
| Ventaja del 1.er jugador | Victorias del primer jugador frente a lo esperado | Equilibrio entre asientos |
| Opciones por turno | Combinaciones de carta y territorio al empezar el turno | Complejidad de la decisión |
| Habilidad | Victorias de la IA fuerte contra la heurística | Si la estrategia importa |

## 3. Punto de partida: el reglamento actual

Reglamento con las aclaraciones del autor y el Candado solo en inferioridad. 2000 partidas por fila.

| Jugadores | Turnos | Min | 1.er jugador | 1.er conq. gana | Disputados | Reñidos | Paseos | Cambios de líder | 1.º coloca gana | Iniciador gana | Cartas perdidas |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 19,6 | 10 | 53 % (esperado 50) | 71 % | 75 % | 38 % | 37 % | 2,1 | 57 % | 57 % | 38 % |
| 3 | 27,9 | 14 | 34,7 % (33,3) | 48 % | 74 % | 46 % | 34 % | 2,3 | 54 % | 55 % | 43 % |
| 4 | 36,4 | 18 | 24,7 % (25) | 37 % | 72 % | 47 % | 35 % | 2,2 | 58 % | 61 % | 43 % |
| 5 | 44,4 | 22 | 20,8 % (20) | 31 % | 73 % | 48 % | 34 % | 2,2 | 59 % | 64 % | 43 % |

Lectura:

- **Equilibrio entre asientos:** bueno con 3, 4 y 5. Con 2 el primer jugador gana algo más de lo justo: el 53 % (sección 9).
- **Todas las partidas acaban por conquista**, sin empates.
- **Uno de cada tres territorios es un paseo** y uno de cada cuatro no lo disputa nadie. Es el punto débil.
- **El primero en colocar gana el 54–59 %** de los territorios. No es escandaloso, pero con IA fuerte y 4 jugadores
  sube al 66 % (sección 7): los buenos jugadores evitan pelear cuando sobran territorios.
- **Con 2 jugadores hay bola de nieve:** quien conquista el primer territorio gana el 71 % de las partidas.

## 4. Qué enciende la lucha y qué la apaga

Las tablas son a 4 jugadores salvo que se indique. La fila del reglamento va en negrita.

### 4.1 Territorios en mesa: la palanca principal

| Jugadores | Territorios | Reñidos | Paseos | Cambios de líder | 1.º coloca gana | Iniciador gana | Opciones | Turnos |
|---|---|---|---|---|---|---|---|---|
| 2 | 2 | 44 % | 29 % | 2,8 | 55 % | 50 % | 8 | 20,5 |
| 2 | **3** | 41 % | 35 % | 2,1 | 55 % | 54 % | 12 | 19,6 |
| 2 | 4 | 40 % | 40 % | 1,8 | 57 % | 57 % | 17 | 19,1 |
| 3 | 3 | 51 % | 25 % | 2,8 | 49 % | 47 % | 12 | 28,9 |
| 3 | **4** | 49 % | 30 % | 2,4 | 51 % | 51 % | 16 | 27,7 |
| 4 | 3 | 57 % | 20 % | 3,2 | 47 % | 47 % | 12 | 40,1 |
| 4 | 4 | 51 % | 29 % | 2,6 | 54 % | 56 % | 16 | 37,1 |
| 4 | **5** | 49 % | 32 % | 2,3 | 55 % | 59 % | 20 | 36,6 |
| 5 | 3 | 65 % | 13 % | 4,0 | 43 % | 41 % | 11 | 51,7 |
| 5 | 4 | 56 % | 24 % | 2,9 | 51 % | 53 % | 16 | 46,9 |
| 5 | **6** | 51 % | 30 % | 2,4 | 55 % | 60 % | 24 | 44,9 |

Cuantos menos territorios, más pelea, menos ventaja para el primero y menos opciones que mirar en cada turno.
El coste: las partidas se alargan un poco (4 turnos con 4 jugadores, 7 con 5) y se pierden más cartas, porque
más jugadores pelean por lo mismo.

Con 5 jugadores y 3 territorios la partida dura unos 26 minutos, dentro de los 20–35 de la caja. Responde a la duda
del feedback: no hace falta limitar el juego a 4 jugadores.

### 4.2 Cartas para proclamar el desafío

| Cartas | Reñidos | Paseos | Cambios de líder | 1.º coloca gana | Iniciador gana | Vuelcos | Turnos |
|---|---|---|---|---|---|---|---|
| 3 | 58 % | 24 % | 2,2 | 45 % | 46 % | 52 % | 26,3 |
| **4** | 49 % | 32 % | 2,3 | 55 % | 59 % | 40 % | 36,6 |
| 5 | 40 % | 40 % | 2,8 | 58 % | 67 % | 31 % | 48,5 |

Subir a 5 cartas (idea del feedback) va en contra de lo que buscas: partidas un 30 % más largas, más paseos y más
ventaja para quien inicia. Bajar a 3 hace las peleas más reñidas y las partidas más cortas (sección 9).

### 4.3 Quién puntúa y cuándo hay bono

| Regla | Reñidos | Paseos | Cambios de líder | 1.º coloca gana | Iniciador gana |
|---|---|---|---|---|---|
| **Puntúa cualquiera con cartas** | 49 % | 32 % | 2,3 | 55 % | 59 % |
| Hacen falta 2 cartas | 42 % | 45 % | 1,8 | 54 % | 59 % |
| Hacen falta 3 cartas | 30 % | 51 % | 1,2 | 58 % | 63 % |
| Hacen falta 4 cartas (Word) | 14 % | 69 % | 0,5 | 46 % | 63 % |
| Una carta sola no tiene bono | 32 % | 54 % | 1,8 | 65 % | 68 % |

Tu aclaración («con 3 cartas todavía lo puedes ganar») es una de las mejores decisiones del reglamento.
Con la regla literal del Word las partidas además se alargan a 52 turnos.

### 4.4 Los bonos

| Bonos | Reñidos | Paseos | Cambios de líder | 1.º coloca gana | Iniciador gana | Ganador con equilibrio |
|---|---|---|---|---|---|---|
| **Equilibrio +5** | 49 % | 32 % | 2,3 | 55 % | 59 % | 56 % |
| Equilibrio +4 | 40 % | 43 % | 1,7 | 65 % | 72 % | 38 % |
| Equilibrio +3 | 34 % | 47 % | 1,4 | 69 % | 77 % | 30 % |
| Equilibrio +2 | 32 % | 48 % | 1,3 | 71 % | 80 % | 22 % |
| Equilibrio +6 | 52 % | 28 % | 2,8 | 48 % | 49 % | 66 % |
| Todo local +4 y monocolor +3 | 52 % | 28 % | 2,3 | 54 % | 59 % | 47 % |
| Mayoría local +2 | 39 % | 44 % | 1,8 | 64 % | 70 % | 43 % |

El equilibrio aparece en más de la mitad de las pilas ganadoras y una sola Road Alliance vale 7. Aun así, bajarlo
es contraproducente: es lo que permite a una pila pequeña plantar cara a una grande. Si quieres que el equilibrio
no sea tan dominante sin apagar la lucha, la vía es subir los bonos de color (+4 y +3), no bajar el equilibrio.

### 4.5 La mano

| Mano inicial | Reñidos | Paseos | Opciones por turno | Ventaja del 1.er jugador con 2 jugadores |
|---|---|---|---|---|
| 3 | 49 % | 32 % | 16 | mayor |
| **4** | 49 % | 32 % | 20 | — |
| 5 | 49 % | 33 % | 24 | similar |
| 6 | 50 % | 32 % | 27 | similar |

La mano apenas influye en la lucha. Solo cambia cuántas opciones hay que mirar. Con 3 cartas, a 2 jugadores, el
primer jugador sale más favorecido. Recomiendo dejarla en 4.

### 4.6 El Candado

| Regla del Candado | Reñidos | Paseos | Cambios de líder | 1.º coloca gana | Iniciador gana |
|---|---|---|---|---|---|
| Bloquea siempre (Word) | 45 % | 37 % | 1,8 | 61 % | 65 % |
| **Solo en inferioridad** | 49 % | 32 % | 2,3 | 55 % | 59 % |
| Inferioridad contando el propio Candado | 48 % | 33 % | 2,3 | 56 % | 61 % |

Tu regla de la inferioridad mejora la lucha: el Candado libre lo usaba sobre todo quien iba por delante para
asegurar su territorio. Pero tiene un efecto secundario que conviene que conozcas (sección 6).

### 4.7 Las habilidades

| Variante | Reñidos | Paseos | Cambios de líder | 1.º coloca gana | Iniciador gana |
|---|---|---|---|---|---|
| **Reglamento** | 49 % | 32 % | 2,3 | 55 % | 59 % |
| Ladrón y Mensajero solo sobre cartas destapadas (feedback) | 39 % | 42 % | 1,9 | 61 % | 69 % |
| Mensajero solo mueve cartas propias (texto impreso) | 41 % | 43 % | 1,8 | 61 % | 66 % |
| Mensajero mueve cartas de valor 1 o 2 | 51 % | 31 % | 2,5 | 54 % | 58 % |
| Ojeador: la otra carta al fondo del mazo (texto impreso) | 49 % | 33 % | 2,3 | 54 % | 58 % |

Limitar el Ladrón y el Mensajero a las cartas destapadas protege a quien va por delante. Además añade un concepto
(tapada o destapada) que hoy el juego no necesita. No lo recomiendo. Conviene corregir el texto impreso del
Mensajero («your Influence cards»), que describe la versión peor.

### 4.8 Otras ideas probadas

| Variante | Reñidos | Paseos | Cambios de líder | 1.º coloca gana | Iniciador gana | Turnos |
|---|---|---|---|---|---|---|
| **Reglamento** | 49 % | 32 % | 2,3 | 55 % | 59 % | 36,9 |
| Quien pierde un desafío roba 1 carta | 50 % | 31 % | 2,3 | 55 % | 57 % | 36,4 |
| Quien pierde roba 2 cartas | 52 % | 30 % | 2,3 | 54 % | 57 % | 36,8 |
| Dos turnos de respuesta por rival | 60 % | 22 % | 3,3 | 46 % | 47 % | 40,4 |

Robar al perder no cambia nada: no merece una regla. Dar dos turnos de respuesta sí anima mucho la lucha (sección 9).

## 5. Formas de ganar

El feedback no define del todo los puntos. He usado esto: al resolverse un desafío, cada jugador con cartas allí
suma la fuerza de su pila, y el ganador 3 puntos más.

| Forma de ganar | Jugadores | Turnos | Min | Disputados | Reñidos | Paseos | Iniciador gana | Vuelcos |
|---|---|---|---|---|---|---|---|---|
| **2 territorios** | 2 | 19,6 | 10 | 76 % | 41 % | 35 % | 54 % | 43 % |
| 3 territorios | 2 | 30,4 | 15 | 80 % | 45 % | 31 % | 48 % | 49 % |
| 40 puntos | 2 | 32,3 | 16 | 93 % | 49 % | 20 % | 58 % | 39 % |
| 3 territorios, 15 puntos = 1 territorio | 2 | 19,8 | 10 | 79 % | 40 % | 34 % | 57 % | 41 % |
| **2 territorios** | 4 | 36,6 | 18 | 76 % | 49 % | 32 % | 59 % | 40 % |
| 3 territorios | 4 | 59,6 | 30 | 77 % | 50 % | 31 % | 56 % | 42 % |
| 40 puntos | 4 | 56,5 | 28 | 97 % | 53 % | 18 % | 68 % | 29 % |
| 30 puntos | 4 | 44,3 | 22 | 96 % | 52 % | 19 % | 69 % | 29 % |
| 30 puntos, solo puntúa el ganador | 4 | 59,1 | 30 | 76 % | 49 % | 31 % | 55 % | 43 % |
| 3 territorios, 15 puntos = 1 territorio | 4 | 38,6 | 19 | 88 % | 50 % | 24 % | 63 % | 35 % |

- **Por puntos:** casi todos los territorios se disputan, porque cualquier carta puntúa aunque pierda. Es el mejor
  remedio contra «ya no puedo ganar este territorio». Pero la gente entra a sumar, no a ganar: el iniciador gana
  más (68 %) y hay menos vuelcos (29 %). La partida se alarga un 50 % y hay que llevar la cuenta de puntos.
- **Con canje:** dura lo mismo que ahora y sube la participación con 3 y 4 jugadores. Es la más interesante de las
  tres, pero también obliga a anotar puntos y a explicar el canje.
- **Solo puntúa el ganador:** equivale a jugar a territorios con más contabilidad. Descartada.
- **A 3 territorios:** con 2 jugadores alarga la partida a un cuarto de hora y reduce la bola de nieve (71 % → 66 %).
  Con 4 se va a media hora y con 5 se acaban los territorios.

Con 3 territorios en mesa se consigue más lucha que con los puntos y sin anotar nada. Mi recomendación es seguir
ganando por territorios.

## 6. Las cartas

### Cartas actuales

Ventaja del ganador: cuánto más juega cada carta quien acaba ganando (1,00 = neutro). 2000 partidas por columna.

| Carta | 2 jugadores | 4 jugadores |
|---|---|---|
| Road Alliance (2 flexibles) | 1,13 | 1,18 |
| Capitulations, Courts of the Tagus (valor 3, bicolor) | 1,10–1,13 | 1,11–1,14 |
| Warden, Steelmaster (valor 3) | 1,04–1,06 | 1,05–1,10 |
| Ladrones | 1,08–1,09 | 0,98–1,03 |
| Cartographer, Forge, Silk Guild (valor 2) | 0,95–1,01 | 0,98–1,02 |
| Royal Interpreter | 0,96 | 0,96 |
| Mensajeros | 0,94–0,96 | 0,93–0,97 |
| Ojeadores | 0,92–0,94 | 0,92–0,96 |
| Candados | 0,85 | 0,83–0,84 |

El mazo está razonablemente equilibrado: todo queda entre 0,83 y 1,18. Dos observaciones:

- **Road Alliance es la mejor carta del juego**, porque sus 2 puntos flexibles dan el equilibrio casi solos.
  No es un problema: hay 4 copias y su fuerza es precisamente la que mantiene vivas las peleas.
- **El Candado es la peor carta, con diferencia**, y la causa es la regla de la inferioridad.

### El Candado en inferioridad casi no bloquea

| Jugadores | Bloqueos por partida | Veces que se juega sin efecto |
|---|---|---|
| 2 (reglamento) | 0,6 | 69 % |
| 4 (reglamento) | 0,9 | 74 % |
| 4 (propuesta, 3 territorios) | 1,8 | 56 % |

Hay 8 Candados en el mazo. Con 2 jugadores, siete de cada diez veces que alguien juega uno no bloquea nada: se
queda en una carta de 1 punto. La regla hace lo que querías (mejora la lucha), pero deja una carta poco emocionante.
Con 3 territorios en mesa el problema se reduce a la mitad, porque hay más gente en cada territorio.

Alternativas probadas, todas sin efecto apreciable en la lucha:

| Regla | Bloqueos por partida (2 / 4 jug.) | Sin efecto (2 / 4 jug.) |
|---|---|---|
| **Menos cartas que cada rival** | 0,6 / 1,8 | 72 % / 56 % |
| Menos cartas que algún rival | 0,6 / 2,4 | 72 % / 44 % |
| Si vas perdiendo el territorio (por fuerza) | 0,3 / 1,8 | 85 % / 56 % |
| Inferioridad o igualdad de cartas | 0,8 / 2,9 | 60 % / 35 % |

### Cartas nuevas del feedback

Cada una se añadió con 4 copias (2 por ciudad) al mazo de 62.

| Carta | Reñidos | Paseos | Cambios de líder | Iniciador gana | Veredicto |
|---|---|---|---|---|---|
| **Sin cartas nuevas** | 49 % | 32 % | 2,3 | 59 % | |
| Volteador (boca abajo vale 1) | 51 % | 30 % | 2,5 | 56 % | Leve mejora |
| Volteador (boca abajo vale 0) | 52 % | 29 % | 2,6 | 55 % | Leve mejora |
| Alguacil | 49 % | 32 % | 2,4 | 58 % | Sin efecto |
| Heraldo | 48 % | 32 % | 2,3 | 60 % | Sin efecto o peor |
| Las tres | 52 % | 29 % | 2,5 | 58 % | Leve mejora |

- **Volteador:** es la única que ayuda, y es la más «Critters at War». Si quieres añadir una carta, que sea esta,
  con la carta boca abajo valiendo 0. Pide una regla nueva (qué vale una carta boca abajo).
- **Alguacil:** no mueve ninguna métrica y es la más enrevesada (decide el rival en mitad de tu turno).
- **Heraldo:** recorta el turno de respuesta, justo lo contrario de favorecer la lucha.

Con solo 4 copias en 66 cartas el efecto de cualquier carta es pequeño. Ninguna justifica por sí sola el coste de
explicarla.

## 7. ¿Se sostienen las conclusiones con otros jugadores?

La misma comparación (reglamento contra 3 territorios, 4 jugadores) con tres niveles de IA:

| IA | Reglas | Disputados | Reñidos | Paseos | Cambios de líder | 1.º coloca gana | Iniciador gana |
|---|---|---|---|---|---|---|---|
| Heurística | Reglamento | 76 % | 48 % | 32 % | 3,8 | 46 % | 53 % |
| Heurística | 3 territorios | 94 % | 61 % | 15 % | 5,5 | 39 % | 42 % |
| ISMCTS 300 | Reglamento | 74 % | 49 % | 33 % | 2,3 | 54 % | 58 % |
| ISMCTS 300 | 3 territorios | 89 % | 59 % | 19 % | 3,3 | 45 % | 46 % |
| ISMCTS 1200 | Reglamento | 63 % | 41 % | 44 % | 1,7 | 66 % | 69 % |
| ISMCTS 1200 | 3 territorios | 82 % | 53 % | 26 % | 3,0 | 56 % | 51 % |

La mejora aparece en los tres niveles. Y hay un aviso: **cuanto mejor se juega, peor sale el reglamento actual**.
Con la IA fuerte, quien llega primero a un territorio se lo lleva dos de cada tres veces y casi la mitad de los
territorios son paseos. Los jugadores expertos evitarán pelear mientras haya territorios libres.

### ¿Sigue importando jugar bien?

Victorias de la IA ISMCTS 300 contra la heurística (800 partidas):

| Reglas | 2 jugadores (azar: 50 %) | 4 jugadores, 1 contra 3 (azar: 25 %) |
|---|---|---|
| Reglamento | 60 % | 37 % |
| 3 territorios | 60 % | 36 % |
| 3 territorios + desafío a 3 cartas | 62 % | 38 % |
| 3 territorios + desafío a 3 cartas + ganar con 3 | 66 % | 39 % |
| 3 territorios + dos turnos de respuesta | 73 % | 50 % |

Ninguna propuesta convierte el juego en azar. Con 3 territorios la ventaja de jugar bien es la misma que ahora:
estrategia ligera, como querías.

## 8. Validación final

Las propuestas, con 2000 partidas por fila e IA de 400 simulaciones. Semillas distintas de las anteriores.

| Jugadores | Reglas | Turnos | Disputados | Reñidos | Paseos | Cambios de líder | 1.º coloca gana | Iniciador gana | Ganador con equilibrio |
|---|---|---|---|---|---|---|---|---|---|
| 2 | Reglamento = 3 territorios | 19,8 | 77 % | 41 % | 35 % | 2,2 | 56 % | 54 % | 59 % |
| 2 | + dos bonos (+5 y +4) | 19,6 | 79 % | 41 % | 37 % | 2,2 | 55 % | 55 % | 55 % |
| 2 | + Candado en inferioridad o igualdad | 19,8 | 75 % | 39 % | 38 % | 2,1 | 58 % | 57 % | 58 % |
| 3 | Reglamento (4 territorios) | 27,9 | 74 % | 46 % | 33 % | 2,3 | 54 % | 54 % | 56 % |
| 3 | **3 territorios** | 29,2 | 82 % | 52 % | 26 % | 2,9 | 49 % | 48 % | 60 % |
| 3 | + dos bonos (+5 y +4) | 29,3 | 87 % | 56 % | 22 % | 3,1 | 44 % | 44 % | 55 % |
| 3 | + Candado en inferioridad o igualdad | 29,0 | 83 % | 51 % | 26 % | 2,7 | 49 % | 49 % | 61 % |
| 4 | Reglamento (5 territorios) | 36,3 | 73 % | 47 % | 34 % | 2,2 | 57 % | 60 % | 53 % |
| 4 | **3 territorios** | 40,4 | 88 % | 58 % | 21 % | 3,3 | 49 % | 48 % | 61 % |
| 4 | + dos bonos (+5 y +4) | 40,7 | 92 % | 64 % | 16 % | 3,5 | 43 % | 43 % | 56 % |
| 4 | + Candado en inferioridad o igualdad | 39,6 | 89 % | 58 % | 19 % | 3,2 | 49 % | 47 % | 62 % |
| 5 | Reglamento (6 territorios) | 44,2 | 74 % | 48 % | 34 % | 2,2 | 57 % | 62 % | 53 % |
| 5 | **3 territorios** | 52,0 | 95 % | 62 % | 14 % | 3,9 | 44 % | 41 % | 66 % |
| 5 | + dos bonos (+5 y +3) | 51,7 | 96 % | 66 % | 12 % | 4,2 | 40 % | 38 % | 69 % |
| 5 | + Candado en inferioridad o igualdad | 51,0 | 97 % | 66 % | 11 % | 3,9 | 43 % | 40 % | 68 % |

Las filas de 5 jugadores son de 1000 partidas, y allí los dos bonos se probaron con el valor actual (+3).

Se confirma todo lo anterior. Con 3 territorios el equilibrio entre asientos sigue siendo bueno (la diferencia
entre el primer y el último jugador queda por debajo de 3 puntos con 3, 4 y 5 jugadores) y no hay empates.
El informe detallado de la propuesta, carta a carta, está en `docs/historico/simulaciones/propuesta.md`.

## 9. Decisiones que te dejo

**1. El Candado.** Funciona como querías, pero bloquea poco. Dos caminos:

- Dejarlo así: es una carta defensiva de nicho y no hace falta ninguna regla nueva.
- Permitirlo también en igualdad de cartas («si no vas por delante»). Bloquea un 50 % más a menudo y no cambia
  la lucha (sección 8). Es la alternativa que mejor funciona de las cuatro probadas.

Está como variante `candado-igualdad`.

**2. Si quieres aún más pelea**, hay dos opciones que se pueden sumar a los 3 territorios. Las dos funcionan;
elige por sensaciones en mesa.

| Con 4 jugadores | Reñidos | Paseos | Cambios de líder | Iniciador gana | Turnos | Coste |
|---|---|---|---|---|---|---|
| 3 territorios | 59 % | 19 % | 3,3 | 46 % | 40 | — |
| + desafío a 3 cartas | 66 % | 14 % | 3,0 | 36 % | 29 | Pilas de 3: menos margen para combinar |
| + desafío a 3 cartas y ganar con 3 territorios | 67 % | 12 % | 3,1 | 35 % | 50 | No sirve con 5 jugadores: se acaban los territorios |
| + dos turnos de respuesta por rival | 65 % | 15 % | 4,2 | 39 % | 46 | El desafío dura dos vueltas; hay que recordarlo |

Con desafío a 3 cartas, iniciar deja de dar ventaja (36 % con 2,7 jugadores por territorio es lo justo): puede
resultar frustrante para quien construye. Con dos turnos de respuesta gana más quien mejor juega (sección 7): más
estrategia, menos ligereza.

**3. Simplificar los bonos.** Quitar «monocolor no local» (+2) no cambia nada: solo aparece en el 3 % de las pilas
ganadoras. Quitar también «mayoría local» (+1) incluso mejora un poco la lucha. El juego quedaría con dos bonos:
equilibrio (+5) y todo del color del territorio, que conviene subir a +4 para que el equilibrio no domine tanto.
Menos que explicar, menos que contar y, con 3 y 4 jugadores, peleas algo más reñidas (sección 8).
Variantes `dos-bonos` y `scoring.bonus.allLocal:4`. Es el segundo cambio que haría, después de los 3 territorios.

**4. Con 2 jugadores.** Tres ajustes opcionales:

- **Ventaja del primer jugador.** Con 5000 partidas, el primero gana el 53,2 % (entre 51,9 y 54,6). Si quien no
  empieza recibe una carta más al repartir, queda en el 49,2 %: corregido. Solo con 2 jugadores; con 4 se pasa de
  largo y favorece al último. Variante `compensar-inicio`.
- **Jugar a 3 territorios** alarga la partida a un cuarto de hora y reduce la bola de nieve (71 % → 66 %).
- **Poner solo 2 territorios en mesa** hace las peleas más reñidas (paseos del 36 % al 29 %).

## 10. Límites de este estudio

- Lo miden IAs, no personas. No hay faroles, ni manías, ni mesa. Las tendencias son sólidas; los porcentajes
  exactos cambiarán con jugadores humanos.
- «Aburrimiento» y «atractivo» no se pueden medir directamente. Las métricas de lucha son la mejor aproximación
  que he encontrado, pero conviene confirmarlas jugando.
- La duración en minutos es una estimación a medio minuto por turno.
- Las cartas nuevas se probaron con las definiciones que yo les di (el feedback no las concreta) y con 4 copias.
- No se han probado: habilidades propias de cada territorio, ni el Candado «hasta que se tapa».

## 11. Cómo repetirlo o probar otras ideas

```bash
bash scripts/experimentos.sh                 # todas las baterías (varias horas)
bash scripts/experimentos.sh lucha combos    # solo algunas
GAMES=300 bash scripts/experimentos.sh mano  # más rápido, menos preciso

# Una comparación a medida
npm run sim -- --players 4 --games 1000 --bots ismcts:300 --brief \
  --configs oficial,tres-territorios,tres-territorios+dos-bonos
```

En la aplicación, la pantalla de inicio permite activar cualquiera de estas variantes para jugarlas.
