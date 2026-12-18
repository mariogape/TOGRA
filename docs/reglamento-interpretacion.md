# TOGRA — Interpretación del reglamento

Fuente de reglas: `TOGRA - El juego de cartas más apasionante de la historia.docx` (secciones 1–13).
El apartado FEEDBACK del Word son propuestas, no reglas. El PDF solo se usa para las cartas.

Estado de cada punto:

- **[R]** regla literal del Word.
- **[A]** aclaración del autor (11 y 12-12-2026). Prevalece sobre el Word cuando lo contradice.
- **[I]** interpretación de algo que el Word no dice de forma explícita. Parametrizable.
- **[P]** pendiente de confirmar. Implementado con la lectura más coherente con el resto de reglas; las alternativas están disponibles como variantes.

Todas las reglas viven en `src/rules/config.ts`. La configuración `OFFICIAL` es la que se describe aquí.

---

## 1. Inventario de cartas (extraído del PDF)

72 cartas = 10 territorios + 62 de influencia. Reverso común "Toledo & Granada".

### Territorios (10)

| Toledo 🟠 | Granada 🔵 |
|---|---|
| Toledo Cathedral | Sacromonte |
| Puente de San Martín | Catedral de Granada |
| La Judería | Cahorros de Monachil |
| Toledo Alcázar | The Alhambra |
| Vega del Tajo | El Albaycín |

### Influencia (62)

| Carta | Copias | 🟠 | 🔵 | ⚪ | Valor | Habilidad |
|---|---|---|---|---|---|---|
| Tagus Lookout | 4 | 1 | | | 1 | 👁️ Ojeador |
| Mirador Lookout | 4 | | 1 | | 1 | 👁️ Ojeador |
| Toledo Emissary | 4 | 1 | | | 1 | 💬 Mensajero |
| Sacromonte Guide | 4 | | 1 | | 1 | 💬 Mensajero |
| Alcázar Sentinel | 4 | 1 | | | 1 | 🔒 Candado |
| Alhambra Gatekeeper | 4 | | 1 | | 1 | 🔒 Candado |
| Toledo Cutpurse | 4 | 1 | | | 1 | 🕵️ Ladrón |
| Albayzín Shadow | 4 | | 1 | | 1 | 🕵️ Ladrón |
| Royal Interpreter | 4 | | | 1 | 1 | — |
| Damascene Forge | 4 | 2 | | | 2 | — |
| Albaicín Silk Guild | 4 | | 2 | | 2 | — |
| Cartographer | 4 | 1 | 1 | | 2 | — |
| Road Alliance | 4 | | | 2 | 2 | — |
| Courts of the Tagus | 3 | 2 | 1 | | 3 | — |
| Capitulations | 3 | 1 | 2 | | 3 | — |
| Toledo Steelmaster | 2 | 3 | | | 3 | — |
| Warden of the Alhambra | 2 | | 3 | | 3 | — |

Totales: 36 cartas de valor 1 (32 con habilidad, 8 de cada tipo), 16 de valor 2, 10 de valor 3.
Puntos en el mazo: 43 🟠, 43 🔵, 12 ⚪ (98). El mazo es simétrico entre ciudades.

### Texto impreso en las cartas que contradice al Word (prevalece el Word)

| Carta | Texto impreso | Regla vigente (Word) | Variante disponible |
|---|---|---|---|
| Lookout | "keep 1, put the other on the bottom" | La otra se **descarta** | `ojeador-fondo` |
| Emissary / Guide | "Move one of **your** Influence cards" | Carta de **valor 1 de cualquier jugador** | `mensajero-propio` |
| Sentinel / Gatekeeper | "Lock until one turn has passed" | Hasta el final del turno del jugador a tu derecha | `candado-1-turno` |

La interfaz muestra, al pasar por una carta, la regla vigente en español en lugar del texto impreso.

---

## 2. Aclaraciones del autor

Respuestas a las ambigüedades consultadas antes de implementar y correcciones del autor tras probar la versión digital.
Seis de ellas cambian el Word.

