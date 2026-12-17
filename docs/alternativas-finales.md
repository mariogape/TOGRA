# TOGRA — Las tres alternativas finales

> **Nota del 17-12-2026.** Este documento es anterior a la versión de producción, que es el juego
> vigente (`PRODUCTION` en `src/rules/config.ts`). La versión de producción parte del «juego que describió
> el autor» (apartado 9) y lo cambia en varios puntos, que están descritos en el comentario de
> `PRODUCTION_CORE` de ese archivo. Sus mediciones están en [`evaluacion/`](evaluacion/).

16-12-2026. Tres juegos completos, con todas las decisiones tomadas (reglas, cartas y número de copias),
para probar en mesa. Salen de tres tandas nuevas de simulación —más de 80 juegos y unas 160 000 partidas— sobre
todo lo que ya estaba medido en [`matriz-final.md`](matriz-final.md). La nota es la de
[`sistema-evaluacion.md`](sistema-evaluacion.md), calculada con tu criterio: el canje cuenta como una
regla corriente y la sencillez pesa la mitad.

## 1. Las tres, de un vistazo

| | **A · Faroles** | **B · La del autor, afinada** | **C · Equilibrada con canje** |
|---|---|---|---|
| En una frase | La mejor en los números: información oculta y partidas cortas | Tu propuesta, con el cambio que le faltaba y sin contar turnos | Todo a la vista, puntos para todos y la más justa |
| **Nota (tu criterio)** | **9,2** | **8,9** | **9,0** |
| Nota del reglamento oficial | 6,4 | 6,4 | 6,4 |
| Cartas para el desafío | 4 (5 con 2 jugadores) | 5 | 4 (5 con 2 jugadores) |
| Respuesta al desafío | Dos turnos | Un turno, con dos cartas (una con 2 jugadores) | Dos turnos |
| Cómo se gana | 2 territorios | 3 territorios, con canje a 20 puntos | 3 territorios, con canje a 15 puntos |
| Carta tapada | Sí | Sí | No |
| Cartas nuevas | Volteador | Volteador y Alguacil | Volteador |
| Mazo | 66 cartas | 70 cartas | 66 cartas (el mismo que A) |
| Hay que contar turnos | Sí (girando el territorio) | No | Sí (girando el territorio) |
| Hay que apuntar puntos | No | Sí | Sí |
| Duración (2 / 3 / 4 / 5 jugadores) | 14 / 16 / 23 / 28 min | 14 / 19 / 25 / 31 min | 15 / 19 / 26 / 32 min |

| Pilar (0–10) | Reglamento | A | B | C |
|---|---|---|---|---|
| Lucha por los territorios | 3,6 | **9,9** | 9,7 | 9,6 |
| Pelear hasta el final | 5,1 | **9,3** | 9,2 | 8,6 |
| Justicia | 8,6 | 8,8 | 9,0 | **9,2** |
| Estrategia | 6,9 | **9,3** | 8,6 | 8,9 |
| Tensión | **9,3** | 8,6 | 8,5 | 9,0 |
| Sencillez | **8,7** | 7,8 | 6,6 | 7,7 |

Las tres llevan la lucha por los territorios de 3,6 a más de 9,5: con cualquiera de ellas se disputan
prácticamente todos los territorios (96–100 %) y entre la mitad y cuatro de cada cinco se deciden por
2 puntos o menos. Entre ellas las diferencias de nota son pequeñas; lo que cambia es **cómo se juega**,
y eso es lo que conviene probar.

**Cuál probaría primero.** La **B**, porque es la tuya y la única que no obliga a llevar la cuenta de
turnos. Después la **A**, que es la que mejor sale y la más corta. La **C** es la referencia sin
información oculta: sirve para saber si la carta tapada te compensa en mesa.

**Lo que comparten** (apartado 2): un territorio por jugador con máximo 3, Mensajero de cualquier valor,
solo dos bonos, Candado también en igualdad, 12 Ladrones y 12 Mensajeros, sin las cartas de 3 puntos
puras, y el Volteador con la carta volteada a 0 puntos.

## 2. Reglas comunes a las tres

Todo lo que no se cambia aquí sigue como en el reglamento oficial con tus correcciones.

### Preparación

- **Jugadores:** de 2 a 5.
- **Mano inicial:** 4 cartas cada uno. Empieza un jugador al azar; nadie recibe cartas de compensación.
- **Territorios en mesa:** 2 con dos jugadores; 3 con tres, cuatro o cinco. Los demás forman un mazo de
  territorios; cuando se conquista uno, se repone con el siguiente.

### Turno

1. Juega **una carta** de tu mano en un territorio, en tu pila. En un territorio no puede haber cartas de
   más de 4 jugadores, ni más cartas tuyas que el tope del desafío.
2. Aplica su **habilidad**, si la tiene. Es obligatoria.
3. Si con esa carta llegas al tope de cartas en ese territorio, **proclamas el desafío** (automático).
4. **Roba** 1 carta. Si el mazo se agota, se barajan los descartes.

### Desafío y puntuación

- Puntúa **todo el que tenga al menos una carta** en el territorio, aunque no haya llegado al tope.
- **Fuerza** = suma de los puntos de tus cartas + **un solo bono** (el mayor que cumplas):
  - **Equilibrio perfecto, +5:** tantos puntos naranjas como azules.
  - **Todo local, +3:** ningún punto del color contrario al del territorio.
  - No hay más bonos: desaparecen «monocolor no local» y «mayoría local».
- Los puntos flexibles cuentan como naranja o azul, punto a punto, como más te convenga.
- Gana el territorio la mayor fuerza. **Desempates:** mayor fuerza sin bono; después, más puntos del color
  del territorio; después, quien proclamó el desafío.
- Las cartas jugadas en el territorio se descartan.
- **Desafío forzado:** si un Mensajero rival te deja con el tope de cartas, el desafío es tuyo.

### Habilidades (las cuatro de siempre, con dos cambios)

| Habilidad | Regla |
|---|---|
| **Ojeador** | Mira las 2 primeras cartas del mazo, quédate 1 y descarta la otra. |
| **Ladrón** | Descarta la **última** carta de la pila de cualquier jugador, en cualquier territorio. |
| **Mensajero** | Trae a este territorio la **última** carta de una pila de cualquier jugador que esté en otro territorio, **valga lo que valga** (cambio: antes solo valor 1). Sigue siendo de su dueño. |
| **Candado** | Bloquea el territorio hasta que acabe el turno del jugador anterior a ti (una ronda): nadie juega en él, no le afectan habilidades y no se proclama desafío. Bloquea si tienes **menos o las mismas** cartas que cada rival presente (cambio: antes solo menos). No se puede jugar donde tienes más cartas que nadie. |

### Carta nueva en las tres: el Volteador

- **Volteador** (1 punto; 2 naranjas y 2 azules): da la vuelta a otra carta **destapada** de cualquier
  territorio, de cualquier jugador. Boca abajo **no vale ningún punto** y no tiene color ni habilidad. Si
  la carta ya estaba volteada, vuelve a su cara normal.
- «Destapada» es la última carta de una pila, igual que para el Ladrón y el Mensajero.

## 3. Las tres alternativas, completas

Cada una se lee junto con las reglas comunes del apartado 2. Las tablas por número de jugadores son de
la tanda de finalistas (800 partidas por columna; la columna de 2 jugadores, 1000, con el ajuste propio
de cada alternativa).

### Alternativa A · Faroles

**Nota 9,2.** Nadie sabe con seguridad quién va ganando un territorio, así que nadie lo da por perdido.

**Reglas propias**

- **Desafío a 4 cartas.** Con 2 jugadores, a 5.
- **Dos turnos de respuesta.** Tras proclamarse un desafío, cada rival juega dos turnos antes de que se
  resuelva; quien proclamó juega el suyo entre medias. Se resuelve la segunda vez que el turno vuelve a
  quien proclamó, antes de que juegue.
- **Se gana con 2 territorios.** No hay puntos que apuntar.
- **Carta tapada.** Al jugar una carta puedes ponerla boca abajo sin enseñarla, como mucho una por
  territorio. No aplica su habilidad, cuenta como una carta más (la última proclama el desafío) y se
  descubre al resolverse el desafío, donde puntúa con normalidad. El Ladrón puede descartarla y el
  Mensajero moverla, a ciegas. Un Candado tapado se puede jugar aunque vayas por delante.
- **Carta nueva:** Volteador.

**Mazo: 66 cartas**