| Tema | Word | Aclaración del autor | Parámetro |
|---|---|---|---|
| Quién puntúa | Solo quien tiene 4 cartas (3.3 y 9.1) | Tener 4 cartas solo sirve para convocar el desafío. **Puntúa cualquiera con cartas en el territorio**, con sus bonos, y puede ganarlo con 3 o menos | `scoring.minCardsToScore = 1` |
| Proclamación | "Puedes" declarar (8.1) | **Automática** al llegar a 4 cartas | `challenge.automatic = true` |
| Un Mensajero rival te deja en 4 | No lo trata | **Se proclama el desafío contigo como iniciador** | `challenge.onForeignMove = true` |
| Mazo agotado | "Roba si quedan" | **Se rebarajan los descartes** | `deck.reshuffleDiscard = true` |
| Habilidades | "Se resuelven inmediatamente" | **Obligatorias** si tienen objetivo legal | `abilities.mandatory = true` |
| Bonos B, C y D con cartas bicolor | "Tus cartas" | **Por puntos** (ver sección 3) | `scoring.colorMode = 'points'` |
| Candado | Bloquea siempre | **Solo se puede usar en inferioridad** respecto al resto de jugadores en ese territorio | `abilities.lock.onlyWhenBehind = true` |
| Candado en superioridad | — | **No se puede jugar** en un territorio donde vas por delante | `abilities.lock.playableWhenAhead = false` |
| Ladrón y Mensajero | Cualquier carta | **Solo la última carta** de la pila de un jugador en cada territorio | `abilities.thief.uncoveredOnly = true`, `abilities.messenger.uncoveredOnly = true` |

La variante `word-literal` recupera el Word sin estas aclaraciones, para comparar.

### El Candado y la 4.ª carta (resuelto el 12-12-2026)

Pregunté qué pasa si la carta con la que llegas a 4 es un Candado. La respuesta del autor: el Candado solo se puede
usar si estás en inferioridad en ese territorio, así que tú no tendrías 4 cartas y serían los otros quienes provocarían
el desafío antes. La regla queda así:

- [A] El Candado solo bloquea si quien lo juega está en inferioridad: tiene menos cartas en ese territorio que cada
  rival presente. Si no lo está, o no hay rivales allí, no tiene efecto y se queda como carta de 1 punto.
- [I] La inferioridad se mide antes de poner el Candado (con 0 cartas contra 1 ya estás en inferioridad). La lectura
  alternativa, contando el propio Candado, está en la variante `candado-inferioridad-estricta`.
- [I] Con varios rivales hay que tener menos cartas que cada uno de ellos.
- [A] En superioridad no se puede jugar la carta en ese territorio. En los demás casos (igualdad, territorio vacío,
  menos que un rival pero no que todos) se puede jugar, pero no bloquea: queda como carta de 1 punto.
- [I] Superioridad es tener cartas en el territorio y más que cualquier otro jugador; estar solo en él también cuenta.
- [I] Si un jugador solo tiene Candados y va por delante en todos los territorios, pasa el turno y roba.
- Consecuencia: un Candado solo puede ser tu 4.ª carta si un rival ya tiene 4, es decir, con el territorio ya en
  desafío. Bloquea a los demás y el desafío en curso se resuelve con normalidad. El caso que planteaba la pregunta
  ya no se da.

Con la variante `candado-libre` (el Candado del Word, sin condición) sí puede darse; entonces el desafío se proclama
al terminar el bloqueo (`candado-4-sin-desafio` y `candado-4-inmediato` son las alternativas).

---

## 3. Reglas tal como están implementadas

### Preparación
- [R] En mesa: jugadores + 1 territorios (máx. 6). Mano inicial de 4. Mazo de robo boca abajo.
- [I] Jugador inicial al azar (seleccionable en la interfaz).
- [I] Sentido horario; "el jugador a tu derecha" es el anterior a ti en el orden de turno.

### Turno
1. [R] Jugar 1 carta en un territorio. Límites: máx. 4 cartas propias por territorio y máx. 4 jugadores con cartas en él.
2. [R][A] Resolver la habilidad, si la tiene. Obligatoria si tiene objetivo legal.
3. [A] Si con esa carta (tras su habilidad) llegas a 4 cartas tuyas en ese territorio, se proclama el desafío.
4. [R][A] Robar 1 carta. Si el mazo está vacío, antes se barajan los descartes.

- [I] Sin límite de mano (el Word no fija ninguno; el Ojeador la hace crecer).
- [I] Si no tienes ninguna jugada legal (sin cartas, o todos los territorios llenos o bloqueados para ti), pasas sin jugar y robas igualmente.

### Desafío
- [A] Automático. El territorio queda "en desafío" (girado 90°) y no admite otro desafío.
- [R] Cada rival tiene exactamente 1 turno. Se resuelve justo antes del siguiente turno del iniciador.
- [R] El desafío pertenece al territorio: se resuelve aunque el iniciador pierda cartas.
- [I] Puede haber varios desafíos abiertos a la vez en territorios distintos; cada uno se resuelve antes del turno de su iniciador.
- [I] Un Mensajero jugado como 3.ª carta que trae una carta propia de valor 1 te deja en 4 y proclama el desafío (8.1: "tras resolver su habilidad").
- [I] Un Ladrón jugado como 4.ª carta que se descarta a sí mismo te deja en 3: no hay desafío.
- [A] Un Candado solo puede ser tu 4.ª carta en un territorio que un rival ya ha desafiado (ver sección 2).
- [I] Un Candado jugado dentro de un territorio ya en desafío impide que los siguientes jugadores respondan allí; el desafío en curso se resuelve con normalidad.
- [A] Desafío forzado: si un Mensajero rival mueve una carta tuya y te deja en 4, el desafío es tuyo y se resuelve antes de tu siguiente turno.
  Solo tienen turno de respuesta los jugadores que van entre quien jugó el Mensajero y tú; con 2 jugadores se resuelve de
  inmediato, sin respuesta. Aquí la regla 8.3 (se resuelve antes del turno del iniciador) pesa más que la 8.2 (un turno
  para cada rival): es la opción que elegiste al consultarlo. En las simulaciones supone entre el 0,6 % y el 1,5 % de los desafíos.
- [I] En el duelo por equipos también se fuerza el desafío cuando quien mueve tu carta es tu compañero.
- [I] Si el Mensajero deja en 4 a la vez a quien lo juega y a otro jugador, el desafío es de quien lo juega.
- [I] Si un jugador tiene dos desafíos que se resuelven en el mismo momento, se resuelven en el orden de los territorios en mesa; si el primero le da la victoria, la partida termina ahí.

### Puntuación
- [A] Puntúan todos los jugadores con al menos 1 carta en el territorio.
- [R] Fuerza base = suma de puntos. Un único bono, el mayor: A equilibrio +5, B todo local +3, C monocolor no local +2, D mayoría local +1.
- [R] Los ⚪ se reparten punto a punto como 🟠 o 🔵 para maximizar el bono (Road Alliance puede partirse 1+1).
- [I] A se cumple si |🟠 − 🔵| ≤ ⚪ y el total de puntos es par.
- [A] B: no tienes ningún punto del color contrario. C: ningún punto del color local. D: más puntos locales (contando ⚪) que del otro color.
  Una carta bicolor rompe B y C.
- [R] Desempates: mayor fuerza base → más peso del color local → el iniciador.
- [I] En el segundo desempate todos los ⚪ cuentan como color local ("contando ⚪ como comodín"), aunque el bono de
  equilibrio los haya repartido entre los dos colores.
- [I] Si el iniciador no está entre los empatados, gana el empatado más próximo a él en orden de turno.
- [I] Si nadie tiene cartas al resolverse (o, con la regla literal de 4 cartas, nadie llega al mínimo), el desafío queda sin ganador y el territorio sigue en mesa.

Consecuencia a vigilar: como los bonos se aplican con cualquier número de cartas, una sola Road Alliance o un solo
Cartographer valen 7 (2 + 5 de equilibrio), y una sola carta local vale su valor + 3.

### Conquista y fin
- [R] El ganador se queda el territorio; se descartan todas las cartas de ese territorio; se repone si quedan territorios.
- [R] Gana al instante quien conquiste 2 territorios.
- [I] Descartes boca arriba y públicos (también la carta descartada por el Ojeador).
- [I] Los descartes se rebarajan en el momento en que hace falta robar o mirar una carta y el mazo está vacío, no al
  robar la última. Lo descartado entre ambos momentos entra en el mazo nuevo.