| Carta | Puntos | Habilidad | Copias | En el original |
|---|---|---|---|---|
| Tagus Lookout | 1 naranja | Ojeador | 4 | 4 |
| Mirador Lookout | 1 azul | Ojeador | 4 | 4 |
| Toledo Emissary | 1 naranja | Mensajero | **6** | 4 |
| Sacromonte Guide | 1 azul | Mensajero | **6** | 4 |
| Alcázar Sentinel | 1 naranja | Candado | 4 | 4 |
| Alhambra Gatekeeper | 1 azul | Candado | 4 | 4 |
| Toledo Cutpurse | 1 naranja | Ladrón | **6** | 4 |
| Albayzín Shadow | 1 azul | Ladrón | **6** | 4 |
| Royal Interpreter | 1 flexible | — | 4 | 4 |
| Damascene Forge | 2 naranja | — | **2** | 4 |
| Albaicín Silk Guild | 2 azul | — | **2** | 4 |
| Cartographer | 1 naranja + 1 azul | — | 4 | 4 |
| Road Alliance | 2 flexible | — | 4 | 4 |
| Courts of the Tagus | 2 naranja + 1 azul | — | 3 | 3 |
| Capitulations | 1 naranja + 2 azul | — | 3 | 3 |
| ~~Toledo Steelmaster~~ | 3 naranja | — | **0** | 2 |
| ~~Warden of the Alhambra~~ | 3 azul | — | **0** | 2 |
| Toledo Trickster | 1 naranja | Volteador | **2** | nueva |
| Albayzín Trickster | 1 azul | Volteador | **2** | nueva |
| **Total** | | | **66** | 62 |

**Cómo sale con cada número de jugadores**

| Jugadores | **2** | **3** | **4** | **5** |
|---|---|---|---|---|
| Territorios en mesa | 2 | 3 | 3 | 3 |
| Cartas para proclamar el desafío | 5 | 4 | 4 | 4 |
| Duración (min) | 14 | 16 | 23 | 28 |
| Turnos | 27 | 32 | 45 | 56 |
| Territorios disputados | 98 % | 98 % | 99 % | 100 % |
| Territorios reñidos | 58 % | 77 % | 82 % | 84 % |
| Paseos | 12 % | 5 % | 3 % | 2 % |
| Se responde a un desafío rival | 79 % | 70 % | 69 % | 71 % |
| Cartas jugadas yendo por detrás | 50 % | 60 % | 69 % | 73 % |
| Jugadas a dos bandas | 42 % | 41 % | 39 % | 34 % |
| Quien proclama gana (lo justo) | 44 % (50 %) | 36 % (35 %) | 37 % (28 %) | 37 % (26 %) |
| El primero en colocar gana (lo justo) | 49 % (50 %) | 35 % (35 %) | 31 % (28 %) | 31 % (26 %) |
| Quien empieza gana de más (pp sobre el último) | −1 | +5 | +3 | −1 |
| Desequilibrio real entre asientos (pp) | 0,0 | 2,0 | 0,0 | 0,3 |
| Partidas sin ganador claro | 0 % | 0 % | 0 % | 0 % |
| Opciones por turno | 7,3 | 11,0 | 10,8 | 9,9 |
| Cartas tapadas por partida | 6,3 | 9,3 | 13,8 | 16,4 |
| Partidas en que se rebaraja el mazo | 0 % | 5 % | 57 % | 86 % |

**Puntos fuertes.** La lucha más alta de todo lo medido (9,9): con 4 jugadores el 82 % de los
territorios se decide por 2 puntos o menos y solo el 3 % son paseos. Junto con C es la que más premia
jugar bien, y es la más corta de las tres.

**Qué vigilar en mesa.** Con 4 y 5 jugadores, proclamar el desafío da cierta ventaja (37 % de victorias
cuando lo justo sería el 26–28 %); con 3 es neutro y con 2 da algo de desventaja (44 % frente al 50 %).
La IA no farolea, así
que la carta tapada debería dar aún más juego entre personas: es lo primero que hay que comprobar.

### Alternativa B · La del autor, afinada

**Nota 8,9.** Es tu propuesta —canje, carta tapada, Volteador, Alguacil, máximo 3 territorios, desafío
a 5, Mensajero de cualquier valor y dos bonos— con tres retoques: la respuesta con dos cartas, el canje a
20 y la carta volteada a 0.

**Reglas propias**

- **Desafío a 5 cartas**, con cualquier número de jugadores.
- **Un turno de respuesta, con dos cartas.** El desafío se resuelve la próxima vez que le toque a quien
  lo proclamó. En su turno, cada rival que juegue una carta en el territorio desafiado puede jugar una
  segunda carta en ese mismo territorio, y roba dos. **Con 2 jugadores se responde con una sola carta.**
- **Se gana con 3 territorios, con canje a 20 puntos.** Al resolverse un desafío, todos los que tienen
  cartas allí suman la fuerza de su pila; el ganador también, y además se lleva el territorio. Cada
  20 puntos cuentan como un territorio. Si varios llegan a 3 a la vez, gana quien más sume; si empatan,
  quien tenga más puntos sueltos; y si siguen empatados, quien acaba de conquistar.
- **Carta tapada**, igual que en A.
- **Cartas nuevas:** Volteador y Alguacil.
  - **Alguacil** (1 punto; 2 naranjas y 2 azules): elige la última carta de la pila de un rival, si vale
    1 punto. Ese rival debe llevarla a otro territorio donde pueda jugar; si no puede, se descarta. Si al
    moverla queda con 5 cartas, el desafío es suyo. No puede elegir una carta tapada.

**Mazo: 70 cartas**

| Carta | Puntos | Habilidad | Copias | En el original |
|---|---|---|---|---|
| Tagus Lookout | 1 naranja | Ojeador | 4 | 4 |
| Mirador Lookout | 1 azul | Ojeador | 4 | 4 |
| Toledo Emissary | 1 naranja | Mensajero | **6** | 4 |
| Sacromonte Guide | 1 azul | Mensajero | **6** | 4 |
| Alcázar Sentinel | 1 naranja | Candado | 4 | 4 |
| Alhambra Gatekeeper | 1 azul | Candado | 4 | 4 |
| Toledo Cutpurse | 1 naranja | Ladrón | **6** | 4 |
| Albayzín Shadow | 1 azul | Ladrón | **6** | 4 |
| Royal Interpreter | 1 flexible | — | 4 | 4 |
| Damascene Forge | 2 naranja | — | **2** | 4 |
| Albaicín Silk Guild | 2 azul | — | **2** | 4 |
| Cartographer | 1 naranja + 1 azul | — | 4 | 4 |
| Road Alliance | 2 flexible | — | 4 | 4 |
| Courts of the Tagus | 2 naranja + 1 azul | — | 3 | 3 |
| Capitulations | 1 naranja + 2 azul | — | 3 | 3 |
| ~~Toledo Steelmaster~~ | 3 naranja | — | **0** | 2 |
| ~~Warden of the Alhambra~~ | 3 azul | — | **0** | 2 |
| Toledo Trickster | 1 naranja | Volteador | **2** | nueva |
| Albayzín Trickster | 1 azul | Volteador | **2** | nueva |
| Toledo Bailiff | 1 naranja | Alguacil | **2** | nueva |
| Alhambra Bailiff | 1 azul | Alguacil | **2** | nueva |
| **Total** | | | **70** | 62 |

**Cómo sale con cada número de jugadores**

| Jugadores | **2** | **3** | **4** | **5** |
|---|---|---|---|---|
| Territorios en mesa | 2 | 3 | 3 | 3 |
| Cartas para proclamar el desafío | 5 | 5 | 5 | 5 |
| Duración (min) | 14 | 19 | 25 | 31 |
| Turnos | 28 | 38 | 51 | 61 |
| Territorios disputados | 96 % | 99 % | 100 % | 100 % |
| Territorios reñidos | 54 % | 69 % | 77 % | 77 % |
| Paseos | 16 % | 7 % | 5 % | 5 % |
| Se responde a un desafío rival | 77 % | 78 % | 80 % | 81 % |
| Cartas jugadas yendo por detrás | 47 % | 61 % | 70 % | 72 % |
| Jugadas a dos bandas | 39 % | 51 % | 48 % | 39 % |
| Quien proclama gana (lo justo) | 47 % (51 %) | 37 % (35 %) | 37 % (27 %) | 37 % (26 %) |
| El primero en colocar gana (lo justo) | 49 % (51 %) | 35 % (35 %) | 29 % (27 %) | 28 % (26 %) |
| Quien empieza gana de más (pp sobre el último) | −6 | −5 | +1 | −1 |
| Desequilibrio real entre asientos (pp) | 2,3 | 1,7 | 0,0 | 0,6 |
| Partidas sin ganador claro | 0 % | 0 % | 0 % | 0 % |
| Opciones por turno | 7,8 | 11,6 | 11,3 | 10,6 |
| Cartas tapadas por partida | 6,6 | 11,2 | 15,7 | 18,2 |
| Partidas en que se rebaraja el mazo | 0 % | 19 % | 77 % | 93 % |

**Puntos fuertes.** Es la que más juego a dos bandas da (51 % de las jugadas con 3 jugadores) y en la
que más se responde a los desafíos (cerca del 80 %). No hay que contar turnos: el desafío se resuelve
siempre a la vuelta siguiente.