- [I] El Candado pertenece al territorio: el territorio que entra tras una conquista llega sin bloqueo.
- [I] Si nadie puede jugar ni robar, o se acaban los territorios, gana quien tenga más territorios; con igualdad, empate.
- [I] Tope de seguridad de 600 turnos (no se alcanza en la práctica).

### Habilidades
- [R] Se resuelven al jugar la carta. No permiten saltarse los límites de 4 cartas / 4 jugadores.
- [A] Son obligatorias si tienen objetivo legal. Si no lo tienen, no hay efecto y el turno sigue.
- [I] Mover una carta con el Mensajero no vuelve a activar su habilidad.

**Candado**
- [A] Solo bloquea si estás en inferioridad en ese territorio (menos cartas que cada rival presente, sin contar el Candado).
- [R] Bloquea el territorio donde se juega hasta el final del turno del jugador anterior a ti.
- [R] Mientras dura: no se juegan cartas allí, no le afectan habilidades, no se inicia desafío.
- [I] "No le afectan habilidades" incluye: el Ladrón no descarta cartas de ese territorio y el Mensajero no saca cartas de él.
- [I] La cláusula de "un nuevo Candado no añade duración" no se puede dar con las reglas actuales (no se puede jugar en un territorio bloqueado).

**Mensajero**
- [A] Solo puede mover la última carta de la pila de un jugador (la que no está tapada).
- [R] Mueve una carta de valor 1 de otro territorio al territorio donde se jugó. De cualquier jugador. La carta sigue siendo de su dueño y respeta sus límites en destino.
- [I] Puede sacar cartas de un territorio en desafío.

**Ladrón**
- [A] Solo puede descartar la última carta de la pila de un jugador (la que no está tapada).
- [R] Descarta una carta de influencia de cualquier territorio, de cualquier jugador.
- [I] Puede elegir una carta propia: en el territorio donde lo juega, la última carta de su pila es el propio Ladrón.
  Si es la única carta en mesa, se descarta a sí mismo.

**Ojeador**
- [R] Mira 2, se queda 1, descarta la otra. Con 1 carta en el mazo, la roba.
- [A][I] Con el mazo vacío se barajan antes los descartes; sin mazo ni descartes no tiene efecto.

### Duelo por equipos
- [R] Con número par de jugadores. Dos equipos (Toledo y Granada); el equipo gana al sumar 2 territorios.
- [I] Solo tiene sentido con 4 jugadores (2 contra 2), sentados alternos. La interfaz solo lo ofrece con 4; el motor
  lo admite con cualquier número par (con 2 equivale a la partida normal).
- [I] Los compañeros no comparten mano ni suman cartas en un territorio; cada uno puntúa por separado. El equipo no altera la puntuación.

---

## 4. Variantes disponibles (desactivadas por defecto)

Se activan en la pantalla de preparación o con `--configs` en el simulador. `npm run sim -- --list` las enumera.

| Clave | Origen | Qué cambia |
|---|---|---|
| `word-literal` | Word | Solo puntúan 4 cartas, desafío opcional, sin desafío forzado, sin rebarajar |
| `solo-4-puntuan` | Word 9.1 | Solo puntúan las pilas de 4 cartas |
| `desafio-opcional` | Word 8.1 | El jugador decide si proclama |
| `sin-rebarajar` | Word 6.4 | Al agotarse el mazo no se rebaraja |
| `habilidades-opcionales` | — | Quien juega la carta decide si usa la habilidad |
| `candado-libre` | Word | El Candado bloquea siempre, sin condición de inferioridad |
| `candado-inferioridad-estricta` | Interpretación | La inferioridad se mide contando el propio Candado |
| `candado-4-sin-desafio` / `candado-4-inmediato` | — | Con `candado-libre`: alternativas para el Candado como 4.ª carta |
| `mano-5` | Feedback | Mano inicial de 5 |
| `desafio-5` | Feedback | Desafío (y tope por territorio) a 5 cartas |
| `5j-3-territorios` | Feedback | Con 5 jugadores, 3 territorios en mesa |
| `cualquier-carta` | Word | Ladrón y Mensajero pueden elegir cualquier carta de una pila, también las tapadas |
| `mensajero-cualquier-valor` | Prueba pedida por el autor | El Mensajero mueve cartas de valor 1, 2 o 3 |
| `candado-jugable-en-superioridad` | — | El Candado se puede jugar yendo por delante (sin bloquear) |
| `ganar-3` | Feedback | Se gana con 3 territorios |
| `tres-territorios` | Feedback | Siempre 3 territorios en mesa |
| `victoria-puntos` | Feedback | Gana quien llegue a 40 puntos |
| `victoria-canje` | Feedback | 3 territorios; cada 15 puntos cuentan como uno |
| `carta-volteador` / `carta-alguacil` / `carta-heraldo` | Feedback | Añaden 4 copias de cada carta nueva |
| `territorios-jugadores` | Prueba | Tantos territorios como jugadores |
| `desafio-3` | Prueba | Desafío (y tope por territorio) a 3 cartas |
| `consuelo-roba` | Prueba | Quien pierde un desafío con cartas allí roba 1 carta |
| `respuesta-doble` | Prueba | Dos turnos de respuesta por rival |
| `bono-desde-2-cartas` | Prueba | Una pila de una sola carta no tiene bono |
| `dos-bonos` / `bonos-color-altos` | Prueba | Solo equilibrio y todo local / bonos de color a +4 y +3 |
| `territorios-max-3` | Prueba | Un territorio por jugador, con un máximo de 3 |
| `compensar-inicio` | Prueba | Todos menos el jugador inicial empiezan con una carta más |
| `candado-igualdad` / `candado-perdiendo` / `candado-menos-que-alguno` | Prueba | Otras definiciones de la inferioridad del Candado |
| `mensajero-propio` | Texto impreso | El Mensajero solo mueve cartas propias |
| `ojeador-fondo` | Texto impreso | La carta no elegida va al fondo del mazo |
| `candado-1-turno` | Texto impreso | El Candado dura solo el turno siguiente |
| `bonos-por-cartas` | Alternativa | B, C y D por color dominante de cada carta |
| `segundo-puntua` | Prueba | 3 territorios; cada 12 puntos cuentan como uno; el segundo de cada desafío suma 4 |
| `retirada-mano` | Prueba pedida por el autor | Retirarse de un territorio (2 o más cartas) y recoger las cartas a la mano |
| `retirada-canje` | Prueba pedida por el autor | Retirarse da 1 punto por carta; cada 6 puntos cuentan como un territorio |
| `retirada-todo-o-nada` | Prueba pedida por el autor | A 30 puntos; solo puntúa el ganador; retirarse da la mitad de la fuerza de la pila |
| `retirada-canje-fuerza` | Prueba pedida por el autor | 3 territorios y canje a 15; solo puntúa el ganador; retirarse da la mitad de la fuerza |
| `carta-tapada` / `carta-tapada-protegida` | Prueba | Se puede jugar una carta boca abajo, sin enseñarla |
| `candado-permanente` | Prueba pedida por el autor | El Candado bloquea hasta que un Ladrón lo descarte o un Mensajero lo mueva |
| `canje-todos-suman` / `canje-a-20` | Propuesta del autor | 3 territorios; cada 15 (o 20) puntos valen uno; todos suman su pila y el ganador se lleva el territorio, sin puntos extra |
| `canje-rivales-suman` | Versión de producción (autor, 16-12-2026) | Como `canje-todos-suman`, pero el ganador del desafío no suma puntos: se lleva el territorio y solo suman su pila los demás |
| `canje-en-turno` | Versión de producción (autor, 16-12-2026) | El canje no es automático: en tu turno, además de jugar tu carta, puedes cambiar los puntos del canje por un territorio. Los puntos sin canjear no cuentan para ganar. La IA canjea siempre que puede (nunca perjudica) |
| `mensajero-libre` | Versión de producción (autor, 16-12-2026) | El Mensajero mueve la última carta de una pila propia, de cualquier valor, a cualquier otro territorio no bloqueado (primero se elige la carta y después el destino). No mueve cartas de rivales ni a sí mismo. Si la carta deja a su dueño con el tope en el destino, se proclama allí el desafío |
| `ojeador-sin-carta-extra` | Aclaración del autor (16-12-2026) | La carta que te quedas con el Ojeador es tu robo de ese turno: no robas otra y la mano no crece (tampoco cuando en el mazo queda una sola carta y te la quedas sin elegir: arreglado el 17-12-2026). **El reglamento oficial de la app y todas las mediciones anteriores a esa fecha usan la lectura antigua** (el Ojeador daba una carta de más) |
| `final-desafios-abiertos` | Versión de producción (autor, 16-12-2026) | Si alguien alcanza la meta mientras hay otros desafíos proclamados, la partida sigue (con turnos normales) hasta que se resuelvan los que estaban abiertos en ese momento; los proclamados después no la alargan. Gana quien tenga más territorios; a igualdad, más puntos sin canjear; si sigue el empate, quien llegó primero a la meta (los dos desempates son decisión de la implementación, pendientes de confirmar) |
| `canje-final-automatico` | Versión de producción (autor, 16-12-2026), opción para probar | Al acabar la partida, cada jugador canjea solo todos los puntos que le alcancen por territorios, y después se decide el ganador: más territorios; a igualdad, más puntos sobrantes; si sigue el empate, quien llegó primero a la meta. Solo tiene efecto con el canje en el turno. Canjean todos los jugadores, no solo quien tenga 2 territorios, y se aplica también a los finales por bloqueo o límite de turnos (decisiones de la implementación, pendientes de confirmar) |
| `final-recuento` | Versión de producción (autor, 16-12-2026); sustituye a las dos anteriores. Fija desde el 18-12-2026: el autor pidió que la versión de producción juegue siempre con este final, como dice el reglamento impreso, y la app ya no ofrece quitarlo | Solo cuando alguien llega a la meta (ganando un desafío o canjeando puntos en su turno) la partida termina con un recuento de la mesa: los desafíos abiertos se resuelven en el acto, como cualquier otro (el ganador se lleva el territorio y los rivales suman su pila con bonos); en los territorios sin desafío nadie conquista y cada jugador suma el valor de sus cartas, sin bonos (una carta tapada o volteada vale lo que valga en la mesa); y quien tenga 20 puntos o más los canjea solo, tantas veces como le alcance. Si la partida acaba por bloqueo o límite de turnos no hay recuento. Gana quien tenga más territorios y, a igualdad, más puntos; si siguen empatados, quien llegó primero a la meta (decisión de la implementación). La pantalla final muestra la clasificación (puesto, territorios y puntos) |
| `tapadas-sin-limite` | Versión de producción (autor, 16-12-2026) | Se pueden jugar tantas cartas tapadas como se quiera en un mismo territorio (antes, una por jugador y territorio) |
| `mazo-produccion` | Versión de producción (autor, 16-12-2026) | Baraja de 68, la misma que la impresa: sin el Royal Interpreter (Trujamán del Rey, retirado por el autor el 17-12-2026), Ojeadores 5+5, Ladrones 5+5, Mensajeros 6+6, Candados 4+4, Volteadores 2+2, Alguaciles 2+2, Damascene Forge 2, Albaicín Silk Guild 2, Toledo Steelmaster 1, Warden of the Alhambra 1; el resto como en el original |
| `candado-4-inmediato` (en la versión de producción) | Versión de producción (autor, 17-12-2026) | «No compliques, se hace la ronda con el territorio bloqueado y se resuelve». Si la carta con la que llegas al tope (la 5.ª en producción) es un Candado que bloquea, el desafío se proclama al momento, los rivales juegan su turno con el territorio bloqueado y se resuelve justo antes del siguiente turno de quien lo proclamó. Antes el desafío quedaba aplazado hasta que terminaba el bloqueo (`challenge.lockAsFourth = 'onExpiry'`, que sigue siendo el valor del reglamento oficial) |
| `candado-no-delante` | Versión de producción (corrección del autor, 17-12-2026) | «El Candado debería poder bloquear también cuando vas el segundo o cuando vas en igualdad de 0 cartas». El Candado bloquea siempre que quien lo juega no vaya por delante en ese territorio, contando sus cartas antes de ponerlo. Ir por delante es tener cartas allí y más que cada uno de los demás jugadores (`abilities.lock.behindVs = 'notAhead'`). Bloquea, por tanto, si vas último, si vas segundo (2 cartas frente a 3 y 1), si empatas en cabeza (3 frente a 3 y 1) y si nadie tiene cartas (0, 0, 0). Yendo por delante sigue sin poder jugarse boca arriba (`playableWhenAhead = false`), así que **un Candado jugado boca arriba bloquea siempre**; boca abajo se juega donde se quiera y no bloquea. Sustituye en producción a la condición anterior (`candado-igualdad`: que ningún rival presente tuviera menos cartas, y que hubiera algún rival), con la que 2/3/1 y 0/0/0 no bloqueaban. [I] El empate en cabeza con un tercero por detrás (3/3/1) no lo mencionó el autor: bloquea porque no vas por delante. |
| `desafio-forzado-ronda` | Versión de producción (autor, 17-12-2026) | «Se cuenta una ronda desde la persona que activó el desafío». Si la carta de otro jugador te deja con el tope de cartas (en producción solo puede hacerlo el Alguacil; con otras reglas, también un Mensajero rival), el desafío es tuyo y eres el iniciador a efectos del desempate, pero se resuelve una ronda completa después: justo antes del siguiente turno de quien jugó esa carta, como un desafío normal proclamado en su turno. Antes se resolvía antes de tu siguiente turno y solo respondían los jugadores sentados entre los dos (`challenge.foreignResolve = 'owner'`, valor del reglamento oficial). Quien jugó la carta no tiene turno de respuesta; con 2 jugadores, entre la proclamación y la resolución solo juega el iniciador |
| `territorios-dobles` | Versión de producción (autor, 17-12-2026) | El mazo de territorios lleva 20 cartas: dos de cada uno de los 10 territorios (`territoryCopies = 2`), así que pueden coincidir dos iguales en la mesa o en manos de un mismo jugador. Al canjear los puntos (en el turno y en el canje automático del recuento final) el jugador coge la carta de arriba del mazo de territorios y se la queda (`victory.exchangeTakesTerritory`); si no quedan cartas, el canje cuenta igual. Los territorios conquistados y los canjeados siguen contando lo mismo para ganar |
| `tapadas-sin-mirar` | Versión de producción (autor, 17-12-2026) | Una vez jugada una carta tapada, nadie la mira, tampoco su dueño, que tiene que acordarse de cuál es (`hidden.ownerCanLook = false`). La interfaz le enseña el reverso como a los demás (mesa, texto al pasar el cursor, avisos e historial, también al guardarlo y en el modo espectador) hasta que la carta se descubre, sale de la mesa o termina la partida. No cambia el motor: la IA sigue recordando las suyas |
| Canje en el turno (sin variante propia) | Decisión de la implementación (17-12-2026), para que la app diga lo mismo que el reglamento impreso | «Canjear es voluntario» también cuando no se puede jugar ninguna carta: quien está en ese caso y tiene puntos para canjear elige entre canjear y pasar sin canjear (acción `pass`); pase lo que pase, roba. Antes solo podía canjear. Las IA siguen canjeando siempre que pueden |
| Dos jugadores llegan al tope en el mismo territorio y en el mismo turno | Decisión de la implementación, recogida en el reglamento impreso (pág. 18) | Solo puede pasar con un Alguacil jugado como carta del tope que manda al mismo territorio la carta de un rival: proclama quien está en turno, y es él quien cuenta como iniciador en el desempate |
| `ganar-4` | Versión de producción, decisión abierta | Se gana con 4 territorios (contando los canjeados) |
| `volteador-cualquier-carta` / `alguacil-cualquier-valor` | Prueba | El Volteador elige cualquier carta de una pila, no solo la última / el Alguacil destierra la última carta de una pila rival valga lo que valga |
| `respuesta-dos-cartas` | Prueba | Quien responde a un desafío puede jugar dos cartas en el territorio desafiado, y roba dos |
| `dos-jugadores-desafio-5` / `dos-jugadores-una-carta` | Ajuste | Solo en partidas de 2 jugadores: desafío a 5 cartas / respuesta con una sola carta |
| `volteador-vale-0` | Prueba | La carta volteada por un Volteador no vale puntos |
| `mazo-12-interaccion` / `mazo-sin-treses` / `mazo-menos-fuertes` | Prueba | Composiciones del mazo: 12 Ladrones y 12 Mensajeros / sin cartas de 3 puras / además, mitad de las de 2 puras |