**Qué vigilar en mesa.** Es la más cargada de reglas (sencillez 6,6) y la más larga con 5 jugadores
(31 minutos). Pensar pesa menos que en A y C (18 frente a 37–38 sobre 100): con dos cartas de respuesta,
echar cartas al territorio desafiado suele ser lo correcto sin más. Si el Alguacil estorba, quitarlo no
cambia la nota (9,0 sin él, con un mazo de 66 cartas); y sin Alguacil ni canje, tampoco (9,1).

### Alternativa C · Equilibrada con canje

**Nota 9,0.** Todo a la vista, sin cartas boca abajo, y con canje: quien pelea un territorio y lo pierde
se lleva sus puntos.

**Reglas propias**

- **Desafío a 4 cartas.** Con 2 jugadores, a 5.
- **Dos turnos de respuesta**, igual que en A.
- **Se gana con 3 territorios, con canje a 15 puntos.** Igual que en B, pero cada 15 puntos cuentan como
  un territorio.
- **Sin carta tapada.**
- **Carta nueva:** Volteador.

**Mazo: 66 cartas (el mismo que A)**

| Carta | Puntos | Habilidad | Copias | En el original |
|---|---|---|---|---|
| Tagus Lookout | 1 naranja | Ojeador | 4 | 4 |
| Mirador Lookout | 1 azul | Ojeador | 4 | 4 |
| Toledo Emissary | 1 naranja | Mensajero | **6** | 4 |
| Sacromonte Guide | 1 azul | Mensajero | **6** | 4 |
| Alcázar Sentinel | 1 naranja | Candado | 4 | 4 |
| Alhambra Gatekeeper | 1 azul | Candado | 4 | 4 |
| Toledo Cutpurse | 1 naranja | Ladrón | **6** | 4 |
| Albayzín Shadow | 1 azul | Ladrón | **6** | 4 |
| Royal Interpreter | 1 flexible | — | 4 | 4 |
| Damascene Forge | 2 naranja | — | **2** | 4 |
| Albaicín Silk Guild | 2 azul | — | **2** | 4 |
| Cartographer | 1 naranja + 1 azul | — | 4 | 4 |
| Road Alliance | 2 flexible | — | 4 | 4 |
| Courts of the Tagus | 2 naranja + 1 azul | — | 3 | 3 |
| Capitulations | 1 naranja + 2 azul | — | 3 | 3 |
| ~~Toledo Steelmaster~~ | 3 naranja | — | **0** | 2 |
| ~~Warden of the Alhambra~~ | 3 azul | — | **0** | 2 |
| Toledo Trickster | 1 naranja | Volteador | **2** | nueva |
| Albayzín Trickster | 1 azul | Volteador | **2** | nueva |
| **Total** | | | **66** | 62 |

**Cómo sale con cada número de jugadores**

| Jugadores | **2** | **3** | **4** | **5** |
|---|---|---|---|---|
| Territorios en mesa | 2 | 3 | 3 | 3 |
| Cartas para proclamar el desafío | 5 | 4 | 4 | 4 |
| Duración (min) | 15 | 19 | 26 | 32 |
| Turnos | 30 | 37 | 51 | 63 |
| Territorios disputados | 98 % | 99 % | 100 % | 100 % |
| Territorios reñidos | 48 % | 68 % | 77 % | 77 % |
| Paseos | 22 % | 8 % | 5 % | 3 % |
| Se responde a un desafío rival | 82 % | 79 % | 80 % | 79 % |
| Cartas jugadas yendo por detrás | 48 % | 57 % | 67 % | 70 % |
| Jugadas a dos bandas | 41 % | 37 % | 35 % | 31 % |
| Quien proclama gana (lo justo) | 42 % (51 %) | 27 % (36 %) | 29 % (27 %) | 29 % (26 %) |
| El primero en colocar gana (lo justo) | 47 % (51 %) | 32 % (36 %) | 29 % (27 %) | 26 % (26 %) |
| Quien empieza gana de más (pp sobre el último) | +3 | −3 | +1 | −1 |
| Desequilibrio real entre asientos (pp) | 0,0 | 0,0 | 0,0 | 0,9 |
| Partidas sin ganador claro | 0 % | 0 % | 0 % | 0 % |
| Opciones por turno | 7,6 | 11,3 | 11,0 | 10,2 |
| Cartas tapadas por partida | 0,0 | 0,0 | 0,0 | 0,0 |
| Partidas en que se rebaraja el mazo | 0 % | 22 % | 84 % | 96 % |

**Puntos fuertes.** La más justa (9,2): los asientos quedan igualados con cualquier número de jugadores
y el primero en colocar carta en un territorio no saca ventaja. Es la que más usa las habilidades
(7 Ladrones y 7 Mensajeros con efecto por partida).

**Qué vigilar en mesa.** Con 3 jugadores, proclamar el desafío sale algo caro: quien proclama gana el
27 % de las veces cuando lo justo sería el 36 %. Si en mesa nadie quiere ser el primero en llegar a
4 cartas, el arreglo es el de 2 jugadores: desafío a 5. Es la más larga (32 minutos con 5 jugadores).

## 4. Para jugarlas en mesa

### Con el juego digital

En la pantalla de preparación, dentro de «Variantes de reglas», hay tres botones: **Alternativa A ·
Faroles**, **Alternativa B · La del autor, afinada** y **Alternativa C · Equilibrada con canje**. Cada uno
activa todas las reglas y el mazo de esa alternativa. Las cartas nuevas no tienen ilustración: salen con
una carta provisional con su nombre, sus puntos y el icono de la habilidad.

### Con las cartas físicas

**Mazo.** Las listas de cada alternativa dicen cuántas copias lleva cada carta. Para probar sin imprimir:

- En las tres salen del mazo las mismas 8 cartas: las 4 de 3 puntos puras (2 Toledo Steelmaster y
  2 Warden of the Alhambra), 2 Damascene Forge y 2 Albaicín Silk Guild.
- En las tres entran 12 cartas: 2 copias más de cada Ladrón y de cada Mensajero (8) y 4 Volteadores. En B,
  además, 4 Alguaciles. Las 8 cartas retiradas sirven de soporte con una pegatina o una funda; para el
  resto hace falta alguna carta de otro juego.
- A y C usan exactamente el mismo mazo: se pueden probar seguidas sin tocar las cartas.
- Volteador y Alguacil: carta de 1 punto (2 naranjas y 2 azules de cada uno), con el texto de su habilidad.

**Carta tapada y carta volteada son cosas distintas** (alternativas A y B). Para no confundirlas:

| | Cómo se pone | Quién sabe cuál es | Cuánto vale |
|---|---|---|---|
| **Tapada** (la juegas tú así) | Boca abajo y **derecha** | Solo su dueño | Lo que valga la carta, al descubrirse en el desafío |
| **Volteada** (por un Volteador) | Boca abajo y **girada de lado** | Todos la vieron antes | 0 puntos, sin color ni habilidad |

Un Volteador no puede elegir una carta tapada. Una carta tapada sí se puede robar (Ladrón) o mover
(Mensajero) a ciegas: quien la mueve no la mira y sigue tapada.

**Dos turnos de respuesta sin contar turnos** (alternativas A y C). El territorio lleva la cuenta:

1. Al proclamar, gira el territorio 90° **apuntando hacia ti**.
2. Cuando te vuelva a tocar, antes de jugar, gíralo otros 90° (queda del revés).
3. Cuando te vuelva a tocar otra vez, antes de jugar, se resuelve.

Cada jugador solo mira sus propios desafíos y solo al empezar su turno. Entre medias juegas tu turno
normal: no puedes añadir cartas a ese territorio si sigues teniendo el tope, pero sí reponer una que te
hayan quitado o usar una habilidad desde otro territorio.

**Un turno con dos cartas** (alternativa B). No hay nada que contar: el desafío se resuelve la próxima
vez que le toque a quien lo proclamó. En su turno, cada rival que juegue una carta **en el territorio
desafiado** puede jugar una segunda carta **en ese mismo territorio**; se aplica la habilidad de las dos,
y roba 2 cartas en lugar de 1. Si juega en otro territorio, es un turno normal.

**Canje** (alternativas B y C). Hace falta un papel o fichas. Al resolverse un desafío, cada jugador con
cartas en ese territorio suma la fuerza de su pila (puntos más bono); el ganador también, y además se
lleva el territorio. Cada vez que alguien llega al valor del canje (15 puntos en C, 20 en B), esos puntos
cuentan como un territorio más. Gana quien sume 3 entre territorios conquistados y canjeados.

## 5. Qué decide cada prueba en mesa