Además, cualquier valor numérico se puede cambiar por ruta (`scoring.bonus.balance:3`, `deck.copies.toledo-cutpurse:2`).

### Mecánicas del FEEDBACK implementadas como prueba

El FEEDBACK no las define del todo; estas son las definiciones que he usado. Todas son parámetros.

- **Victoria por puntos.** Al resolverse un desafío cada jugador con cartas allí suma la fuerza total de su pila, y el
  ganador 3 puntos más. Gana quien llegue a la meta; si varios la cruzan a la vez, quien tenga más puntos.
  Parámetros: quién suma (`points.strength`: todos, solo el ganador, nadie), extra del ganador y del segundo.
- **Territorios con canje.** Como la victoria por territorios, pero cada N puntos cuentan como un territorio (canje automático).
- **Volteador** ("habilidad que voltea otras cartas"): da la vuelta a otra carta destapada de cualquier territorio.
  Boca abajo vale 1 punto flexible y no tiene color ni habilidad; si ya estaba boca abajo, vuelve a su cara.
- **Alguacil**: elige una carta destapada de valor 1 de un rival; ese rival la mueve a otro territorio legal a su
  elección y, si no puede, se descarta. Si al moverla queda con 4 cartas, el desafío es suyo.
- **Heraldo**: si con él llegas a 4 cartas, el desafío se resuelve al final del turno del jugador siguiente.