| Si al probarlas… | Entonces |
|---|---|
| La carta tapada gusta y no confunde | Quédate con A o B; descarta C |
| La carta tapada lía o alarga los turnos | C, o B sin carta tapada |
| Girar el territorio para llevar los dos turnos se olvida | B (un turno con dos cartas) |
| Responder con dos cartas se siente demasiado fuerte | A o C (dos turnos) |
| Apuntar puntos no molesta y anima a seguir peleando | B o C |
| Apuntar puntos estorba | A, o B sin canje (misma nota, 9,1) |
| Con 5 jugadores se hace larga | A (28 minutos), o cualquiera con el desafío a 4 cartas |
| El Alguacil apenas se nota | Quítalo de B: no cambia nada |

Las piezas son intercambiables: muchas de las combinaciones intermedias entre estas tres están medidas
en el apartado 6.

## 6. Cómo se ha llegado hasta aquí

Tres tandas de simulación, además de todo lo anterior (`matriz-final.md`). Las dos primeras son de
exploración: 300 partidas con 2, 3 y 4 jugadores por juego. La tercera repite los finalistas con otras
partidas, más muestra y hasta 5 jugadores.

Las notas de este documento usan **tu criterio** (`--perfil autor`): el canje cuenta como una regla
corriente y la sencillez pesa la mitad (7 % en vez de 14 %); lo que pierde se reparte entre lucha, pelear
hasta el final, justicia y estrategia. Con ese criterio el reglamento oficial saca un 6,4.

### Tanda 1: el núcleo de reglas (30 juegos)

Con lo ya decidido fijo (máximo 3 territorios, Mensajero de cualquier valor, dos bonos, Candado en
igualdad), se cruzan las cuatro decisiones abiertas: desafío a 4 o 5 cartas, la forma de responder, el
canje y la carta tapada.

| # | Configuración | **Nota** | ± | Frente al reglamento | Lucha | Hasta el final | Justicia | Estrategia | Tensión | Sencillez | Penalización | Defectos y avisos |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Desafío a 4 · 2 turnos · canje a 15 · sin tapada | **8,8** | 0,1 | +2,4 ✔ | 9,1 | 8,6 | 9,0 | 8,6 | 8,8 | 9,1 | — | — |
| 2 | Desafío a 4 · 2 turnos · sin canje · sin tapada | **8,8** | 0,0 | +2,4 ✔ | 9,0 | 8,0 | 9,1 | 8,8 | 9,1 | 9,8 | — | — |
| 3 | Desafío a 4 · 2 turnos · sin canje · carta tapada | **8,8** | 0,0 | +2,4 ✔ | 9,2 | 8,9 | 8,8 | 8,2 | 8,6 | 9,1 | — | — |
| 4 | Desafío a 5 · 1 turno con 2 cartas · canje a 20 · carta tapada | **8,7** | 0,1 | +2,3 ✔ | 9,2 | 9,3 | 8,6 | 7,9 | 8,4 | 8,3 | — | — |
| 5 | Desafío a 4 · 1 turno con 2 cartas · sin canje · carta tapada | **8,7** | 0,1 | +2,3 ✔ | 9,1 | 9,6 | 8,4 | 7,4 | 8,7 | 9,1 | — | — |
| 6 | Desafío a 5 · 2 turnos · canje a 20 · sin tapada | **8,7** | 0,0 | +2,3 ✔ | 8,8 | 8,1 | 8,7 | 8,9 | 8,7 | 9,0 | — | — |
| 7 | Desafío a 5 · 1 turno con 2 cartas · sin canje · carta tapada | **8,7** | 0,1 | +2,2 ✔ | 9,3 | 9,1 | 8,2 | 7,7 | 8,5 | 9,1 | — | — |
| 8 | Desafío a 5 · 2 turnos · sin canje · carta tapada | **8,6** | 0,1 | +2,2 ✔ | 9,4 | 8,4 | 8,0 | 8,5 | 8,4 | 9,1 | — | — |
| 9 | Desafío a 4 · 2 turnos · canje a 15 · carta tapada | **8,6** | 0,1 | +2,2 ✔ | 9,3 | 9,1 | 8,0 | 8,2 | 8,5 | 8,3 | — | — |
| 10 | Desafío a 5 · 2 turnos · canje a 15 · sin tapada | **8,6** | 0,1 | +2,2 ✔ | 8,8 | 8,3 | 8,4 | 8,8 | 8,6 | 9,1 | — | — |
| 11 | Desafío a 5 · 1 turno con 2 cartas · canje a 15 · carta tapada | **8,6** | 0,1 | +2,2 ✔ | 9,3 | 9,3 | 8,3 | 7,6 | 8,4 | 8,3 | — | — |
| 12 | Desafío a 5 · 2 turnos · canje a 20 · carta tapada | **8,6** | 0,0 | +2,2 ✔ | 9,4 | 8,6 | 8,1 | 8,5 | 8,4 | 8,3 | — | — |
| 13 | Desafío a 5 · 2 turnos · canje a 15 · carta tapada | **8,6** | 0,1 | +2,2 ✔ | 9,2 | 8,5 | 8,2 | 8,4 | 8,3 | 8,3 | — | — |
| 14 | Desafío a 4 · 1 turno con 2 cartas · canje a 15 · carta tapada | **8,6** | 0,1 | +2,1 ✔ | 9,1 | 9,7 | 8,2 | 7,1 | 8,6 | 8,3 | — | — |
| 15 | Desafío a 5 · 1 turno con 2 cartas · canje a 20 · sin tapada | **8,5** | 0,2 | +2,1 ✔ | 8,6 | 8,7 | 8,9 | 7,5 | 8,7 | 9,1 | — | — |
| 16 | Desafío a 5 · 2 turnos · sin canje · sin tapada | **8,5** | 0,1 | +2,1 ✔ | 8,2 | 7,4 | 9,0 | 8,9 | 8,8 | 9,8 | — | — |
| 17 | Desafío a 4 · 1 turno con 2 cartas · canje a 15 · sin tapada | **8,5** | 0,3 | +2,1 ✔ | 8,8 | 9,0 | 8,6 | 7,0 | 8,9 | 9,1 | — | — |
| 18 | Desafío a 4 · 1 turno con 2 cartas · sin canje · sin tapada | **8,4** | 0,2 | +2,0 ✔ | 9,0 | 8,7 | 7,8 | 7,1 | 9,2 | 9,8 | — | — |
| 19 | Desafío a 5 · 1 turno con 2 cartas · sin canje · sin tapada | **8,4** | 0,1 | +2,0 ✔ | 8,4 | 8,2 | 8,4 | 7,6 | 8,9 | 9,8 | — | — |
| 20 | Desafío a 4 · 1 turno · canje a 15 · sin tapada | **8,2** | 0,1 | +1,8 ✔ | 7,7 | 7,6 | 8,9 | 8,0 | 8,8 | 9,6 | — | — |
| 21 | Desafío a 4 · 1 turno · sin canje · carta tapada | **8,1** | 0,1 | +1,7 ✔ | 8,4 | 8,1 | 8,0 | 7,3 | 8,7 | 9,6 | — | — |
| 22 | Desafío a 5 · 1 turno · sin canje · carta tapada | **8,1** | 0,1 | +1,7 ✔ | 8,4 | 7,4 | 8,3 | 7,7 | 8,6 | 9,6 | — | — |
| 23 | Desafío a 4 · 1 turno · sin canje · sin tapada | **8,1** | 0,1 | +1,7 ✔ | 7,4 | 7,4 | 9,2 | 7,4 | 9,1 | 10,0 | — | — |
| 24 | Desafío a 5 · 1 turno con 2 cartas · canje a 15 · sin tapada | **8,1** | 0,5 | +1,7 ✔ | 8,9 | 8,9 | 8,6 | 7,1 | 8,7 | 9,1 | −0,4 | casi todo azar |
| 25 | Desafío a 4 · 1 turno · canje a 15 · carta tapada | **8,0** | 0,1 | +1,6 ✔ | 8,7 | 8,2 | 7,6 | 6,9 | 8,6 | 8,9 | — | — |
| 26 | Desafío a 5 · 1 turno · canje a 20 · carta tapada | **8,0** | 0,1 | +1,5 ✔ | 8,4 | 7,4 | 7,6 | 7,8 | 8,4 | 8,9 | — | — |
| 27 | Desafío a 5 · 1 turno · canje a 15 · carta tapada | **7,9** | 0,1 | +1,5 ✔ | 8,3 | 7,5 | 7,2 | 7,7 | 8,4 | 8,9 | — | — |
| 28 | Desafío a 5 · 1 turno · canje a 15 · sin tapada | **7,9** | 0,2 | +1,4 ✔ | 7,6 | 7,1 | 7,8 | 8,0 | 8,6 | 9,6 | — | — |
| 29 | Desafío a 5 · 1 turno · canje a 20 · sin tapada | **7,8** | 0,1 | +1,4 ✔ | 7,5 | 6,8 | 7,8 | 8,1 | 8,7 | 9,6 | — | — |
| 30 | Desafío a 5 · 1 turno · sin canje · sin tapada | **7,8** | 0,0 | +1,4 ✔ | 6,7 | 6,1 | 8,9 | 8,3 | 8,9 | 10,0 | — | — |
| 31 | Reglamento oficial | **6,4** | 0,1 | — | 3,5 | 5,1 | 8,3 | 7,2 | 9,0 | 9,0 | — | — |

- **La forma de responder es lo que más pesa.** Con un turno de respuesta normal, el mejor juego se queda
  en 8,2. Con dos turnos, o con un turno en el que se juegan dos cartas, todos los buenos pasan de 8,6.
- **«Un turno con dos cartas» necesita el desafío a 5.** A 4 cartas, responder con dos es demasiado:
  quien proclama gana solo el 27–33 % de las veces cuando lo justo sería el 40 %, y proclamar deja de
  compensar. A 5 cartas se equilibra (36–46 % frente al 38–42 %). Es la pareja natural de tu desafío a 5.
- **El desafío a 5 con un solo turno normal es el peor núcleo** (7,8): quien proclama gana el 58–62 %.
- **El canje ayuda donde falta respuesta** (un turno: 8,1 → 8,2) y sube «hasta el final» en todos (con dos
  turnos, de 8,0 a 8,6), sin tocar la nota total cuando el juego ya es bueno.
- **Canje a 15 o a 20 con desafío a 5:** casi iguales; a 20 sale algo mejor con carta tapada (8,7 frente
  a 8,6) y evita que una sola pila de 5 cartas valga un territorio entero.
- **La carta tapada sube la lucha y baja la justicia:** con ella los territorios reñidos pasan de 59 a 68 %,
  y quien proclama gana algo más.

### Tanda 2: cartas nuevas y composición del mazo (42 juegos)

Sobre los seis mejores núcleos se prueban el Volteador, el Alguacil y la carta tapada protegida; y sobre
los cuatro primeros, cinco composiciones de mazo.

| # | Configuración | **Nota** | ± | Frente al reglamento | Lucha | Hasta el final | Justicia | Estrategia | Tensión | Sencillez | Penalización | Defectos y avisos |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Desafío a 4 · 2 turnos · carta tapada + 12 Ladrones y Mensajeros + menos fuertes | **9,1** | 0,1 | +2,7 ✔ | 9,8 | 9,3 | 8,6 | 9,0 | 8,7 | 9,1 | — | — |
| 2 | Desafío a 4 · 2 turnos · canje a 15 + 12 Ladrones y 12 Mensajeros | **9,1** | 0,0 | +2,6 ✔ | 9,5 | 8,8 | 9,1 | 8,7 | 9,0 | 9,1 | — | — |
| 3 | Desafío a 4 · 2 turnos · carta tapada + 12 Ladrones y 12 Mensajeros | **9,0** | 0,0 | +2,6 ✔ | 9,6 | 9,3 | 8,8 | 8,6 | 8,6 | 9,1 | — | — |
| 4 | Desafío a 5 · 2 cartas · canje a 20 · carta tapada + 12 Ladrones y Mensajeros + menos fuertes | **9,0** | 0,1 | +2,6 ✔ | 9,7 | 9,5 | 8,7 | 8,6 | 8,4 | 8,3 | — | — |
| 5 | Desafío a 4 · 2 turnos · canje a 15 + sin cartas de 3 puras | **9,0** | 0,0 | +2,6 ✔ | 9,3 | 8,7 | 9,2 | 8,8 | 8,9 | 9,1 | — | — |
| 6 | Desafío a 5 · 2 cartas · canje a 20 · carta tapada + 12 Ladrones y 12 Mensajeros | **9,0** | 0,1 | +2,6 ✔ | 9,7 | 9,5 | 8,6 | 8,5 | 8,5 | 8,3 | — | — |
| 7 | Desafío a 4 · 2 turnos · canje a 15 + 12 Ladrones y Mensajeros + menos fuertes | **9,0** | 0,1 | +2,6 ✔ | 9,5 | 8,7 | 8,8 | 8,8 | 9,0 | 9,1 | — | — |
| 8 | Desafío a 4 · 2 turnos · canje a 15 + menos cartas fuertes | **9,0** | 0,1 | +2,5 ✔ | 9,3 | 8,7 | 9,0 | 8,6 | 9,0 | 9,1 | — | — |
| 9 | Desafío a 4 · 2 turnos · carta tapada + sin cartas de 3 puras | **8,9** | 0,0 | +2,5 ✔ | 9,5 | 9,1 | 8,7 | 8,5 | 8,5 | 9,1 | — | — |
| 10 | Desafío a 4 · 2 turnos · carta tapada + menos cartas fuertes | **8,9** | 0,1 | +2,5 ✔ | 9,6 | 9,2 | 8,3 | 8,6 | 8,6 | 9,1 | — | — |
| 11 | Desafío a 4 · 2 cartas · carta tapada + 12 Ladrones y Mensajeros + menos fuertes | **8,9** | 0,0 | +2,5 ✔ | 9,6 | 9,4 | 8,2 | 8,4 | 8,8 | 9,1 | — | — |
| 12 | Desafío a 4 · 2 turnos · canje a 15 + Volteador (vale 0) | **8,9** | 0,1 | +2,5 ✔ | 9,4 | 8,7 | 9,0 | 8,8 | 9,0 | 8,0 | — | — |
| 13 | Desafío a 5 · 2 cartas · canje a 20 · carta tapada + Volteador (vale 0) | **8,9** | 0,1 | +2,5 ✔ | 9,5 | 9,6 | 8,7 | 8,4 | 8,4 | 7,2 | — | — |
| 14 | Desafío a 4 · 2 turnos · carta tapada + Volteador (vale 0) | **8,9** | 0,0 | +2,5 ✔ | 9,4 | 9,2 | 8,8 | 8,6 | 8,6 | 8,0 | — | — |
| 15 | Desafío a 5 · 2 cartas · canje a 20 · carta tapada + Volteador (vale 0) + Alguacil | **8,9** | 0,1 | +2,5 ✔ | 9,5 | 9,4 | 8,7 | 8,8 | 8,4 | 6,7 | — | — |
| 16 | Desafío a 4 · 2 turnos · carta tapada + Volteador (vale 0) + Alguacil | **8,9** | 0,0 | +2,4 ✔ | 9,5 | 9,2 | 8,6 | 8,9 | 8,5 | 6,9 | — | — |
| 17 | Desafío a 5 · 2 cartas · canje a 20 · carta tapada + menos cartas fuertes | **8,9** | 0,1 | +2,4 ✔ | 9,5 | 9,4 | 8,5 | 8,2 | 8,4 | 8,3 | — | — |
| 18 | Desafío a 4 · 2 turnos · canje a 15 | **8,8** | 0,1 | +2,4 ✔ | 9,1 | 8,6 | 9,0 | 8,6 | 8,8 | 9,1 | — | — |
| 19 | Desafío a 4 · 2 cartas · carta tapada + menos cartas fuertes | **8,8** | 0,1 | +2,4 ✔ | 9,4 | 9,5 | 8,3 | 8,0 | 8,7 | 9,1 | — | — |
| 20 | Desafío a 4 · 2 cartas · carta tapada + 12 Ladrones y 12 Mensajeros | **8,8** | 0,0 | +2,4 ✔ | 9,4 | 9,6 | 8,4 | 7,9 | 8,7 | 9,1 | — | — |
| 21 | Desafío a 4 · 2 turnos · canje a 15 · carta tapada + Volteador (vale 0) + Alguacil | **8,8** | 0,1 | +2,4 ✔ | 9,5 | 9,2 | 8,6 | 8,9 | 8,5 | 6,7 | — | — |
| 22 | Desafío a 5 · 2 cartas · canje a 20 · carta tapada, protegida | **8,8** | 0,1 | +2,4 ✔ | 9,5 | 9,5 | 8,2 | 8,4 | 8,4 | 8,1 | — | — |
| 23 | Desafío a 4 · 2 turnos · canje a 15 + Alguacil | **8,8** | 0,1 | +2,4 ✔ | 9,2 | 8,6 | 8,8 | 8,9 | 8,9 | 8,0 | — | — |
| 24 | Desafío a 4 · 2 turnos · canje a 15 + Volteador (vale 0) + Alguacil | **8,8** | 0,0 | +2,4 ✔ | 9,4 | 8,6 | 8,9 | 8,9 | 9,0 | 6,9 | — | — |
| 25 | Desafío a 4 · 2 cartas · carta tapada, protegida | **8,8** | 0,1 | +2,4 ✔ | 9,2 | 9,7 | 8,4 | 8,0 | 8,6 | 8,9 | — | — |
| 26 | Desafío a 5 · 2 turnos · canje a 20 + Volteador (vale 0) | **8,8** | 0,0 | +2,4 ✔ | 9,2 | 8,5 | 8,8 | 9,0 | 8,8 | 7,9 | — | — |
| 27 | Desafío a 4 · 2 turnos · carta tapada | **8,8** | 0,0 | +2,4 ✔ | 9,2 | 8,9 | 8,8 | 8,2 | 8,6 | 9,1 | — | — |
| 28 | Desafío a 4 · 2 turnos · carta tapada, protegida | **8,8** | 0,1 | +2,4 ✔ | 9,4 | 9,2 | 8,1 | 8,6 | 8,4 | 8,9 | — | — |
| 29 | Desafío a 5 · 2 cartas · canje a 20 · carta tapada + sin cartas de 3 puras | **8,8** | 0,3 | +2,3 ✔ | 9,5 | 9,4 | 8,1 | 8,2 | 8,4 | 8,3 | — | — |
| 30 | Desafío a 4 · 2 cartas · carta tapada + Alguacil | **8,8** | 0,1 | +2,3 ✔ | 9,2 | 9,6 | 8,5 | 7,8 | 8,8 | 7,9 | — | — |
| 31 | Desafío a 5 · 2 turnos · canje a 20 + Volteador (vale 0) + Alguacil | **8,8** | 0,1 | +2,3 ✔ | 9,2 | 8,3 | 9,0 | 9,1 | 8,8 | 6,8 | — | — |
| 32 | Desafío a 4 · 2 cartas · carta tapada + Volteador (vale 0) | **8,8** | 0,1 | +2,3 ✔ | 9,4 | 9,7 | 8,1 | 8,0 | 8,7 | 7,9 | — | — |
| 33 | Desafío a 4 · 2 turnos · canje a 15 · carta tapada, protegida | **8,7** | 0,0 | +2,3 ✔ | 9,2 | 9,2 | 8,3 | 8,6 | 8,4 | 8,1 | — | — |
| 34 | Desafío a 4 · 2 turnos · carta tapada + Alguacil | **8,7** | 0,0 | +2,3 ✔ | 9,3 | 9,0 | 8,4 | 8,6 | 8,5 | 8,0 | — | — |
| 35 | Desafío a 4 · 2 cartas · carta tapada + sin cartas de 3 puras | **8,7** | 0,1 | +2,3 ✔ | 9,2 | 9,5 | 8,4 | 7,6 | 8,7 | 9,0 | — | — |
| 36 | Desafío a 4 · 2 turnos · canje a 15 · carta tapada + Volteador (vale 0) | **8,7** | 0,1 | +2,3 ✔ | 9,3 | 9,3 | 8,2 | 8,6 | 8,4 | 7,2 | — | — |
| 37 | Desafío a 4 · 2 turnos · carta tapada + 4 Candados (en vez de 8) | **8,7** | 0,0 | +2,3 ✔ | 9,3 | 9,2 | 8,3 | 7,9 | 8,6 | 9,1 | — | — |
| 38 | Desafío a 5 · 2 cartas · canje a 20 · carta tapada | **8,7** | 0,1 | +2,3 ✔ | 9,2 | 9,3 | 8,6 | 7,9 | 8,4 | 8,3 | — | — |
| 39 | Desafío a 4 · 2 cartas · carta tapada | **8,7** | 0,1 | +2,3 ✔ | 9,1 | 9,6 | 8,4 | 7,4 | 8,7 | 9,1 | — | — |
| 40 | Desafío a 4 · 2 turnos · canje a 15 + 4 Candados (en vez de 8) | **8,7** | 0,0 | +2,3 ✔ | 9,1 | 8,7 | 8,7 | 8,0 | 8,9 | 9,1 | — | — |
| 41 | Desafío a 4 · 2 cartas · carta tapada + Volteador (vale 0) + Alguacil | **8,7** | 0,0 | +2,3 ✔ | 9,4 | 9,6 | 8,1 | 8,2 | 8,7 | 6,8 | — | — |
| 42 | Desafío a 4 · 2 cartas · carta tapada + 4 Candados (en vez de 8) | **8,7** | 0,1 | +2,3 ✔ | 9,1 | 9,7 | 8,6 | 7,1 | 8,7 | 9,0 | — | — |
| 43 | Desafío a 5 · 2 turnos · canje a 20 | **8,7** | 0,0 | +2,3 ✔ | 8,8 | 8,1 | 8,7 | 8,9 | 8,7 | 9,0 | — | — |
| 44 | Desafío a 4 · 2 turnos · canje a 15 · carta tapada | **8,6** | 0,1 | +2,2 ✔ | 9,3 | 9,1 | 8,0 | 8,2 | 8,5 | 8,3 | — | — |
| 45 | Desafío a 5 · 2 cartas · canje a 20 · carta tapada + Alguacil | **8,6** | 0,1 | +2,2 ✔ | 9,3 | 9,1 | 8,4 | 8,1 | 8,4 | 7,2 | — | — |
| 46 | Desafío a 4 · 2 turnos · canje a 15 · carta tapada + Alguacil | **8,6** | 0,1 | +2,2 ✔ | 9,3 | 9,1 | 8,0 | 8,4 | 8,4 | 7,2 | — | — |
| 47 | Desafío a 5 · 2 cartas · canje a 20 · carta tapada + 4 Candados (en vez de 8) | **8,6** | 0,1 | +2,2 ✔ | 9,3 | 9,3 | 8,3 | 7,4 | 8,4 | 8,3 | — | — |
| 48 | Desafío a 5 · 2 turnos · canje a 20 + Alguacil | **8,4** | 0,1 | +2,0 ✔ | 8,7 | 7,9 | 8,1 | 9,1 | 8,8 | 7,9 | — | — |
| 49 | Reglamento oficial | **6,4** | 0,1 | — | 3,5 | 5,1 | 8,3 | 7,2 | 9,0 | 9,0 | — | — |