### Mecánicas nuevas probadas a petición del autor

- **Retirada.** En tu turno, en lugar de jugar una carta, puedes retirarte de un territorio donde tengas al menos
  `withdraw.minCards` cartas (2 por defecto). No puedes retirarte de un territorio bloqueado por un Candado; de uno
  en desafío sí, salvo que se prohíba (`withdraw.inChallenge:false`). Retirarse gasta el turno: no juegas carta, pero
  robas igual. Hay dos formas:
  - *Recoger* (`withdraw.mode:hand`): las cartas vuelven a tu mano.
  - *Cobrar* (`withdraw.mode:points`): las cartas se descartan y ganas puntos (1 por carta, la mitad de la fuerza
    de la pila o la fuerza entera, según `withdraw.points`). Los puntos solo sirven si la victoria es por puntos o con canje.
- **Candado hasta que lo quiten** (`abilities.lock.duration:untilRemoved`). El territorio queda bloqueado
  sin límite de tiempo: nadie juega en él, tampoco quien puso el Candado. El bloqueo se levanta cuando un
  Ladrón descarta ese Candado o un Mensajero lo mueve a otro territorio; son las únicas cartas que pueden
  tocar algo de un territorio bloqueado, y solo esa carta. El bloqueo no viaja con el Candado. Si había un
  desafío aplazado por el Candado, se proclama al levantarse (si su dueño sigue teniendo el tope de cartas).