| Cambio | Efecto en la nota, según el núcleo |
|---|---|
| Volteador (la carta volteada vale 0) | +0,1 a +0,2 en todos |
| Alguacil | entre −0,3 y +0,1: neutro en conjunto |
| Volteador y Alguacil juntos | +0,2 en el núcleo de desafío a 5; en los demás, lo mismo que el Volteador solo |
| Carta tapada protegida en lugar de sin proteger | 0 a +0,1, con peor justicia |
| **12 Ladrones y 12 Mensajeros** | **+0,15 a +0,3 en todos** |
| Menos cartas fuertes (sin las de 3 puras, mitad de las de 2 puras) | +0,1 a +0,15 |
| Las dos cosas a la vez | +0,15 a +0,3: lo mismo que los 12 Ladrones y Mensajeros solos |
| Sin las cartas de 3 puntos puras | 0 a +0,2 |
| 4 Candados en vez de 8 | −0,15 a 0: peor |

- **El mazo se decide así:** 12 Ladrones y 12 Mensajeros siempre; los 8 Candados y los 8 Ojeadores se
  quedan; el Volteador entra con 4 copias. Quitar las cartas más fuertes suma poco por sí mismo, pero
  deja el mazo casi del mismo tamaño que el original, así que se aplica donde no resta.
- **El Alguacil solo entra en la alternativa B**, que es la tuya y donde junto al Volteador suma.

### Tanda 3: finalistas (8 juegos y el reglamento, 800 partidas, 2 a 5 jugadores)

Los tres juegos elegidos y sus variantes más cercanas, medidos desde cero con otras partidas.

| # | Configuración | **Nota** | ± | Frente al reglamento | Lucha | Hasta el final | Justicia | Estrategia | Tensión | Sencillez | Penalización | Defectos y avisos |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Faroles: desafío a 4 · 2 turnos · carta tapada · Volteador · 12 L y M · menos fuertes | **9,1** | 0,0 | +2,7 ✔ | 9,9 | 9,3 | 8,6 | 9,2 | 8,7 | 8,0 | — | — |
| 2 | Desafío a 5 · 2 cartas · carta tapada · Volteador · 12 L y M · menos fuertes (sin canje) | **9,1** | 0,0 | +2,7 ✔ | 9,8 | 9,5 | 8,6 | 8,9 | 8,7 | 8,0 | — | — |
| 3 | Autor afinada, sin Alguacil | **9,0** | 0,0 | +2,6 ✔ | 9,8 | 9,5 | 8,7 | 8,9 | 8,5 | 7,2 | — | — |
| 4 | Faroles, con todas las cartas fuertes | **9,0** | 0,0 | +2,6 ✔ | 9,7 | 9,3 | 8,6 | 8,8 | 8,6 | 8,0 | — | — |
| 5 | Equilibrada: desafío a 4 · 2 turnos · canje a 15 · Volteador · 12 L y M | **9,0** | 0,0 | +2,6 ✔ | 9,6 | 8,8 | 9,2 | 8,7 | 9,0 | 7,9 | — | — |
| 6 | Equilibrada, con menos cartas fuertes | **9,0** | 0,0 | +2,6 ✔ | 9,7 | 8,6 | 9,1 | 8,9 | 9,0 | 7,9 | — | — |
| 7 | Autor afinada: desafío a 5 · 2 cartas · canje a 20 · carta tapada · Volteador · Alguacil · 12 L y M · menos fuertes | **8,9** | 0,1 | +2,5 ✔ | 9,8 | 9,4 | 8,6 | 8,8 | 8,5 | 6,6 | — | — |
| 8 | Autor afinada, con todas las cartas fuertes | **8,8** | 0,0 | +2,4 ✔ | 9,7 | 9,5 | 8,6 | 8,3 | 8,5 | 6,7 | — | — |
| 9 | Reglamento oficial | **6,4** | 0,1 | — | 3,6 | 5,1 | 8,6 | 6,9 | 9,3 | 8,7 | — | — |

- **Se confirma lo explorado**, con partidas nuevas y también con 5 jugadores: los ocho finalistas quedan
  entre 8,8 y 9,1, frente al 6,4 del reglamento.
- **Quitar las cartas más fuertes compensa en A y en B** (+0,1 en las dos) y no cambia nada en C, así que
  las tres llevan el mismo criterio de mazo y A y C comparten mazo.
- **El Alguacil no mueve la nota de B** (8,9 con él, 9,0 sin él): se queda porque estaba en tu propuesta.
- **El canje tampoco** (B sin canje ni Alguacil: 9,1): los pilares de juego son idénticos; lo que cambia
  es la sencillez.

### Medidas principales de los finalistas

| Configuración | Disputados | Reñidos | Paseos | Cambios de líder | Responde al desafío | Juega por detrás | Descolgados | 1.º coloca (pp) | Iniciador (pp) | Asientos (pp) | Jugar bien | A dos bandas | Cartas a elegir | Ganador por detrás | Turnos | Opciones |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Faroles: desafío a 4 · 2 turnos · carta tapada · Volteador · 12 L y M · menos fuertes | 99 % | 76 % | 5 % | 4,37 | 73 % | 64 % | 20 % | 1 | 2 | 0,9 | 40 | 37 % | 3,9 | 54 % | 39 | 9,7 |
| Desafío a 5 · 2 cartas · carta tapada · Volteador · 12 L y M · menos fuertes (sin canje) | 99 % | 71 % | 7 % | 4,81 | 77 % | 62 % | 17 % | -0 | 0 | 0,4 | 22 | 42 % | 4,0 | 55 % | 42 | 10,2 |
| Autor afinada, sin Alguacil | 99 % | 69 % | 7 % | 4,79 | 82 % | 63 % | 18 % | 1 | 3 | 0,0 | 20 | 43 % | 4,0 | 56 % | 44 | 10,2 |
| Faroles, con todas las cartas fuertes | 99 % | 75 % | 6 % | 3,96 | 70 % | 63 % | 18 % | 3 | 6 | 0,9 | 36 | 36 % | 4,0 | 54 % | 38 | 9,8 |
| Equilibrada: desafío a 4 · 2 turnos · canje a 15 · Volteador · 12 L y M | 98 % | 68 % | 10 % | 4,92 | 78 % | 60 % | 28 % | 0 | -1 | 0,0 | 39 | 33 % | 4,1 | 60 % | 43 | 10,0 |
| Equilibrada, con menos cartas fuertes | 99 % | 68 % | 9 % | 5,37 | 80 % | 61 % | 31 % | -2 | -4 | 0,2 | 41 | 34 % | 4,1 | 60 % | 44 | 10,0 |
| Autor afinada: desafío a 5 · 2 cartas · canje a 20 · carta tapada · Volteador · Alguacil · 12 L y M · menos fuertes | 100 % | 69 % | 7 % | 5,00 | 81 % | 63 % | 19 % | 0 | 2 | 1,7 | 18 | 45 % | 4,1 | 55 % | 44 | 10,3 |
| Autor afinada, con todas las cartas fuertes | 99 % | 67 % | 8 % | 4,44 | 79 % | 62 % | 17 % | 3 | 5 | 0,3 | 15 | 43 % | 4,1 | 56 % | 43 | 10,4 |
| Reglamento oficial | 68 % | 38 % | 42 % | 1,99 | 37 % | 37 % | 27 % | 8 | 15 | 0,8 | 17 | 27 % | 4,1 | 57 % | 32 | 17,5 |

### El ajuste para 2 jugadores

Al mirar los finalistas jugador a jugador apareció un punto débil común: con 2 jugadores, quien proclama
el desafío ganaba solo el 36–39 % de las veces, cuando lo justo sería el 50 %. Con un único rival, toda
la respuesta cae sobre quien proclama. Se probaron arreglos solo para 2 jugadores (1000 partidas):

| Con 2 jugadores | Quien proclama gana | Nota de la partida de 2 |
|---|---|---|
| A, dos turnos y desafío a 4 | 37 % | 8,6 |
| A, un solo turno | 41 % | 8,4 |
| **A, dos turnos y desafío a 5** | **44 %** | **8,8** |
| B, respuesta con dos cartas | 36 % | 8,4 |
| **B, respuesta con una carta** | **47 %** | **8,4** |
| C, dos turnos y desafío a 4 | 39 % | 8,2 |
| C, un solo turno | 44 % | 8,0 |
| **C, dos turnos y desafío a 5** | **42 %** | **8,3** |

En negrita, lo que se ha adoptado: es lo que mejor nota da en cada alternativa, y acerca a quien proclama al 50 %.
En B, además, igualó los asientos (el desequilibrio baja de 4,6 a 2,3 puntos). El juego digital lo aplica
solo cuando la partida es de 2 jugadores.

### Comprobación con una IA más fuerte

Las tres alternativas se repitieron con una IA que busca cuatro veces más (ISMCTS 1200, 150 partidas con
2, 3 y 4 jugadores; sin la medida de «jugar bien», que depende del propio nivel, y sin el ajuste de
2 jugadores):

| | Reglamento | A | B | C |
|---|---|---|---|---|
| Nota con la IA de referencia | 6,4 | 9,2 | 8,9 | 9,0 |
| Nota con la IA fuerte | 5,8 | 8,8 | 8,8 | 8,8 |

Las dos filas no son comparables al decimal (cambian los números de jugadores y falta una medida), pero
la conclusión se sostiene: la distancia con el reglamento se mantiene, incluso crece, y las tres
alternativas quedan igualadas.

## 7. Límites

- **Juega una IA.** Las notas dicen qué reglas dan pie a pelear, remontar y elegir; no sustituyen a una
  partida entre personas. Para eso son estas tres.
- **La IA no farolea.** No ve las cartas tapadas de los rivales, pero tampoco intenta engañar. El valor
  de la carta tapada en mesa puede ser mayor que el medido.
- **Las tres notas son prácticamente iguales.** La diferencia entre 8,9 y 9,2 es real en las partidas
  simuladas, pero pequeña frente a lo que puede cambiar la experiencia en mesa.
- **«Jugar bien» es más bajo en B** (18 sobre 100, frente a 37–38). Mide cuánto gana la IA que busca
  frente a un bot que juega lo inmediato; con dos cartas de respuesta ese bot ya acierta casi siempre.
  Puede querer decir que B es algo más mecánica, o que la medida se queda corta con esa regla.
- **El ajuste de 2 jugadores está medido solo con 2 jugadores.** En la tabla de cada alternativa, la
  columna de 2 lleva el ajuste; las demás, no lo necesitan.
- **Lo que no se ha tocado:** mano de 4 cartas, 8 Ojeadores, 8 Candados, y el resto de cartas sin
  habilidad. Ninguno de esos cambios movía la nota en las pruebas anteriores.
- **Duelo por equipos:** no medido con estas reglas.

## 8. Cómo repetirlo

```bash
bash scripts/exploracion.sh final1        # núcleo de reglas
bash scripts/exploracion.sh final2        # cartas y mazo
node src/sim/evaluate.ts run --file scripts/listas/variantes-finalistas2.txt --players 2,3,4,5 --games 800 --skill 500 --seed 5151 --tag final2
node src/sim/evaluate.ts run --file scripts/listas/variantes-finales-2j.txt --players 2 --games 1000 --skill 500 --seed 5151 --tag final2-2j
npm run evaluar -- matrix --tag final2 --perfil autor
node scripts/ficha.ts "<variantes unidas con +>"   # reglas y lista de cartas de cualquier juego
```

## 9. Añadido el 16-12-2026: el juego que describió el autor

Después de ver las tres alternativas, el autor describió el juego que le gusta:

- Desafío a 5 cartas y **un turno normal** de respuesta.
- Se gana con 3 territorios, con **canje a 20**.
- **Cartas boca abajo que valen 1 punto flexible**, tanto las que juega uno tapadas como las que voltea
  un Volteador. Volteador y Alguacil incluidos.