- **Respuesta con dos cartas** (`challenge.responseCards:2`). Si en tu turno juegas una carta en un territorio
  que ha desafiado un rival y todavía puedes jugar allí, puedes jugar una segunda carta en ese mismo territorio
  (es opcional). Se aplica la habilidad de las dos, en orden, y al acabar robas tantas cartas como hayas jugado.
  No se aplica a quien proclamó el desafío ni a cartas jugadas en otro territorio.
- **Ajustes para 2 jugadores** (`twoPlayers`). Una configuración puede fijar, solo para partidas de 2, otro número
  de cartas para el desafío u otro número de cartas de respuesta. El motor los resuelve al crear la partida.
- **Las tres alternativas finales** (`FINALS` en `src/rules/config.ts`) están descritas, con reglas y mazo, en
  `docs/alternativas-finales.md`.
- **Carta tapada.** Al jugar una carta puedes ponerla boca abajo sin enseñarla (como mucho una por jugador y territorio).
  No activa su habilidad, cuenta como una carta más (la cuarta proclama el desafío) y se descubre al resolverse el
  desafío, donde puntúa con normalidad. Como nadie puede comprobarla, un Candado tapado se puede jugar aunque vayas
  por delante. El Ladrón puede descartarla y el Mensajero moverla, a ciegas y sin límite de valor (sigue tapada);
  con `carta-tapada-protegida` ninguna habilidad puede tocarla. Volteador y Alguacil nunca pueden elegirla.
  La IA no ve las cartas tapadas de los rivales: las trata como una carta desconocida más.

Quedan fuera por no estar definidas: habilidades propias de cada territorio y el Candado "hasta que se tapa".