- **Candado** también en igualdad y de **un solo turno**.

Lo que no mencionó se ha dejado como en las tres alternativas: máximo 3 territorios, Mensajero de
cualquier valor, dos bonos y el mazo de 12 Ladrones y 12 Mensajeros sin las cartas más fuertes (70
cartas). En el juego digital es el botón **«Juego del autor»**.

Para esta versión hubo que añadir una regla: **toda carta boca abajo vale 1 punto flexible**, sea cual sea.
Así en la mesa no hace falta distinguir tapadas de volteadas. El Volteador puede dar la vuelta a una
tapada: queda boca arriba y vuelve a valer lo suyo, sin aplicar su habilidad. El Alguacil también puede
elegirla, porque su valor (1) es conocido.

### Cómo sale

**Nota 8,7** (el reglamento, 6,4): lucha 9,4 · hasta el final 8,5 · justicia 8,8 · estrategia 8,7 ·
tensión 8,6 · sencillez 6,5. 600 partidas por número de jugadores.

| Jugadores | **2** | **3** | **4** | **5** |
|---|---|---|---|---|
| Duración (min) | 14 | 20 | 28 | 34 |
| Territorios disputados | 96 % | 96 % | 98 % | 99 % |
| Territorios reñidos | 50 % | 59 % | 66 % | 68 % |
| Paseos | 21 % | 17 % | 12 % | 11 % |
| Se responde a un desafío rival | 78 % | 68 % | 68 % | 69 % |
| Cartas jugadas yendo por detrás | 46 % | 53 % | 61 % | 64 % |
| Jugadas a dos bandas | 45 % | 46 % | 38 % | 30 % |
| Quien proclama gana (lo justo) | 43 % (51 %) | 49 % (38 %) | 47 % (30 %) | 46 % (28 %) |
| El primero en colocar gana (lo justo) | 50 % (51 %) | 43 % (38 %) | 39 % (30 %) | 36 % (28 %) |
| Quien empieza gana de más (pp) | −2 | +1 | +1 | −3 |
| Desequilibrio real entre asientos (pp) | 0,0 | 0,0 | 0,0 | 0,0 |
| Partidas sin ganador claro | 0 % | 0 % | 0 % | 0 % |
| Cartas tapadas por partida | 6,7 | 11,0 | 14,4 | 17,5 |

- **Pelea tanto como las alternativas** y los asientos quedan perfectamente igualados.
- **Quien proclama gana de más con 3, 4 y 5 jugadores** (46–49 % cuando lo justo sería el 28–38 %). Es el
  efecto de juntar desafío a 5 con un solo turno de respuesta; el mazo de 12 Ladrones y 12 Mensajeros lo
  deja en un nivel aceptable.
- **Con 5 jugadores dura 34 minutos**, en el límite.

### Qué aporta cada pieza

| # | Configuración | **Nota** | ± | Frente al reglamento | Lucha | Hasta el final | Justicia | Estrategia | Tensión | Sencillez | Penalización | Defectos y avisos |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | … con respuesta de dos cartas | **8,9** | 0,0 | +2,5 ✔ | 9,6 | 9,1 | 9,0 | 8,5 | 8,7 | 6,6 | — | — |
| 2 | … con el Candado de una ronda | **8,7** | 0,0 | +2,3 ✔ | 9,4 | 8,5 | 8,8 | 8,8 | 8,6 | 6,5 | — | — |
| 3 | Juego del autor | **8,7** | 0,0 | +2,3 ✔ | 9,4 | 8,5 | 8,8 | 8,7 | 8,6 | 6,5 | — | — |
| 4 | … con el Candado final proclamando el desafío al momento (territorio bloqueado) | **8,7** | 0,0 | +2,3 ✔ | 9,4 | 8,3 | 8,9 | 8,7 | 8,6 | 6,5 | — | — |
| 5 | … con el Candado final sin proclamar desafío | **8,6** | 0,0 | +2,2 ✔ | 9,2 | 8,4 | 8,8 | 8,6 | 8,7 | 6,5 | — | — |
| 6 | … con la carta tapada puntuando lo que vale | **8,6** | 0,0 | +2,2 ✔ | 9,6 | 8,2 | 8,4 | 8,7 | 8,5 | 6,6 | — | — |
| 7 | … sin cartas tapadas | **8,5** | 0,1 | +2,1 ✔ | 9,3 | 8,4 | 9,2 | 8,4 | 8,8 | 7,1 | −0,2 | partidas largas |
| 8 | … con el mazo original más las 8 cartas nuevas | **7,9** | 0,1 | +1,5 ✔ | 8,3 | 7,5 | 8,1 | 7,9 | 8,6 | 6,6 | — | — |
| 9 | Reglamento oficial | **6,4** | 0,1 | — | 3,6 | 5,1 | 8,5 | 6,7 | 9,3 | 8,6 | — | — |

- **El mazo es lo que más pesa: con el mazo original más las 8 cartas nuevas la nota cae a 7,9.** Quien
  proclama pasa a ganar el 52–56 % y los territorios reñidos bajan del 61 al 53 %. Los 12 Ladrones y
  12 Mensajeros y quitar las cartas fuertes valen 0,8 puntos en este juego.
- **La carta tapada de 1 punto funciona mejor aquí que la que puntúa lo que vale** (8,7 frente a 8,6): da
  menos ventaja a quien proclama (46 % frente a 52 %). Sin cartas tapadas baja a 8,5 y la partida de 5
  jugadores se alarga a 37 minutos.
- **Candado de un turno o de una ronda: igual** (8,7).
- **La respuesta con dos cartas subiría la nota a 8,9**: quien proclama pasa a ganar lo justo con 3, 4 y
  5 jugadores (30–32 % frente al 27–36 %), los territorios reñidos suben del 61 al 67 % y la partida de
  5 jugadores baja a 32 minutos. Es el único cambio que mejora este juego; el autor prefirió el turno
  normal.

### El Candado como carta final

Pregunta del autor: ¿es demasiado potente usar un Candado como última carta para proclamar el desafío y
bloquear así el territorio?

Con estas reglas un Candado solo puede ser la quinta carta de quien está empatado a 4 con un rival (no
se puede jugar yendo por delante). Tal como está implementado **no impide responder**: el territorio
queda bloqueado un turno y el desafío se proclama cuando acaba el bloqueo, con su turno de respuesta
normal para todos.

| Al poner un Candado como quinta carta… | Nota del juego | De esos desafíos, gana quien lo hace |
|---|---|---|
| El desafío se proclama al acabar el bloqueo (como está) | 8,7 | 0–33 % |
| Se proclama al momento, con el territorio bloqueado | 8,7 | 75 % con 2 jugadores; 25–29 % con 3 y 4 |
| No proclama desafío | 8,6 | — |

Ocurre en el 1–3 % de los desafíos (una vez cada 10–25 partidas). Como está, quien lo hace gana menos
que un proclamador normal (40–47 %): no es potente. La versión «proclama y bloquea a la vez» sí lo sería
con 2 jugadores, porque el único rival se queda sin turno para responder. Son pocos casos (100 partidas
por celda), así que es un indicio. **Se deja como está.**

### Canje a 15 o a 20

Medido en las alternativas B y C con las mismas partidas:

| # | Configuración | **Nota** | ± | Frente al reglamento | Lucha | Hasta el final | Justicia | Estrategia | Tensión | Sencillez | Penalización | Defectos y avisos |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | C · canje a 20 | **9,0** | 0,0 | +2,6 ✔ | 9,6 | 8,6 | 9,2 | 9,0 | 9,0 | 7,6 | — | — |
| 2 | C · canje a 15 (la elegida) | **9,0** | 0,0 | +2,6 ✔ | 9,6 | 8,6 | 9,2 | 8,9 | 9,0 | 7,7 | — | — |
| 3 | B · canje a 15 | **8,9** | 0,0 | +2,5 ✔ | 9,7 | 9,2 | 8,7 | 9,0 | 8,5 | 6,7 | — | — |
| 4 | B · canje a 20 (la elegida) | **8,9** | 0,0 | +2,5 ✔ | 9,7 | 9,2 | 9,0 | 8,5 | 8,5 | 6,6 | — | — |
| 5 | Reglamento oficial | **6,4** | 0,1 | — | 3,6 | 5,1 | 8,5 | 6,7 | 9,3 | 8,6 | — | — |

**No hay diferencia en la nota.** A 20 la partida dura un 7–8 % más (con 5 jugadores, 61 turnos frente a
56 en B y 68 frente a 64 en C). En B, a 20 mejora la justicia (9,0 frente a 8,7) y baja la estrategia
(8,5 frente a 9,0): se compensan. Se puede elegir por duración: a 15 si se quiere más corta.
