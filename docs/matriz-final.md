# TOGRA — Matriz final de variantes

> **Nota del 17-12-2026.** Las recomendaciones de este documento quedaron superadas por
> [`alternativas-finales.md`](alternativas-finales.md) y, después, por la versión de producción
> (`PRODUCTION` en `src/rules/config.ts`), que es el juego vigente. Se conserva porque recoge las
> mediciones de todas las variantes probadas hasta el 15-12-2026.

12-12-2026, ampliado el 15-12-2026. 175 configuraciones de reglas distintas y unas 335 000 partidas entre IAs: el reglamento
oficial, 46 variantes sueltas, 21 configuraciones de copias de cartas, 45 combinaciones, 11 pruebas
extra, 34 sobre la propuesta del autor, el canje y el Candado (apartado 10) y 17 variantes de control para validar
la nota; los 6 mejores y el reglamento se han repetido con muestra grande. La nota con la que se comparan
está explicada y validada en [`sistema-evaluacion.md`](sistema-evaluacion.md).

## 1. Resumen

**El reglamento oficial saca un 6,6 sobre 10. La mejor combinación saca un 8,9.** Su punto flojo es
exactamente el que señalabas: la lucha por los territorios (3,5 sobre 10). Cuatro de cada diez
territorios se los lleva alguien de paseo y solo se responde a cuatro de cada diez desafíos.

### Combinación recomendada: cuatro cambios

| Cambio | Regla |
|---|---|
| **Un territorio por jugador, máximo 3** | En mesa hay 2 territorios con 2 jugadores y 3 con 3, 4 o 5 |
| **Dos turnos de respuesta** | Tras proclamarse un desafío, cada rival tiene dos turnos antes de que se resuelva |
| **Mensajero de cualquier valor** | El Mensajero mueve la última carta de una pila, valga 1, 2 o 3 |
| **Solo dos bonos** | Quedan equilibrio perfecto (+5) y todo del color del territorio (+3); desaparecen los otros dos |

| Medida (finalistas: 1000 partidas, 2 a 5 jugadores) | Reglamento | Recomendada |
|---|---|---|
| **Nota** | **6,5** | **8,9** (+2,4 ✔) |
| Territorios disputados | 69 % | 96 % |
| Territorios reñidos (por 2 puntos o menos) | 38 % | 61 % |
| Paseos | 41 % | 17 % |
| Cambios de líder por territorio | 2,0 | 4,3 |
| Se responde a un desafío rival | 37 % | 65 % |
| Cartas jugadas yendo por detrás | 37 % | 60 % |
| Ventaja del primero en colocar | +10 pp | +2 pp |
| Ventaja de quien inicia el desafío | +16 pp | +2 pp |
| Jugar bien (0 = azar, 100 = gana siempre el mejor) | 14 | 40 |
| Opciones por turno | 17,5 | 10,3 |
| Duración (2 / 3 / 4 / 5 jugadores) | 10 / 14 / 18 / 22 min | 11 / 17 / 24 / 31 min |

Sube cinco de los seis pilares (la tensión, que ya era alta, se queda igual), quita dos bonos del
reglamento y reduce un 40 % las opciones que hay que mirar cada turno. El precio es la duración: con
5 jugadores la partida pasa de 22 a 31 minutos.

Está en el juego digital: botón **«Combinación recomendada»** de la pantalla de preparación.

### Si quieres cambiar menos

Las dos primeras filas son de la exploración (300 partidas); las demás, de los finalistas (1000).

| Cambios | Nota | Qué gana |
|---|---|---|
| Solo «un territorio por jugador, máximo 3» | 7,4 (+0,8 ✔) | Más territorios disputados, y preparación más simple |
| Solo «dos turnos de respuesta» | 7,7 (+1,1 ✔) | La mejora suelta más grande |
| Los dos anteriores | 8,4 (+1,9 ✔) | Casi todo el efecto con dos frases de reglas |
| + Mensajero de cualquier valor | 8,8 (+2,3 ✔) | Lucha al máximo sin carta tapada |
| + Solo dos bonos (**recomendada**) | 8,9 (+2,4 ✔) | Lo mismo, con menos reglas |

### Si quieres ir más lejos: la carta tapada

Para «confundir al resto de por dónde vas a avanzar» añadí una mecánica nueva: jugar una carta boca
abajo, sin enseñarla y sin usar su habilidad; se descubre al resolver el desafío. Es **la variante que
más lucha da de todas** (con las cuatro reglas recomendadas: 99 % de territorios disputados, 76 % reñidos,
5 % de paseos) porque nadie sabe seguro quién va ganando. En la nota total queda igual que la recomendada
(8,8 frente a 8,9): lo que gana en lucha lo paga en que iniciar el desafío da más ventaja (+12 pp sobre
lo justo, frente a +2) y en una regla más. Botón
**«Recomendada con carta tapada»**. Es la que más merece probarse en mesa, porque la IA no farolea y
las personas sí.

### Respuestas a lo que pediste

| Pregunta | Respuesta |
|---|---|
| ¿Retirada que dé puntos? | **No.** Probada con seis variantes y condiciones: recoger las cartas no se usa nunca; cobrar puntos se usa y empeora el juego (−0,3 a −0,5), porque premia irse. |
| ¿Incentivos para pelear hasta el final? | **Dos turnos de respuesta** y **bono de equilibrio alto**: lo que hace falta es poder remontar. Premiar al segundo también funciona (+0,6), pero alarga y complica. |
| ¿Jugar a dos bandas y confundir? | **Carta tapada** (dos bandas: 26 % → 38 % de las jugadas) y **Mensajero de cualquier valor**. |
| ¿Mano de 5? | **No cambia nada**, ni sola ni combinada. Tampoco la de 3 ni la de 6. |
| ¿Mano de 5 + Heraldo? | **Empeora** (6,0). El Heraldo acorta la respuesta, lo contrario de lo que ayuda. |
| ¿Desafío a 5 cartas? | **Empeora** (−0,5 ✔). A 3 cartas mejora (+0,7), pero no añade nada a la recomendada. |
| ¿Victoria por puntos o con canje? | A 30 puntos mejora la lucha (+0,6) pero es la más injusta con quien no coloca primero. El canje, solo sobre el reglamento, no compensa (−0,2); sobre la recomendada sí sube la lucha y el pelear hasta el final, a cambio de llevar la cuenta de puntos (apartado 10). |
| ¿Cartas nuevas? | Volteador solo si la carta volteada vale 0 (+0,4). Alguacil, neutro. Heraldo, resta. |
| ¿Alguna carta descompensada? | **Ninguna rota.** El Candado es la más floja (sin efecto el 55 % de las veces). Las de 3 puntos puras sobran. |
| ¿Candado también en igualdad? ¿Cuánto debe durar? | **En igualdad, sí:** deja de fallar tanto (55 % → 37 % sin efecto) y no estropea nada. **Una ronda o un turno, da igual.** «Hasta que alguien lo quite», no: hasta un 46 % de partidas atascadas sin ganador (apartado 10). |
| ¿Y la propuesta del autor (canje, carta tapada, Volteador, Alguacil, máximo 3 territorios, desafío a 5, Mensajero de cualquier valor, dos bonos)? | **7,9**: mejora al reglamento (+1,3 ✔) y queda un punto por debajo de la recomendada. Con dos turnos de respuesta sube a 8,5. El canje no aporta y el desafío a 5 resta salvo con dos turnos de respuesta (apartado 10). |
| ¿Cambiar el número de copias? | **12 Ladrones y 12 Mensajeros** (+0,7 ✔) o **quitar las cartas más fuertes** (+0,8 ✔) mejoran el juego sin tocar una regla, y suman otros +0,3 a la recomendada. |

### Lo que conviene no tocar, o no hacer

- **No bajar los bonos ni exigir cartas mínimas para puntuar o tener bono:** son las peores variantes
  (hasta −1,7). El bono de equilibrio de +5 es lo que permite dar la vuelta a un territorio.
- **No quitar cartas de interacción:** con la mitad, la nota baja un punto; sin ninguna, se hunde a 1,9.
- **No limitar el Mensajero a las cartas propias** (el texto impreso en la carta): −0,5.
- **Un dato para que lo decidas tú:** la regla «Ladrón y Mensajero solo sobre la última carta de cada
  pila» le cuesta al reglamento un punto entero (7,6 sin ella frente a 6,6). Con la recomendada no hace
  falta tocarla: combinada con las otras reglas, quitarla no da más que el Mensajero de cualquier valor
  (8,1–8,3 frente a 8,2–8,3).

## 2. Cómo leer las matrices

- **Nota:** de 0 a 10, la nota de diversión. Resume seis pilares: lucha por los territorios, pelear hasta
  el final, justicia, estrategia, tensión y sencillez. Qué mide cada uno, con qué umbrales y cómo se ha
  validado está en [`sistema-evaluacion.md`](sistema-evaluacion.md).
- **±:** error típico de la nota. Dos variantes separadas por menos de dos veces ese valor son, a efectos
  prácticos, iguales.
- **Frente al reglamento:** diferencia con el reglamento oficial, medida con las mismas partidas. Lleva
  **✔** cuando la diferencia es real (más de dos errores típicos) y no ruido.
- **Penalización:** puntos que se restan por un defecto grave (partidas sin ganador, partidas largas,
  asientos desiguales, sin cartas entre las que elegir, casi todo azar).
- **Medidas principales:** los datos en bruto, promediados entre 2, 3 y 4 jugadores. «1.º coloca» e
  «Iniciador» son la ventaja en puntos porcentuales sobre lo que sería justo; «Jugar bien» va de 0 (da
  igual cómo juegues) a 100 (gana siempre el que mejor juega); «A dos bandas» son las jugadas hechas con
  cartas en dos o más territorios y dos o más cartas para elegir.

Todas las variantes parten del **reglamento oficial con tus correcciones** (Ladrón y Mensajero solo
sobre la última carta de cada pila; Candado solo en inferioridad y no jugable yendo por delante), que
saca un **6,6**. Juega la IA (ISMCTS con 300 simulaciones por jugada) contra sí misma.

Para repetir o ampliar cualquier tabla:

```bash
bash scripts/exploracion.sh sueltas        # o cartas, combos, extra, finalistas
npm run evaluar -- matrix --file scripts/listas/variantes-sueltas.txt
```

## 3. Variantes sueltas (46)

Cada variante cambia una sola cosa del reglamento oficial. 300 partidas con 2, 3 y 4 jugadores (900 en
total) más 600 para medir cuánto pesa jugar bien.

| # | Configuración | **Nota** | ± | Frente al reglamento | Lucha | Hasta el final | Justicia | Estrategia | Tensión | Sencillez | Penalización | Defectos y avisos |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Dos turnos de respuesta | **7,7** | 0,0 | +1,1 ✔ | 5,6 | 7,1 | 9,0 | 8,4 | 9,2 | 8,5 | — | — |
| 2 | Ladrón y Mensajero sobre cualquier carta | **7,6** | 0,1 | +1,0 ✔ | 5,4 | 6,5 | 9,0 | 7,9 | 9,4 | 9,2 | — | — |
| 3 | Territorios: uno por jugador, máximo 3 | **7,4** | 0,1 | +0,8 ✔ | 5,8 | 6,7 | 8,4 | 6,6 | 9,1 | 9,4 | — | — |
| 4 | Carta tapada y protegida | **7,4** | 0,1 | +0,8 ✔ | 6,6 | 7,0 | 7,5 | 7,4 | 8,8 | 8,0 | — | — |
| 5 | Desafío a 3 cartas | **7,4** | 0,1 | +0,7 ✔ | 5,4 | 7,4 | 8,7 | 6,3 | 9,5 | 8,5 | — | — |
| 6 | El segundo también gana algo | **7,3** | 0,0 | +0,6 ✔ | 6,5 | 6,3 | 7,9 | 7,8 | 8,8 | 7,1 | — | — |
| 7 | Siempre 3 territorios | **7,3** | 0,1 | +0,6 ✔ | 5,2 | 6,3 | 8,4 | 6,7 | 9,2 | 9,6 | — | — |
| 8 | Mensajero mueve cualquier valor | **7,2** | 0,1 | +0,6 ✔ | 4,7 | 6,1 | 8,8 | 7,3 | 9,3 | 9,2 | — | — |
| 9 | Solo dos bonos | **7,2** | 0,1 | +0,6 ✔ | 4,6 | 5,7 | 8,5 | 7,7 | 9,2 | 9,7 | — | — |
| 10 | Victoria a 30 puntos | **7,2** | 0,1 | +0,6 ✔ | 6,0 | 6,3 | 6,6 | 7,8 | 9,0 | 9,0 | — | — |
| 11 | Dos bonos: equilibrio +5 y todo local +4 | **7,2** | 0,1 | +0,6 ✔ | 4,7 | 5,8 | 8,7 | 7,0 | 9,2 | 9,7 | — | — |
| 12 | Un territorio por jugador | **7,1** | 0,1 | +0,5 ✔ | 5,1 | 6,3 | 8,2 | 6,6 | 9,2 | 9,4 | — | — |
| 13 | Carta tapada | **7,1** | 0,1 | +0,5 ✔ | 5,8 | 6,7 | 8,0 | 6,2 | 8,9 | 8,2 | — | — |
| 14 | Mensajero: mueve cartas de valor 1 o 2 | **7,1** | 0,1 | +0,4 ✔ | 4,4 | 5,9 | 8,8 | 7,0 | 9,3 | 9,0 | — | — |
| 15 | Victoria a 40 puntos | **7,1** | 0,1 | +0,4 ✔ | 6,1 | 6,3 | 6,5 | 8,2 | 8,9 | 7,5 | — | — |
| 16 | Bono de equilibrio a +6 | **7,0** | 0,1 | +0,4 ✔ | 4,4 | 5,9 | 8,8 | 6,9 | 9,2 | 9,0 | — | — |
| 17 | Carta tapada: hasta 2 por territorio | **7,0** | 0,2 | +0,4 | 6,2 | 6,7 | 7,0 | 6,3 | 8,9 | 8,2 | — | — |
| 18 | Volteador: la carta volteada vale 0 | **7,0** | 0,1 | +0,4 ✔ | 4,8 | 6,1 | 8,4 | 7,2 | 9,3 | 7,8 | — | — |
| 19 | Bonos de color más altos | **6,9** | 0,1 | +0,2 ✔ | 3,9 | 5,7 | 8,1 | 7,4 | 9,2 | 9,0 | — | — |
| 20 | Retirada: recoger las cartas (no en desafío) | **6,8** | 0,2 | +0,2 | 4,2 | 5,6 | 8,8 | 6,9 | 9,2 | 8,2 | — | — |
| 21 | Candado: inferioridad o igualdad | **6,8** | 0,1 | +0,2 | 3,5 | 5,2 | 8,9 | 7,3 | 9,3 | 9,0 | — | — |
| 22 | Ganar con 3 territorios | **6,8** | 0,1 | +0,2 ✔ | 3,7 | 5,4 | 8,8 | 7,1 | 9,0 | 9,0 | — | — |
| 23 | Ojeador al fondo | **6,8** | 0,1 | +0,2 | 3,7 | 5,3 | 8,7 | 7,1 | 9,2 | 9,0 | — | — |
| 24 | Candado jugable en superioridad | **6,7** | 0,1 | +0,1 | 3,4 | 5,2 | 8,9 | 6,8 | 9,3 | 9,1 | — | — |
| 25 | Carta nueva: Alguacil | **6,7** | 0,5 | +0,1 | 4,0 | 5,4 | 8,2 | 7,5 | 9,2 | 7,8 | — | — |
| 26 | Retirada: recoger las cartas (con 3 o más) | **6,7** | 0,1 | +0,1 | 3,6 | 5,4 | 8,9 | 7,0 | 9,3 | 8,2 | — | — |
| 27 | Mano de 3 | **6,6** | 0,5 | +0,0 | 3,6 | 5,0 | 8,1 | 7,1 | 9,3 | 9,2 | — | — |
| 28 | Reglamento oficial | **6,6** | 0,1 | — | 3,5 | 5,1 | 8,3 | 7,2 | 9,0 | 9,0 | — | — |
| 29 | Ojeador: mira 3 cartas | **6,6** | 0,1 | −0,0 | 3,5 | 5,1 | 8,4 | 6,7 | 9,2 | 9,0 | — | — |
| 30 | Candado sin condición | **6,6** | 0,1 | −0,1 | 2,7 | 4,8 | 8,5 | 7,4 | 9,3 | 9,4 | — | — |
| 31 | Mano de 5 | **6,6** | 0,1 | −0,1 | 3,5 | 5,5 | 8,1 | 6,8 | 9,3 | 8,5 | — | — |
| 32 | Retirada: recoger las cartas | **6,6** | 0,1 | −0,1 | 3,9 | 5,4 | 7,9 | 7,0 | 9,2 | 8,2 | — | — |
| 33 | Consuelo: quien pierde roba 2 | **6,6** | 0,1 | −0,1 | 3,7 | 5,2 | 8,2 | 6,6 | 9,3 | 8,7 | — | — |
| 34 | Compensar al que no empieza | **6,5** | 0,2 | −0,1 | 3,7 | 5,4 | 8,4 | 6,2 | 9,5 | 8,3 | — | — |
| 35 | Carta nueva: Volteador | **6,5** | 0,4 | −0,1 | 4,3 | 5,9 | 8,8 | 6,3 | 9,3 | 7,8 | −0,2 | casi todo azar |
| 36 | Consuelo: el que pierde roba | **6,5** | 0,1 | −0,1 | 3,5 | 5,1 | 8,2 | 6,8 | 9,3 | 8,3 | — | — |
| 37 | 3 territorios con canje | **6,4** | 0,1 | −0,2 | 4,4 | 5,4 | 7,7 | 6,8 | 9,0 | 6,8 | — | — |
| 38 | Canje con retirada | **6,4** | 0,1 | −0,3 ✔ | 3,3 | 5,3 | 8,9 | 7,1 | 9,1 | 6,4 | — | — |
| 39 | Carta nueva: Heraldo | **6,3** | 0,6 | −0,3 | 3,8 | 5,1 | 7,6 | 6,4 | 9,1 | 8,2 | — | — |
| 40 | Bono de equilibrio a +4 | **6,3** | 0,1 | −0,4 ✔ | 2,6 | 4,6 | 8,4 | 6,4 | 9,3 | 9,0 | — | — |
| 41 | Desafío a 5 cartas | **6,2** | 0,2 | −0,5 ✔ | 2,7 | 3,6 | 7,4 | 8,0 | 9,0 | 9,0 | — | — |
| 42 | Retirada: fichas que valen un territorio | **6,2** | 0,1 | −0,5 ✔ | 2,6 | 4,9 | 8,8 | 6,7 | 9,2 | 7,0 | — | — |
| 43 | Mensajero solo propias | **6,1** | 0,1 | −0,5 ✔ | 1,6 | 4,8 | 8,8 | 6,3 | 9,4 | 8,9 | — | — |
| 44 | Puntos: todo o nada, con retirada | **6,1** | 0,0 | −0,5 ✔ | 2,2 | 5,1 | 9,1 | 7,1 | 8,6 | 6,7 | — | — |
| 45 | Mano de 6 | **5,9** | 0,9 | −0,7 | 3,7 | 5,8 | 8,2 | 6,5 | 9,3 | 8,1 | −0,7 | asientos desiguales |
| 46 | Hacen falta 2 cartas para puntuar | **5,6** | 0,5 | −1,1 | 1,9 | 4,6 | 8,3 | 5,6 | 8,8 | 9,0 | −0,3 | casi todo azar |
| 47 | Bonos desde 2 cartas | **4,9** | 0,6 | −1,7 ✔ | 2,1 | 3,7 | 8,8 | 5,2 | 9,3 | 8,6 | −0,9 | casi todo azar |

### Lo que dicen, por familias

**Lo que más mejora el juego**

- **Dos turnos de respuesta (+1,1).** Tras proclamarse un desafío, cada rival tiene dos turnos para
  responder en lugar de uno. Es la mejora más grande y toca justo lo que pedías: sube la lucha
  (disputados 69 → 78 %, reñidos 36 → 47 %), se juega más yendo por detrás (36 → 44 %), el primero en
  colocar pierde casi toda su ventaja (+7 → +3 pp) y es donde más pesa jugar bien. Coste: una frase de
  reglas y partidas un 10 % más largas.
- **Menos territorios en mesa (+0,5 a +0,8).** «Uno por jugador, máximo 3» es la mejor de las tres
  versiones: con menos sitio hay que pelear (disputados 81 %). Además simplifica la preparación.
- **Carta tapada (+0,5; protegida, +0,8).** Ver el apartado 4.
- **Desafío a 3 cartas (+0,7).** Peleas más cortas y más reñidas (51 %), y desaparece la ventaja del
  primero en colocar. A cambio la partida se queda en 10 minutos y hay menos juego a dos bandas (17 %).
- **Mensajero que mueve cualquier valor (+0,6).** La prueba que pediste: funciona. Mover cartas de
  valor 1 o 2 se queda a medio camino (+0,4).
- **Solo dos bonos (+0,6).** Dejar equilibrio (+5) y todo local (+3) mejora la lucha *y* quita dos
  reglas. Es la única variante que sube la nota simplificando.

**Formas de ganar**

- **Victoria por puntos (30 puntos: +0,6; 40 puntos: +0,4).** Casi todos los territorios se disputan
  (93 %) porque todo el que tiene cartas suma. Pero es la variante más injusta con quien no coloca
  primero (+22 pp) y con 40 puntos la partida se alarga a 55 turnos con 4 jugadores.
- **El segundo también gana algo (+0,6).** Mismo efecto de «todos pelean» con mejor justicia, pero
  partidas de 60 turnos con 4 jugadores y dos reglas más (fichas y canje).
- **3 territorios con canje (−0,2).** No compensa lo que complica.

**Mano**

- **Mano de 3, de 5 o de 6: sin efecto.** La partida es la misma. La mano de 5 da algo más donde elegir
  (4,8 cartas distintas frente a 4,1) y sube las opciones por turno de 16 a 19; la de 6 empieza a
  desequilibrar los asientos. Ni siquiera la mano de 2 cambia la mesa (ver la validación). En TOGRA lo
  que decide es *dónde* pones la carta, no cuántas tienes.

**Desafíos y puntuación**

- **Desafío a 5 cartas (−0,5).** Las peleas se deciden antes de acabar: reñidos 28 %, paseos 51 %.
- **Consuelo (el que pierde roba 1 o 2): sin efecto.**
- **Bono de equilibrio:** a +6 mejora (+0,4), a +4 empeora (−0,4). El bono alto es lo que permite
  remontar un territorio.
- **Exigir 2 cartas para puntuar o para tener bono (−1,1 y −1,7).** Las dos peores: apagan la lucha.

**Habilidades**

- **Ladrón y Mensajero sobre cualquier carta (+1,0).** Es la regla que tenía la primera versión
  digital, antes de tu corrección («solo la última carta de cada pila»). La regla del autor se respeta,
  pero conviene que lo sepas: limitarlos a la última carta le cuesta al juego un punto entero.
- **Mensajero solo sobre cartas propias (−0,5).** El texto impreso en la carta empeora el juego.
- **Candado** (en igualdad, jugable en superioridad, sin condición): sin diferencias apreciables.
- **Ojeador** (mirar 3, resto al fondo): sin efecto.

**Cartas nuevas del feedback**

- **Volteador con la carta volteada a 0 puntos (+0,4).** Tal como estaba (vale 1 flexible): sin efecto.
- **Alguacil (+0,1) y Heraldo (−0,3):** dentro del margen de error. El Heraldo apenas llega a usarse:
  su efecto se dispara 0,3 veces por partida.

### Medidas principales de cada variante

| Configuración | Disputados | Reñidos | Paseos | Cambios de líder | Responde al desafío | Juega por detrás | Descolgados | 1.º coloca (pp) | Iniciador (pp) | Asientos (pp) | Jugar bien | A dos bandas | Cartas a elegir | Ganador por detrás | Turnos | Opciones |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Dos turnos de respuesta | 78 % | 47 % | 33 % | 2,60 | 49 % | 44 % | 24 % | 3 | 6 | 1,3 | 45 | 34 % | 4,1 | 56 % | 31 | 15,3 |
| Ladrón y Mensajero sobre cualquier carta | 78 % | 45 % | 32 % | 2,38 | 49 % | 40 % | 26 % | 5 | 7 | 0,0 | 21 | 35 % | 4,1 | 55 % | 29 | 15,7 |
| Territorios: uno por jugador, máximo 3 | 81 % | 45 % | 32 % | 2,70 | 49 % | 47 % | 26 % | 6 | 10 | 3,3 | 15 | 24 % | 4,1 | 53 % | 30 | 10,3 |
| Carta tapada y protegida | 83 % | 58 % | 22 % | 1,96 | 51 % | 44 % | 13 % | 11 | 18 | 1,4 | 23 | 38 % | 4,0 | 50 % | 27 | 15,4 |
| Desafío a 3 cartas | 75 % | 51 % | 29 % | 2,00 | 50 % | 42 % | 18 % | -0 | 2 | 1,8 | 14 | 17 % | 3,9 | 52 % | 20 | 15,3 |
| El segundo también gana algo | 93 % | 45 % | 23 % | 2,20 | 62 % | 42 % | 29 % | 14 | 20 | 0,3 | 29 | 31 % | 4,3 | 54 % | 46 | 16,1 |
| Siempre 3 territorios | 77 % | 43 % | 34 % | 2,50 | 47 % | 44 % | 27 % | 7 | 11 | 3,1 | 18 | 24 % | 4,1 | 53 % | 30 | 11,6 |
| Mensajero mueve cualquier valor | 74 % | 42 % | 37 % | 2,37 | 44 % | 38 % | 24 % | 5 | 8 | 0,6 | 20 | 28 % | 4,1 | 53 % | 28 | 15,7 |
| Solo dos bonos | 75 % | 42 % | 38 % | 2,27 | 44 % | 39 % | 28 % | 5 | 10 | 1,8 | 23 | 30 % | 4,1 | 52 % | 28 | 15,6 |
| Victoria a 30 puntos | 93 % | 43 % | 26 % | 1,95 | 72 % | 42 % | 27 % | 22 | 31 | 1,0 | 44 | 30 % | 4,2 | 53 % | 34 | 15,9 |
| Dos bonos: equilibrio +5 y todo local +4 | 75 % | 44 % | 37 % | 2,21 | 42 % | 39 % | 23 % | 7 | 13 | 0,0 | 13 | 32 % | 4,1 | 54 % | 28 | 15,6 |
| Un territorio por jugador | 77 % | 42 % | 35 % | 2,51 | 46 % | 44 % | 27 % | 7 | 11 | 2,8 | 15 | 24 % | 4,1 | 52 % | 29 | 11,7 |
| Carta tapada | 79 % | 53 % | 27 % | 1,97 | 49 % | 41 % | 15 % | 9 | 16 | 1,3 | 14 | 30 % | 4,0 | 50 % | 27 | 15,5 |
| Mensajero: mueve cartas de valor 1 o 2 | 72 % | 42 % | 38 % | 2,25 | 43 % | 38 % | 25 % | 4 | 10 | 1,4 | 18 | 27 % | 4,1 | 52 % | 28 | 15,7 |
| Victoria a 40 puntos | 94 % | 43 % | 26 % | 1,99 | 73 % | 44 % | 28 % | 20 | 33 | 1,1 | 41 | 34 % | 4,3 | 51 % | 43 | 16,3 |
| Bono de equilibrio a +6 | 74 % | 40 % | 39 % | 2,28 | 42 % | 39 % | 24 % | 4 | 8 | 2,0 | 13 | 31 % | 4,1 | 53 % | 28 | 15,7 |
| Carta tapada: hasta 2 por territorio | 82 % | 56 % | 24 % | 1,87 | 50 % | 40 % | 13 % | 11 | 17 | 3,8 | 24 | 25 % | 4,0 | 51 % | 26 | 15,3 |
| Volteador: la carta volteada vale 0 | 74 % | 43 % | 35 % | 2,34 | 46 % | 39 % | 26 % | 5 | 9 | 2,6 | 16 | 28 % | 4,1 | 53 % | 28 | 15,8 |
| Bonos de color más altos | 70 % | 39 % | 39 % | 2,00 | 39 % | 36 % | 18 % | 8 | 15 | 2,5 | 23 | 27 % | 4,1 | 52 % | 28 | 15,6 |
| Retirada: recoger las cartas (no en desafío) | 73 % | 40 % | 39 % | 2,14 | 41 % | 38 % | 26 % | 6 | 12 | 0,7 | 14 | 31 % | 4,1 | 53 % | 28 | 16,2 |
| Candado: inferioridad o igualdad | 69 % | 37 % | 41 % | 1,90 | 41 % | 35 % | 26 % | 6 | 12 | 0,4 | 19 | 27 % | 4,1 | 53 % | 28 | 15,5 |
| Ganar con 3 territorios | 68 % | 38 % | 42 % | 2,07 | 38 % | 38 % | 25 % | 5 | 12 | 2,9 | 19 | 29 % | 4,3 | 51 % | 44 | 15,8 |
| Ojeador al fondo | 69 % | 38 % | 40 % | 1,99 | 41 % | 36 % | 25 % | 8 | 13 | 0,5 | 20 | 26 % | 4,1 | 52 % | 28 | 15,7 |
| Candado jugable en superioridad | 67 % | 37 % | 42 % | 1,94 | 39 % | 35 % | 25 % | 7 | 11 | 0,0 | 20 | 25 % | 4,1 | 53 % | 27 | 16,1 |
| Carta nueva: Alguacil | 70 % | 39 % | 39 % | 2,14 | 40 % | 37 % | 26 % | 6 | 12 | 2,5 | 17 | 31 % | 4,1 | 53 % | 28 | 15,7 |
| Retirada: recoger las cartas (con 3 o más) | 69 % | 37 % | 42 % | 2,03 | 40 % | 37 % | 26 % | 6 | 12 | 0,6 | 18 | 28 % | 4,1 | 53 % | 28 | 15,8 |
| Mano de 3 | 69 % | 37 % | 42 % | 2,02 | 38 % | 36 % | 27 % | 8 | 14 | 3,3 | 18 | 28 % | 3,3 | 52 % | 28 | 12,6 |
| Reglamento oficial | 69 % | 36 % | 42 % | 2,02 | 40 % | 36 % | 27 % | 7 | 13 | 2,1 | 21 | 26 % | 4,1 | 53 % | 28 | 15,6 |
| Ojeador: mira 3 cartas | 68 % | 38 % | 42 % | 1,96 | 39 % | 36 % | 27 % | 7 | 13 | 2,0 | 15 | 27 % | 4,1 | 52 % | 28 | 15,6 |
| Candado sin condición | 64 % | 36 % | 45 % | 1,63 | 38 % | 31 % | 26 % | 8 | 12 | 0,8 | 24 | 22 % | 4,1 | 52 % | 27 | 15,3 |
| Mano de 5 | 67 % | 38 % | 43 % | 2,04 | 42 % | 36 % | 26 % | 8 | 10 | 2,6 | 18 | 26 % | 4,8 | 53 % | 28 | 18,5 |
| Retirada: recoger las cartas | 71 % | 38 % | 40 % | 2,03 | 41 % | 37 % | 27 % | 6 | 12 | 3,9 | 15 | 31 % | 4,1 | 52 % | 28 | 16,2 |
| Consuelo: quien pierde roba 2 | 69 % | 38 % | 40 % | 1,98 | 41 % | 35 % | 27 % | 7 | 13 | 2,5 | 16 | 26 % | 4,5 | 52 % | 28 | 17,3 |
| Compensar al que no empieza | 69 % | 39 % | 41 % | 2,01 | 41 % | 36 % | 26 % | 7 | 12 | 2,0 | 11 | 26 % | 4,6 | 53 % | 28 | 17,6 |
| Carta nueva: Volteador | 71 % | 41 % | 37 % | 2,13 | 45 % | 36 % | 24 % | 5 | 10 | 1,3 | 8 | 26 % | 4,1 | 53 % | 28 | 15,8 |
| Consuelo: el que pierde roba | 69 % | 37 % | 42 % | 1,99 | 40 % | 35 % | 28 % | 8 | 13 | 2,1 | 17 | 27 % | 4,3 | 52 % | 28 | 16,5 |
| 3 territorios con canje | 80 % | 38 % | 37 % | 1,89 | 56 % | 37 % | 30 % | 15 | 21 | 0,8 | 17 | 26 % | 4,1 | 55 % | 29 | 15,6 |
| Canje con retirada | 68 % | 36 % | 44 % | 1,99 | 43 % | 37 % | 28 % | 7 | 12 | 0,0 | 19 | 28 % | 4,1 | 55 % | 28 | 16,1 |
| Carta nueva: Heraldo | 70 % | 39 % | 40 % | 1,98 | 39 % | 36 % | 27 % | 6 | 14 | 4,2 | 14 | 27 % | 4,1 | 50 % | 28 | 15,8 |
| Bono de equilibrio a +4 | 62 % | 35 % | 45 % | 1,71 | 34 % | 33 % | 22 % | 8 | 16 | 0,8 | 17 | 23 % | 4,1 | 52 % | 28 | 15,7 |
| Desafío a 5 cartas | 68 % | 28 % | 51 % | 2,23 | 32 % | 35 % | 37 % | 10 | 22 | 2,4 | 26 | 41 % | 4,2 | 52 % | 36 | 15,9 |
| Retirada: fichas que valen un territorio | 62 % | 33 % | 48 % | 1,99 | 38 % | 35 % | 26 % | 4 | 12 | 0,8 | 19 | 24 % | 4,2 | 54 % | 29 | 16,7 |
| Mensajero solo propias | 55 % | 32 % | 52 % | 1,65 | 31 % | 34 % | 20 % | 6 | 14 | 0,9 | 21 | 20 % | 4,1 | 52 % | 27 | 15,7 |
| Puntos: todo o nada, con retirada | 60 % | 32 % | 50 % | 1,89 | 43 % | 36 % | 28 % | 2 | 11 | 2,6 | 24 | 27 % | 4,3 | 50 % | 40 | 16,5 |
| Mano de 6 | 69 % | 39 % | 40 % | 1,96 | 43 % | 36 % | 23 % | 6 | 9 | 3,5 | 16 | 26 % | 5,5 | 53 % | 27 | 21,4 |
| Hacen falta 2 cartas para puntuar | 64 % | 32 % | 54 % | 1,40 | 36 % | 51 % | 39 % | 6 | 13 | 2,5 | 8 | 21 % | 4,2 | 53 % | 29 | 16,0 |
| Bonos desde 2 cartas | 63 % | 31 % | 55 % | 1,85 | 36 % | 35 % | 39 % | 7 | 13 | 1,4 | 4 | 21 % | 4,1 | 53 % | 28 | 15,9 |

## 4. Lo que pediste probar

### Retirada que da puntos

La implementé con condiciones configurables: cartas mínimas para retirarse (2 por defecto), si se puede
hacer con el territorio ya en desafío, y qué se cobra (1 punto por carta, la mitad de la fuerza de la
pila o recoger las cartas a la mano). Retirarse gasta el turno.

| Variante | Nota | Frente al reglamento | Retiradas por partida (2 / 3 / 4 jugadores) | Territorios disputados |
|---|---|---|---|---|
| Recoger las cartas (2 o más) | 6,6 | −0,1 | 0,0 / 0,0 / 0,0 | 71 % |
| Recoger las cartas (3 o más) | 6,7 | +0,1 | 0,0 / 0,0 / 0,0 | 69 % |
| Recoger las cartas (no en desafío) | 6,8 | +0,2 | 0,0 / 0,0 / 0,0 | 73 % |
| Canje con retirada (mitad de la fuerza; 15 puntos = territorio) | 6,4 | −0,3 ✔ | 0,0 / 0,1 / 0,1 | 68 % |
| Fichas (1 punto por carta; 6 puntos = territorio) | 6,2 | −0,5 ✔ | 0,3 / 0,6 / 1,6 | 62 % |
| Todo o nada (a 30 puntos; retirarse da la mitad) | 6,1 | −0,5 ✔ | 0,5 / 0,8 / 1,4 | 60 % |

- **Recoger las cartas no se usa.** Perder un turno para recuperar cartas no le compensa nunca a la IA.
- **Cobrar puntos sí se usa, y empeora el juego.** Cuanto más rentable es retirarse, menos territorios
  se disputan (69 → 60 %) y más paseos hay. Es lógico: la retirada premia irse, y tú quieres lo contrario.
- **Lo que sí da motivos para quedarse** es premiar a quien pelea y pierde: «el segundo también gana
  algo» (+0,6; disputados 93 %) o la victoria por puntos, y sobre todo dar más ocasión de remontar:
  dos turnos de respuesta y bono de equilibrio alto.

### Pelear hasta el final aunque otro vaya por delante

Lo mide el pilar «Hasta el final» (5,1 con el reglamento). Las que más lo suben:

| Variante | Hasta el final | Responde a un desafío rival | Juega yendo por detrás | Perdedores descolgados |
|---|---|---|---|---|
| Reglamento oficial | 5,1 | 40 % | 36 % | 27 % |
| Desafío a 3 cartas | 7,4 | 50 % | 42 % | 18 % |
| Dos turnos de respuesta | 7,1 | 49 % | 44 % | 24 % |
| Carta tapada y protegida | 7,0 | 51 % | 44 % | 13 % |
| Un territorio por jugador, máximo 3 | 6,7 | 49 % | 47 % | 26 % |
| Victoria a 30 puntos | 6,3 | 72 % | 42 % | 27 % |
| El segundo también gana algo | 6,3 | 62 % | 42 % | 29 % |

### Jugar a dos bandas y confundir al resto: la carta tapada

Con el reglamento, solo el 26 % de las jugadas se hacen con dos frentes abiertos y cartas para elegir, y
todo lo que hay en la mesa está a la vista: no hay forma de despistar. Por eso añadí una mecánica nueva,
la **carta tapada**:

> Al jugar una carta puedes ponerla boca abajo sin enseñarla (una por territorio). No activa su
> habilidad, cuenta como una carta más y se descubre al resolverse el desafío, donde puntúa con normalidad.

| Variante | Nota | Disputados | Reñidos | Paseos | Descolgados | A dos bandas | Tapadas por partida (2 / 3 / 4 jugadores) |
|---|---|---|---|---|---|---|---|
| Reglamento oficial | 6,6 | 69 % | 36 % | 42 % | 27 % | 26 % | — |
| Carta tapada (Ladrón y Mensajero pueden llevársela a ciegas) | 7,1 (+0,5 ✔) | 79 % | 53 % | 27 % | 15 % | 30 % | 4,7 / 7,1 / 9,8 |
| Carta tapada y protegida (ninguna habilidad la toca) | 7,4 (+0,8 ✔) | 83 % | 58 % | 22 % | 13 % | 38 % | 4,6 / 7,4 / 10,8 |
| Carta tapada, hasta 2 por territorio | 7,0 (+0,4) | 82 % | 56 % | 24 % | 13 % | 25 % | 6,2 / 9,8 / 13,7 |

- Es la variante que **más sube la lucha** de todas las probadas (pilar 3,5 → 6,6): como nadie sabe con
  seguridad quién va ganando, nadie da un territorio por perdido. Los perdedores descolgados bajan a la mitad.
- Se usa mucho: una de cada cuatro cartas se juega tapada.
- La versión protegida es mejor y tiene una lectura sencilla: «una carta tapada no se toca».
- Coste: quien inicia el desafío gana algo más a menudo (+13 → +18 pp sobre lo justo).
- **Aviso:** la IA no farolea a propósito. Lo medido es el efecto de la incertidumbre, no el del engaño;
  en mesa, con personas, debería dar todavía más juego. Es la variante que más merece una prueba real.

### Mano de 5 con Heraldos

Era tu ejemplo de combinación. No funciona, y por las dos partes:

| Variante | Nota | Frente al reglamento |
|---|---|---|
| Reglamento oficial | 6,6 | — |
| Mano de 5 | 6,6 | −0,1 |
| Carta nueva: Heraldo | 6,3 | −0,3 |
| Mano de 5 + Heraldo | 6,0 | −0,7 |
| Mano de 5 + desafío a 5 cartas | 6,2 | −0,4 ✔ |
| Máximo 3 territorios + dos turnos de respuesta | 8,4 | +1,7 ✔ |
| … + mano de 5 | 8,3 | +1,7 ✔ |
| … + Heraldo | 8,0 | +1,3 ✔ |

- **La mano de 5 no cambia la partida**, ni sola ni sobre la mejor base (8,3 frente a 8,4). Solo añade
  opciones por turno. Si te gusta tener más cartas en la mano, no hace daño; pero no es una mejora.
- **El Heraldo resta**, también sobre la mejor base (8,0 frente a 8,4). Su efecto (cerrar el desafío en un
  turno) va justo contra lo que más ayuda al juego, que es dar más tiempo de respuesta. Además casi no
  llega a usarse (0,3 veces por partida) y con 2 jugadores favorece a quien empieza.
- Las diferencias de las dos primeras filas con Heraldo están dentro del margen de error; la de la mejor
  base (−0,4 respecto a esa base) no.

## 5. Equilibrio de cartas

### Qué carta pesa más (reglamento oficial)

- **Ventaja del ganador:** cuántas veces más juega esa carta quien gana la partida que un jugador medio
  (1 = igual).
- **En pila ganadora:** de las veces que la carta llega a una resolución, cuántas está en la pila que
  se lleva el territorio.

| Carta | Puntos | Habilidad | Jugadas por partida | Ventaja del ganador | En pila ganadora |
|---|---|---|---|---|---|
| Road Alliance | 2 flexible | — | 2,24 | 1,16 | 77 % |
| Courts of the Tagus | 2 naranja + 1 azul | — | 1,54 | 1,10 | 75 % |
| Capitulations | 1 naranja + 2 azul | — | 1,50 | 1,14 | 74 % |
| Toledo Steelmaster | 3 naranja | — | 1,04 | 1,17 | 72 % |
| Warden of the Alhambra | 3 azul | — | 1,00 | 1,04 | 71 % |
| Albaicín Silk Guild | 2 azul | — | 1,81 | 0,99 | 68 % |
| Damascene Forge | 2 naranja | — | 1,82 | 1,00 | 67 % |
| Cartographer | 1 naranja + 1 azul | — | 1,97 | 1,04 | 66 % |
| Royal Interpreter | 1 flexible | — | 1,80 | 0,93 | 61 % |
| Mirador Lookout | 1 azul | Ojeador | 1,74 | 0,91 | 57 % |
| Tagus Lookout | 1 naranja | Ojeador | 1,73 | 0,92 | 57 % |
| Sacromonte Guide | 1 azul | Mensajero | 1,97 | 0,92 | 57 % |
| Toledo Emissary | 1 naranja | Mensajero | 1,94 | 0,91 | 55 % |
| Toledo Cutpurse | 1 naranja | Ladrón | 1,75 | 0,98 | 54 % |
| Albayzín Shadow | 1 azul | Ladrón | 1,80 | 0,98 | 52 % |
| Alhambra Gatekeeper | 1 azul | Candado | 1,14 | 0,90 | 47 % |
| Alcázar Sentinel | 1 naranja | Candado | 1,12 | 0,75 | 44 % |

| Habilidad | Usos con efecto por partida | Veces sin efecto |
|---|---|---|
| Ojeador | 3,47 | 0 % |
| Mensajero | 3,39 | 14 % |
| Candado | 1,02 | 55 % |
| Ladrón | 3,55 | 0 % |

- **No hay ninguna carta rota.** La que más se asocia a ganar (Toledo Steelmaster, Road Alliance) solo
  aparece un 16–17 % más en manos del ganador.
- **Las cartas de 2 y 3 puntos ganan territorios** (67–77 % en pila ganadora) y las de habilidad, con
  1 punto, ganan menos (52–57 %): es el intercambio previsto entre fuerza y efecto.
- **El Candado es la carta más floja.** Más de la mitad de las veces no tiene efecto (55 %), se juega
  menos que ninguna (1,1 por partida frente a 1,8, porque no se puede jugar yendo por delante) y es la
  que menos está en pilas ganadoras (44–47 %). Es la consecuencia directa de la regla «solo en
  inferioridad».
- **El Mensajero falla el 14 % de las veces** (no hay carta de valor 1 destapada que mover); con
  «cualquier valor» falla el 5 %.

### Cambiar el número de copias

El mazo tiene 62 cartas. Cada fila cambia las copias de un tipo de carta y deja el resto igual.

| # | Configuración | **Nota** | ± | Frente al reglamento | Lucha | Hasta el final | Justicia | Estrategia | Tensión | Sencillez | Penalización | Defectos y avisos |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Mensajeros: 12 en total | **7,1** | 0,1 | +0,4 ✔ | 4,1 | 5,7 | 9,1 | 7,3 | 9,3 | 9,0 | — | — |
| 2 | Ladrones: 12 en total | **7,0** | 0,1 | +0,4 ✔ | 4,3 | 5,8 | 8,9 | 6,9 | 9,4 | 9,0 | — | — |
| 3 | Cartas de 2 de un color: 4 en total | **6,9** | 0,1 | +0,3 | 4,1 | 5,6 | 8,5 | 6,9 | 9,3 | 9,0 | — | — |
| 4 | Road Alliance (2 flexibles): 2 copias (en vez de 4) | **6,8** | 0,1 | +0,2 | 3,9 | 5,4 | 8,8 | 6,6 | 9,3 | 9,0 | — | — |
| 5 | Sin cartas de 3 puras | **6,8** | 0,4 | +0,2 | 4,3 | 5,7 | 8,6 | 6,5 | 9,3 | 9,0 | −0,1 | casi todo azar |
| 6 | Cartographer (1+1): 6 copias | **6,7** | 0,1 | +0,1 | 3,7 | 5,3 | 8,8 | 6,6 | 9,3 | 8,9 | — | — |
| 7 | Ojeadores: 12 en total | **6,7** | 0,2 | +0,1 | 3,8 | 5,3 | 8,5 | 6,6 | 9,3 | 8,9 | — | — |
| 8 | Candados: 12 en total | **6,7** | 0,1 | +0,1 | 3,8 | 5,2 | 8,1 | 7,1 | 9,2 | 9,0 | — | — |
| 9 | Reglamento oficial | **6,6** | 0,1 | — | 3,5 | 5,1 | 8,3 | 7,2 | 9,0 | 9,0 | — | — |
| 10 | Cartographer (1+1): 2 copias (en vez de 4) | **6,6** | 0,1 | −0,0 | 3,4 | 5,2 | 8,5 | 6,7 | 9,3 | 9,0 | — | — |
| 11 | Cartas de 3 mixtas: 2 en total (en vez de 6) | **6,6** | 0,5 | −0,1 | 4,6 | 5,7 | 8,7 | 6,3 | 9,3 | 9,0 | −0,4 | casi todo azar |
| 12 | Ojeadores: 4 en total (en vez de 8) | **6,5** | 0,2 | −0,1 | 3,3 | 5,0 | 8,1 | 7,0 | 9,2 | 9,1 | — | — |
| 13 | Royal Interpreter (1 flexible): 2 copias (en vez de 4) | **6,5** | 0,2 | −0,1 | 3,6 | 5,2 | 8,0 | 6,4 | 9,3 | 9,0 | — | — |
| 14 | Royal Interpreter (1 flexible): 8 copias | **6,5** | 0,1 | −0,1 | 3,6 | 5,0 | 8,2 | 6,4 | 9,3 | 9,0 | — | — |
| 15 | Cartas de 3 mixtas: 10 en total | **6,5** | 0,1 | −0,1 | 3,2 | 5,0 | 8,4 | 6,6 | 9,2 | 9,0 | — | — |
| 16 | Road Alliance (2 flexibles): 6 copias | **6,5** | 0,1 | −0,2 | 3,3 | 5,0 | 8,2 | 6,6 | 9,2 | 9,0 | — | — |
| 17 | Cartas de 2 de un color: 12 en total (en vez de 8) | **6,4** | 0,1 | −0,2 | 3,3 | 5,0 | 8,0 | 6,6 | 9,2 | 9,0 | — | — |
| 18 | Sin Candados | **6,4** | 0,1 | −0,2 | 3,0 | 5,0 | 8,4 | 6,5 | 9,4 | 8,9 | — | — |
| 19 | Cartas de 3 puras: 8 en total (en vez de 4) | **6,3** | 0,1 | −0,3 ✔ | 3,1 | 4,9 | 7,8 | 6,4 | 9,2 | 9,0 | — | — |
| 20 | Mensajeros: 4 en total (en vez de 8) | **6,3** | 0,1 | −0,4 | 3,0 | 4,7 | 8,1 | 6,2 | 9,3 | 9,0 | — | — |
| 21 | Ladrones: 4 en total (en vez de 8) | **6,0** | 0,1 | −0,6 ✔ | 2,9 | 4,4 | 7,7 | 6,0 | 9,1 | 8,9 | — | — |
| 22 | Candados: 4 en total (en vez de 8) | **6,0** | 0,9 | −0,6 | 3,3 | 5,1 | 7,5 | 7,0 | 9,3 | 8,9 | −0,4 | asientos desiguales |

- **Ladrones y Mensajeros son el motor del juego.** Con 12 de cada (en vez de 8) la nota sube 0,4; con
  4, baja 0,4 y 0,6. Sin ninguna carta de interacción el juego se hunde a 1,9 (ver la validación).
  Si quieres más pelea sin tocar una sola regla, añade copias de estas dos.
- **Las cartas fuertes, cuantas menos, mejor.** Doblar las de 3 puntos puras baja la nota (−0,3 ✔);
  quitarlas, dejar la mitad de las de 2 puntos o de las Road Alliance la sube algo (+0,2 a +0,3, dentro
  del margen de error). Con menos cartas grandes las peleas son más reñidas.
- **Candados:** ni 12 ni ninguno cambian la nota (+0,1 y −0,2). El juego apenas nota si están.
- **Ojeadores, Cartographer y Royal Interpreter:** sin efecto en ningún sentido.

### Dos formas de mejorar el juego sin tocar una regla

Medidas en el apartado 7, solas y sobre la mejor pareja de reglas:

| Cambio en el mazo | Solo | Sobre «máximo 3 territorios + dos turnos de respuesta» (8,4) |
|---|---|---|
| 12 Ladrones y 12 Mensajeros (4 cartas más de cada; mazo de 70) | 7,3 (+0,7 ✔) | 8,7 (+0,3) |
| 10 Ladrones y 10 Mensajeros (mazo de 66) | 6,9 (+0,2) | — |
| Menos cartas fuertes: sin las 4 de 3 puntos puras y con la mitad de las de 2 puntos de un color (mazo de 54) | 7,4 (+0,8 ✔) | 8,7 (+0,3) |

Las dos funcionan y las dos por el mismo motivo: hay más cartas que cambian un territorio y menos que lo
sentencian. Quitar cartas es más barato que imprimir nuevas.

### Recomendaciones de cartas

1. **No reduzcas Ladrones ni Mensajeros.** Si acaso, añade.
2. **Las cartas de 3 puntos puras (Toledo Steelmaster, Warden of the Alhambra) sobran:** son las que
   más se asocian a ganar y el juego mejora sin ellas.
3. **El Candado es la carta a revisar.** Con la regla actual no hace nada más de la mitad de las veces.
   Ninguna de las alternativas probadas (bloquear también en igualdad, poder jugarlo yendo por delante,
   sin condición, 12 copias, ninguna) cambia la nota: hoy es una carta de 1 punto con un efecto
   ocasional. Si quieres que pese, necesita otro efecto; no lo arregla el número de copias.
4. **El Mensajero debería mover cualquier valor.** Casi deja de fallar (14 % → 5 %) y es de las mejoras
   más claras (+0,6).
5. **De las cartas nuevas, solo el Volteador aporta algo**, y solo si la carta volteada vale 0 puntos
   (+0,4 solo; +0,1 sobre la mejor base). El Alguacil es neutro y el Heraldo resta.

## 6. Combinaciones (45)

Con las variantes sueltas de más potencial: un territorio por jugador con máximo 3, dos turnos de
respuesta, carta tapada y protegida, desafío a 3 cartas, Mensajero de cualquier valor y solo dos bonos.
Están todas las parejas entre ellas, las combinaciones con «siempre 3 territorios», con premiar al
segundo, con la mano de 5 y con ganar a 3 territorios, y los tríos y cuartetos más prometedores.

| # | Configuración | **Nota** | ± | Frente al reglamento | Lucha | Hasta el final | Justicia | Estrategia | Tensión | Sencillez | Penalización | Defectos y avisos |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Carta tapada y protegida + Mensajero mueve cualquier valor + Solo dos bonos | **8,9** | 0,0 | +2,2 ✔ | 9,4 | 9,1 | 8,7 | 8,3 | 8,5 | 8,9 | — | — |
| 2 | Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Mensajero mueve cualquier valor + Solo dos bonos | **8,9** | 0,1 | +2,2 ✔ | 8,8 | 8,1 | 9,2 | 8,5 | 9,1 | 9,8 | — | — |
| 3 | Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Mensajero mueve cualquier valor | **8,8** | 0,0 | +2,1 ✔ | 9,0 | 8,4 | 9,1 | 8,2 | 9,0 | 9,1 | — | — |
| 4 | Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Carta tapada y protegida + Mensajero mueve cualquier valor | **8,6** | 0,1 | +2,0 ✔ | 9,3 | 9,1 | 8,3 | 8,0 | 8,5 | 8,1 | — | — |
| 5 | Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Solo dos bonos | **8,6** | 0,1 | +1,9 ✔ | 8,1 | 7,7 | 9,1 | 8,3 | 9,0 | 9,6 | — | — |
| 6 | Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Carta tapada y protegida + Solo dos bonos | **8,5** | 0,1 | +1,9 ✔ | 9,1 | 8,5 | 8,1 | 8,1 | 8,5 | 8,7 | — | — |
| 7 | Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Desafío a 3 cartas | **8,5** | 0,3 | +1,9 ✔ | 8,5 | 8,5 | 8,2 | 8,2 | 9,3 | 8,6 | — | — |
| 8 | Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta | **8,4** | 0,0 | +1,7 ✔ | 7,8 | 7,9 | 9,0 | 8,2 | 9,1 | 8,9 | — | — |
| 9 | Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Carta tapada y protegida | **8,4** | 0,1 | +1,7 ✔ | 9,0 | 8,6 | 8,2 | 7,7 | 8,5 | 8,0 | — | — |
| 10 | Dos turnos de respuesta + Carta tapada y protegida + Mensajero mueve cualquier valor | **8,3** | 0,1 | +1,7 ✔ | 8,6 | 8,5 | 8,0 | 8,6 | 8,6 | 7,8 | — | — |
| 11 | Territorios: uno por jugador, máximo 3 + Mensajero mueve cualquier valor + Solo dos bonos | **8,3** | 0,1 | +1,7 ✔ | 7,5 | 7,3 | 9,4 | 7,4 | 9,2 | 10,0 | — | — |
| 12 | Ladrón y Mensajero sobre cualquier carta + Dos turnos de respuesta | **8,3** | 0,0 | +1,7 ✔ | 7,2 | 7,9 | 8,5 | 9,0 | 9,3 | 8,7 | — | — |
| 13 | Dos turnos de respuesta + Mensajero mueve cualquier valor | **8,3** | 0,0 | +1,6 ✔ | 7,1 | 7,7 | 9,1 | 8,6 | 9,2 | 8,7 | — | — |
| 14 | Siempre 3 territorios + Dos turnos de respuesta | **8,2** | 0,1 | +1,6 ✔ | 7,1 | 7,5 | 9,1 | 8,2 | 9,2 | 9,1 | — | — |
| 15 | Dos turnos de respuesta + Desafío a 3 cartas | **8,2** | 0,1 | +1,6 ✔ | 6,9 | 8,1 | 9,2 | 8,4 | 9,1 | 8,2 | — | — |
| 16 | Territorios: uno por jugador, máximo 3 + Carta tapada y protegida + Mensajero mueve cualquier valor | **8,2** | 0,1 | +1,5 ✔ | 8,6 | 8,3 | 8,0 | 7,0 | 8,8 | 8,7 | — | — |
| 17 | Territorios: uno por jugador, máximo 3 + Mensajero mueve cualquier valor | **8,2** | 0,1 | +1,5 ✔ | 7,2 | 7,4 | 9,2 | 7,4 | 9,2 | 9,6 | — | — |
| 18 | Ladrón y Mensajero sobre cualquier carta + Territorios: uno por jugador, máximo 3 | **8,1** | 0,1 | +1,5 ✔ | 7,3 | 7,9 | 8,6 | 7,2 | 9,2 | 9,6 | — | — |
| 19 | Ganar con 3 territorios + Desafío a 3 cartas + Territorios: uno por jugador, máximo 3 | **8,1** | 0,1 | +1,5 ✔ | 6,6 | 8,0 | 9,4 | 7,3 | 9,1 | 9,4 | — | — |
| 20 | Territorios: uno por jugador, máximo 3 + Carta tapada y protegida + Solo dos bonos | **8,1** | 0,0 | +1,5 ✔ | 8,5 | 8,0 | 7,5 | 7,1 | 8,6 | 9,3 | — | — |
| 21 | Territorios: uno por jugador, máximo 3 + Desafío a 3 cartas | **8,1** | 0,1 | +1,4 ✔ | 6,8 | 8,1 | 9,0 | 7,2 | 9,4 | 9,0 | — | — |
| 22 | Dos turnos de respuesta + El segundo también gana algo | **8,1** | 0,1 | +1,4 ✔ | 7,9 | 7,7 | 8,8 | 8,7 | 8,9 | 6,4 | — | — |
| 23 | Siempre 3 territorios + Mensajero mueve cualquier valor | **8,0** | 0,1 | +1,4 ✔ | 6,7 | 7,1 | 9,1 | 7,4 | 9,2 | 9,8 | — | — |
| 24 | Dos turnos de respuesta + Solo dos bonos | **8,0** | 0,0 | +1,4 ✔ | 6,2 | 6,9 | 9,2 | 8,7 | 9,2 | 9,2 | — | — |
| 25 | Dos turnos de respuesta + Carta tapada y protegida | **8,0** | 0,1 | +1,3 ✔ | 7,9 | 7,9 | 7,6 | 8,4 | 8,6 | 7,6 | — | — |
| 26 | Territorios: uno por jugador, máximo 3 + Victoria a 30 puntos | **7,9** | 0,1 | +1,3 ✔ | 7,7 | 7,7 | 7,2 | 7,5 | 8,9 | 9,4 | — | — |
| 27 | Territorios: uno por jugador, máximo 3 + El segundo también gana algo | **7,9** | 0,0 | +1,2 ✔ | 7,9 | 7,5 | 8,4 | 7,5 | 8,7 | 7,4 | — | — |
| 28 | Territorios: uno por jugador, máximo 3 + Solo dos bonos | **7,8** | 0,1 | +1,2 ✔ | 6,5 | 6,7 | 8,9 | 7,2 | 9,1 | 10,0 | — | — |
| 29 | Carta tapada y protegida + Solo dos bonos | **7,8** | 0,1 | +1,2 ✔ | 7,3 | 7,2 | 7,8 | 7,8 | 8,7 | 8,8 | — | — |
| 30 | Carta tapada y protegida + El segundo también gana algo | **7,8** | 0,0 | +1,2 ✔ | 8,4 | 7,6 | 7,8 | 8,1 | 8,4 | 6,4 | — | — |
| 31 | Carta tapada y protegida + Mensajero mueve cualquier valor | **7,8** | 0,1 | +1,1 ✔ | 7,2 | 7,5 | 8,1 | 7,5 | 8,8 | 8,3 | — | — |
| 32 | Ganar con 3 territorios + Territorios: uno por jugador, máximo 3 | **7,8** | 0,0 | +1,1 ✔ | 6,1 | 6,9 | 9,5 | 7,2 | 8,8 | 9,3 | — | — |
| 33 | Mano de 5 + Dos turnos de respuesta | **7,7** | 0,0 | +1,1 ✔ | 5,9 | 7,3 | 8,9 | 8,2 | 9,2 | 8,1 | — | — |
| 34 | Territorios: uno por jugador, máximo 3 + Carta tapada y protegida | **7,7** | 0,1 | +1,1 ✔ | 8,2 | 7,7 | 7,0 | 6,7 | 8,8 | 8,5 | — | — |
| 35 | Desafío a 3 cartas + Mensajero mueve cualquier valor | **7,7** | 0,1 | +1,1 ✔ | 5,7 | 7,8 | 9,0 | 7,0 | 9,4 | 8,7 | — | — |
| 36 | Ganar con 3 territorios + Desafío a 3 cartas | **7,7** | 0,1 | +1,1 ✔ | 5,3 | 7,5 | 9,4 | 7,3 | 9,1 | 9,1 | — | — |
| 37 | Siempre 3 territorios + Solo dos bonos | **7,7** | 0,1 | +1,0 ✔ | 6,1 | 6,4 | 8,8 | 7,2 | 9,1 | 9,9 | — | — |
| 38 | Mano de 5 + Territorios: uno por jugador, máximo 3 | **7,6** | 0,1 | +1,0 ✔ | 5,9 | 6,9 | 8,8 | 6,8 | 9,2 | 9,4 | — | — |
| 39 | Siempre 3 territorios + Carta tapada | **7,6** | 0,1 | +0,9 ✔ | 7,0 | 7,3 | 8,2 | 6,3 | 8,9 | 8,8 | — | — |
| 40 | Desafío a 3 cartas + Solo dos bonos | **7,5** | 0,1 | +0,9 ✔ | 5,6 | 7,0 | 8,9 | 6,8 | 9,4 | 9,3 | — | — |
| 41 | Carta tapada y protegida + Desafío a 3 cartas | **7,5** | 0,0 | +0,9 ✔ | 7,1 | 7,6 | 7,9 | 6,5 | 8,9 | 7,6 | — | — |
| 42 | Mensajero mueve cualquier valor + Solo dos bonos | **7,4** | 0,1 | +0,8 ✔ | 5,2 | 6,0 | 9,2 | 7,0 | 9,3 | 9,7 | — | — |
| 43 | Mano de 5 + Carta tapada y protegida | **7,3** | 0,1 | +0,6 ✔ | 6,4 | 7,0 | 7,6 | 7,2 | 8,8 | 7,6 | — | — |
| 44 | Reglamento oficial | **6,6** | 0,1 | — | 3,5 | 5,1 | 8,3 | 7,2 | 9,0 | 9,0 | — | — |
| 45 | Mano de 5 + Desafío a 5 cartas | **6,2** | 0,1 | −0,4 ✔ | 2,8 | 3,8 | 8,2 | 7,5 | 9,0 | 8,6 | — | — |
| 46 | Mano de 5 + Carta nueva: Heraldo | **6,0** | 0,6 | −0,7 | 3,6 | 5,4 | 8,0 | 6,5 | 9,2 | 7,7 | −0,4 | asientos desiguales |

- **Las mejoras se suman.** Ninguna pareja estropea a la otra: todas las combinaciones del núcleo superan
  a sus componentes por separado. Las dos variantes sueltas mejores (máximo 3 territorios: +0,8; dos
  turnos de respuesta: +1,1) dan juntas +1,7.
- **La base es «máximo 3 territorios + dos turnos de respuesta» (8,4).** Con solo esas dos reglas los
  territorios disputados pasan del 69 al 92 %, los reñidos del 36 al 53 % y los paseos del 42 al 23 %.
- **Sobre esa base, el Mensajero de cualquier valor es el mejor tercer cambio (8,8)** y «solo dos bonos»
  el mejor cuarto (8,9), que además simplifica: es la combinación con mejor nota de sencillez (9,8).
- **La carta tapada lleva la lucha al máximo** (99 % de territorios disputados, 74 % reñidos, 6 % de
  paseos con las cinco variantes juntas), pero no sube la nota total sobre la versión sin ella: lo que
  gana en lucha lo paga en justicia (quien inicia el desafío gana más a menudo) y en reglas.
- **El desafío a 3 cartas funciona solo, pero no añade nada sobre la base** (8,5 frente a 8,4) y acorta
  mucho las partidas.
- **Premiar al segundo y la victoria por puntos** suben la lucha, pero menos que la base y con más reglas
  (sencillez 6,4–7,4).
- **La mano de 5 no aporta nada apreciable a ninguna combinación:** con dos turnos de respuesta da lo
  mismo que sin ella (7,7 y 7,7); con máximo 3 territorios, 7,6 frente a 7,4 (dentro del margen de
  error); con la carta tapada baja (7,3 frente a 7,4); y sobre la mejor pareja, 8,3 frente a 8,4.
- **Mano de 5 + desafío a 5 cartas (−0,4 ✔)** y **mano de 5 + Heraldo (−0,7)** son las únicas
  combinaciones por debajo del reglamento.

### Medidas principales de cada combinación

| Configuración | Disputados | Reñidos | Paseos | Cambios de líder | Responde al desafío | Juega por detrás | Descolgados | 1.º coloca (pp) | Iniciador (pp) | Asientos (pp) | Jugar bien | A dos bandas | Cartas a elegir | Ganador por detrás | Turnos | Opciones |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Carta tapada y protegida + Mensajero mueve cualquier valor + Solo dos bonos | 99 % | 74 % | 6 % | 3,37 | 67 % | 61 % | 11 % | 3 | 10 | 0,0 | 41 | 42 % | 4,0 | 49 % | 33 | 9,9 |
| Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Mensajero mueve cualquier valor + Solo dos bonos | 94 % | 59 % | 20 % | 4,05 | 65 % | 56 % | 29 % | 1 | 0 | 0,2 | 41 | 33 % | 4,1 | 55 % | 34 | 10,1 |
| Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Mensajero mueve cualquier valor | 95 % | 59 % | 17 % | 3,87 | 65 % | 56 % | 25 % | 3 | 1 | 0,9 | 48 | 31 % | 4,1 | 56 % | 35 | 10,1 |
| Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Carta tapada y protegida + Mensajero mueve cualquier valor | 98 % | 73 % | 7 % | 3,15 | 67 % | 60 % | 12 % | 6 | 10 | 1,0 | 35 | 37 % | 4,0 | 49 % | 32 | 9,9 |
| Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Solo dos bonos | 94 % | 53 % | 23 % | 3,51 | 63 % | 55 % | 31 % | 5 | 4 | 0,0 | 38 | 31 % | 4,1 | 55 % | 34 | 10,0 |
| Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Carta tapada y protegida + Solo dos bonos | 98 % | 70 % | 9 % | 3,05 | 63 % | 59 % | 14 % | 8 | 14 | 0,0 | 37 | 39 % | 4,0 | 49 % | 32 | 9,9 |
| Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Desafío a 3 cartas | 92 % | 60 % | 14 % | 3,03 | 63 % | 58 % | 24 % | 1 | -1 | 3,7 | 38 | 24 % | 4,0 | 54 % | 26 | 9,7 |
| Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta | 92 % | 53 % | 23 % | 3,29 | 62 % | 54 % | 29 % | 6 | 6 | 0,0 | 36 | 29 % | 4,1 | 55 % | 33 | 10,0 |
| Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Carta tapada y protegida | 97 % | 70 % | 9 % | 2,82 | 64 % | 58 % | 14 % | 9 | 12 | 1,0 | 40 | 34 % | 4,0 | 49 % | 32 | 9,9 |
| Dos turnos de respuesta + Carta tapada y protegida + Mensajero mueve cualquier valor | 93 % | 70 % | 11 % | 2,62 | 57 % | 51 % | 12 % | 5 | 10 | 3,2 | 40 | 49 % | 4,0 | 50 % | 31 | 15,1 |
| Territorios: uno por jugador, máximo 3 + Mensajero mueve cualquier valor + Solo dos bonos | 88 % | 52 % | 25 % | 3,35 | 54 % | 51 % | 29 % | 1 | 5 | 0,3 | 19 | 27 % | 4,1 | 55 % | 31 | 10,3 |
| Ladrón y Mensajero sobre cualquier carta + Dos turnos de respuesta | 85 % | 55 % | 25 % | 2,98 | 56 % | 46 % | 23 % | 4 | 1 | 1,9 | 31 | 43 % | 4,1 | 57 % | 31 | 15,4 |
| Dos turnos de respuesta + Mensajero mueve cualquier valor | 84 % | 53 % | 26 % | 3,13 | 54 % | 46 % | 23 % | 1 | 4 | 0,6 | 39 | 37 % | 4,1 | 55 % | 31 | 15,4 |
| Siempre 3 territorios + Dos turnos de respuesta | 86 % | 51 % | 27 % | 3,10 | 57 % | 51 % | 28 % | 4 | 6 | 0,0 | 39 | 31 % | 4,1 | 55 % | 33 | 11,3 |
| Dos turnos de respuesta + Desafío a 3 cartas | 81 % | 57 % | 23 % | 2,59 | 54 % | 48 % | 19 % | -3 | -2 | 0,4 | 40 | 26 % | 4,0 | 56 % | 23 | 14,9 |
| Territorios: uno por jugador, máximo 3 + Carta tapada y protegida + Mensajero mueve cualquier valor | 93 % | 65 % | 12 % | 2,78 | 61 % | 54 % | 13 % | 9 | 13 | 1,4 | 34 | 30 % | 4,0 | 49 % | 29 | 10,2 |
| Territorios: uno por jugador, máximo 3 + Mensajero mueve cualquier valor | 86 % | 51 % | 25 % | 3,17 | 54 % | 50 % | 26 % | 2 | 6 | 0,9 | 21 | 25 % | 4,1 | 54 % | 31 | 10,3 |
| Ladrón y Mensajero sobre cualquier carta + Territorios: uno por jugador, máximo 3 | 86 % | 52 % | 24 % | 3,04 | 57 % | 49 % | 24 % | 5 | 3 | 1,3 | 18 | 28 % | 4,1 | 55 % | 30 | 10,3 |
| Ganar con 3 territorios + Desafío a 3 cartas + Territorios: uno por jugador, máximo 3 | 82 % | 54 % | 23 % | 2,43 | 51 % | 52 % | 20 % | -1 | 1 | 1,2 | 30 | 19 % | 4,1 | 51 % | 36 | 10,4 |
| Territorios: uno por jugador, máximo 3 + Carta tapada y protegida + Solo dos bonos | 93 % | 64 % | 13 % | 2,72 | 59 % | 54 % | 14 % | 8 | 16 | 2,5 | 26 | 32 % | 4,0 | 49 % | 29 | 10,2 |
| Territorios: uno por jugador, máximo 3 + Desafío a 3 cartas | 82 % | 55 % | 22 % | 2,47 | 54 % | 52 % | 20 % | 0 | 0 | 1,8 | 24 | 17 % | 3,9 | 54 % | 22 | 10,0 |
| Dos turnos de respuesta + El segundo también gana algo | 96 % | 55 % | 18 % | 2,76 | 62 % | 49 % | 26 % | 7 | 11 | 0,9 | 47 | 38 % | 4,4 | 54 % | 50 | 16,0 |
| Siempre 3 territorios + Mensajero mueve cualquier valor | 83 % | 50 % | 27 % | 2,98 | 51 % | 46 % | 26 % | 4 | 7 | 0,0 | 22 | 26 % | 4,1 | 54 % | 31 | 11,7 |
| Dos turnos de respuesta + Solo dos bonos | 81 % | 49 % | 32 % | 2,88 | 51 % | 45 % | 28 % | 4 | 6 | 0,0 | 35 | 37 % | 4,1 | 56 % | 31 | 15,3 |
| Dos turnos de respuesta + Carta tapada y protegida | 90 % | 65 % | 16 % | 2,27 | 53 % | 50 % | 11 % | 10 | 15 | 1,9 | 38 | 47 % | 4,1 | 50 % | 31 | 15,2 |
| Territorios: uno por jugador, máximo 3 + Victoria a 30 puntos | 96 % | 51 % | 19 % | 2,68 | 75 % | 52 % | 24 % | 16 | 24 | 0,0 | 34 | 25 % | 4,1 | 53 % | 34 | 10,4 |
| Territorios: uno por jugador, máximo 3 + El segundo también gana algo | 97 % | 51 % | 17 % | 2,85 | 64 % | 52 % | 27 % | 10 | 14 | 0,0 | 34 | 26 % | 4,3 | 51 % | 49 | 10,9 |
| Territorios: uno por jugador, máximo 3 + Solo dos bonos | 84 % | 48 % | 30 % | 2,96 | 50 % | 49 % | 30 % | 5 | 9 | 0,0 | 19 | 26 % | 4,1 | 52 % | 30 | 10,2 |
| Carta tapada y protegida + Solo dos bonos | 87 % | 59 % | 18 % | 2,14 | 52 % | 47 % | 12 % | 10 | 18 | 0,6 | 26 | 43 % | 4,0 | 50 % | 27 | 15,4 |
| Carta tapada y protegida + El segundo también gana algo | 97 % | 64 % | 11 % | 2,19 | 61 % | 50 % | 15 % | 12 | 22 | 0,3 | 25 | 47 % | 4,2 | 49 % | 44 | 16,0 |
| Carta tapada y protegida + Mensajero mueve cualquier valor | 87 % | 60 % | 19 % | 2,18 | 54 % | 46 % | 12 % | 8 | 16 | 1,6 | 21 | 40 % | 4,0 | 50 % | 28 | 15,5 |
| Ganar con 3 territorios + Territorios: uno por jugador, máximo 3 | 81 % | 46 % | 30 % | 2,77 | 46 % | 49 % | 25 % | 4 | 8 | 0,0 | 24 | 25 % | 4,3 | 52 % | 48 | 10,8 |
| Mano de 5 + Dos turnos de respuesta | 79 % | 48 % | 32 % | 2,70 | 52 % | 44 % | 24 % | 4 | 5 | 1,1 | 38 | 33 % | 4,9 | 57 % | 31 | 18,2 |
| Territorios: uno por jugador, máximo 3 + Carta tapada y protegida | 91 % | 63 % | 14 % | 2,53 | 56 % | 53 % | 14 % | 11 | 18 | 3,2 | 20 | 29 % | 4,0 | 47 % | 28 | 10,2 |
| Desafío a 3 cartas + Mensajero mueve cualquier valor | 76 % | 53 % | 28 % | 2,13 | 53 % | 42 % | 18 % | -2 | -2 | 1,1 | 20 | 17 % | 4,0 | 54 % | 21 | 15,3 |
| Ganar con 3 territorios + Desafío a 3 cartas | 74 % | 50 % | 30 % | 2,05 | 48 % | 43 % | 17 % | -3 | 1 | 2,0 | 24 | 20 % | 4,2 | 51 % | 33 | 15,6 |
| Siempre 3 territorios + Solo dos bonos | 82 % | 47 % | 31 % | 2,74 | 49 % | 46 % | 31 % | 4 | 8 | 0,6 | 19 | 26 % | 4,1 | 53 % | 30 | 11,6 |
| Mano de 5 + Territorios: uno por jugador, máximo 3 | 81 % | 44 % | 31 % | 2,76 | 50 % | 48 % | 28 % | 6 | 8 | 1,4 | 19 | 23 % | 4,8 | 54 % | 30 | 12,1 |
| Siempre 3 territorios + Carta tapada | 85 % | 56 % | 22 % | 2,38 | 53 % | 48 % | 17 % | 8 | 15 | 1,4 | 18 | 25 % | 4,0 | 51 % | 28 | 11,5 |
| Desafío a 3 cartas + Solo dos bonos | 79 % | 50 % | 29 % | 2,03 | 51 % | 42 % | 25 % | -1 | 1 | 2,1 | 17 | 18 % | 4,0 | 52 % | 20 | 15,4 |
| Carta tapada y protegida + Desafío a 3 cartas | 86 % | 66 % | 16 % | 1,67 | 54 % | 46 % | 8 % | 8 | 14 | 1,5 | 27 | 21 % | 3,9 | 48 % | 20 | 15,2 |
| Mensajero mueve cualquier valor + Solo dos bonos | 76 % | 44 % | 36 % | 2,54 | 45 % | 40 % | 28 % | 3 | 8 | 0,9 | 13 | 31 % | 4,1 | 54 % | 29 | 15,7 |
| Mano de 5 + Carta tapada y protegida | 82 % | 57 % | 23 % | 1,93 | 50 % | 44 % | 12 % | 12 | 17 | 0,8 | 22 | 37 % | 4,8 | 49 % | 27 | 18,4 |
| Reglamento oficial | 69 % | 36 % | 42 % | 2,02 | 40 % | 36 % | 27 % | 7 | 13 | 2,1 | 21 | 26 % | 4,1 | 53 % | 28 | 15,6 |
| Mano de 5 + Desafío a 5 cartas | 69 % | 28 % | 50 % | 2,17 | 34 % | 35 % | 35 % | 10 | 20 | 0,0 | 17 | 40 % | 4,9 | 53 % | 36 | 18,7 |
| Mano de 5 + Carta nueva: Heraldo | 68 % | 38 % | 42 % | 2,01 | 40 % | 36 % | 26 % | 6 | 11 | 4,1 | 16 | 26 % | 4,9 | 53 % | 27 | 18,8 |

## 7. Pruebas extra: cartas sobre la mejor base

A raíz de lo anterior: ¿más Ladrones y Mensajeros?, ¿menos cartas fuertes?, ¿y qué pasa al añadir a la
mejor pareja los retoques que por separado quedaban cerca?

| # | Configuración | **Nota** | ± | Frente al reglamento | Lucha | Hasta el final | Justicia | Estrategia | Tensión | Sencillez | Penalización | Defectos y avisos |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Máximo 3 territorios + Dos turnos de respuesta + Menos cartas fuertes | **8,7** | 0,0 | +2,1 ✔ | 8,7 | 8,3 | 9,1 | 8,5 | 9,2 | 8,9 | — | — |
| 2 | Máximo 3 territorios + Dos turnos de respuesta + 12 Ladrones y 12 Mensajeros | **8,7** | 0,0 | +2,1 ✔ | 8,6 | 8,4 | 9,0 | 8,4 | 9,1 | 8,9 | — | — |
| 3 | Máximo 3 territorios + Dos turnos de respuesta + Volteador (la volteada vale 0) | **8,5** | 0,0 | +1,9 ✔ | 8,7 | 8,3 | 9,0 | 8,5 | 9,1 | 7,8 | — | — |
| 4 | Máximo 3 territorios + Dos turnos de respuesta + Carta tapada (sin proteger) | **8,5** | 0,0 | +1,8 ✔ | 9,0 | 8,9 | 8,4 | 7,6 | 8,7 | 8,1 | — | — |
| 5 | Máximo 3 territorios + Dos turnos de respuesta + Bono de equilibrio a +6 | **8,5** | 0,1 | +1,8 ✔ | 8,1 | 8,1 | 8,9 | 8,3 | 9,1 | 8,9 | — | — |
| 6 | Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Candado: inferioridad o igualdad | **8,4** | 0,1 | +1,8 ✔ | 7,9 | 7,8 | 8,9 | 8,4 | 9,1 | 8,9 | — | — |
| 7 | Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Mano de 5 | **8,3** | 0,1 | +1,7 ✔ | 7,9 | 8,0 | 8,6 | 7,9 | 9,1 | 8,9 | — | — |
| 8 | Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Carta nueva: Heraldo | **8,0** | 0,1 | +1,3 ✔ | 7,4 | 7,6 | 8,4 | 7,9 | 9,1 | 8,1 | — | — |
| 9 | Menos cartas fuertes: sin 3 puras y la mitad de las de 2 | **7,4** | 0,1 | +0,8 ✔ | 5,1 | 6,5 | 8,8 | 7,6 | 9,2 | 9,0 | — | — |
| 10 | Ladrones y Mensajeros: 12 de cada | **7,3** | 0,0 | +0,7 ✔ | 4,7 | 5,9 | 8,7 | 7,9 | 9,3 | 9,0 | — | — |
| 11 | Ladrones y Mensajeros: 10 de cada | **6,9** | 0,2 | +0,2 | 4,0 | 5,5 | 8,8 | 6,7 | 9,3 | 9,0 | — | — |
| 12 | Reglamento oficial | **6,6** | 0,1 | — | 3,5 | 5,1 | 8,3 | 7,2 | 9,0 | 9,0 | — | — |

- **Más Ladrones y Mensajeros, o menos cartas fuertes: +0,3 sobre la mejor pareja** (8,7 frente a 8,4),
  y +0,7 y +0,8 sobre el reglamento. Son cambios de mazo, no de reglas.
- **10 de cada no basta** (+0,2, dentro del margen de error): el efecto aparece con 12.
- **El resto de retoques no añade nada a la base:** bono de equilibrio a +6 (8,5), Candado en igualdad
  (8,4), Volteador (8,5, con más reglas), mano de 5 (8,3). El Heraldo la empeora (8,0).
- **Carta tapada sin proteger (8,5) frente a protegida (8,4):** sobre la base dan lo mismo. Sola, la
  protegida era mejor; con dos turnos de respuesta, el Ladrón y el Mensajero ya tienen tiempo de sobra.

## 8. Finalistas, con 1000 partidas y hasta 5 jugadores

Los mejores se han vuelto a medir desde cero: otras partidas (otra semilla), 1000 por número de jugadores
en lugar de 300, y con 2, 3, 4 **y 5** jugadores.

| # | Configuración | **Nota** | ± | Frente al reglamento | Lucha | Hasta el final | Justicia | Estrategia | Tensión | Sencillez | Penalización | Defectos y avisos |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Mensajero mueve cualquier valor + Solo dos bonos | **8,9** | 0,0 | +2,4 ✔ | 9,1 | 8,1 | 9,4 | 8,4 | 9,1 | 9,8 | — | — |
| 2 | Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Mensajero mueve cualquier valor | **8,8** | 0,0 | +2,3 ✔ | 9,1 | 8,3 | 9,4 | 8,2 | 9,1 | 9,1 | — | — |
| 3 | Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Carta tapada y protegida + Mensajero mueve cualquier valor + Solo dos bonos | **8,8** | 0,0 | +2,3 ✔ | 9,5 | 9,2 | 8,3 | 8,2 | 8,5 | 8,9 | — | — |
| 4 | Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Solo dos bonos | **8,6** | 0,0 | +2,1 ✔ | 8,5 | 7,7 | 9,1 | 8,2 | 9,1 | 9,6 | — | — |
| 5 | Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta | **8,4** | 0,0 | +1,9 ✔ | 8,3 | 7,9 | 8,9 | 8,0 | 9,1 | 8,9 | — | — |
| 6 | Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Carta tapada y protegida | **8,3** | 0,0 | +1,8 ✔ | 9,2 | 8,8 | 7,7 | 7,7 | 8,6 | 8,0 | — | — |
| 7 | Reglamento oficial | **6,5** | 0,1 | — | 3,6 | 5,1 | 8,1 | 6,6 | 9,2 | 8,7 | — | — |

- **El orden de la exploración se confirma** con partidas nuevas y más del triple de muestra: las notas
  cambian como mucho 0,1 puntos respecto a las de 300 partidas.
- **La recomendada (8,9) es la mejor**, con todos los pilares por encima de 8 y sin ningún defecto grave.
- **Cada regla añadida a la base suma algo real:** el Mensajero de cualquier valor, +0,4; solo dos
  bonos, +0,2 (y sobre el Mensajero, +0,1 más, con menos reglas).
- **Con carta tapada (8,8)** la lucha (9,5) y el pelear hasta el final (9,2) son los más altos de toda la
  matriz; baja la justicia (8,3) porque iniciar el desafío con una carta que nadie ve da ventaja.
- **La carta tapada necesita compañía:** sobre la base sola queda en 8,3, por debajo de la base (8,4);
  con el Mensajero de cualquier valor y los dos bonos sube a 8,8.

### Medidas principales de los finalistas

| Configuración | Disputados | Reñidos | Paseos | Cambios de líder | Responde al desafío | Juega por detrás | Descolgados | 1.º coloca (pp) | Iniciador (pp) | Asientos (pp) | Jugar bien | A dos bandas | Cartas a elegir | Ganador por detrás | Turnos | Opciones |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Mensajero mueve cualquier valor + Solo dos bonos | 96 % | 61 % | 17 % | 4,32 | 65 % | 60 % | 31 % | 2 | 2 | 0,7 | 40 | 32 % | 4,2 | 60 % | 41 | 10,3 |
| Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Mensajero mueve cualquier valor | 95 % | 60 % | 16 % | 4,09 | 65 % | 59 % | 28 % | 3 | 4 | 1,1 | 42 | 30 % | 4,1 | 60 % | 41 | 10,3 |
| Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Carta tapada y protegida + Mensajero mueve cualquier valor + Solo dos bonos | 99 % | 76 % | 5 % | 3,48 | 66 % | 64 % | 13 % | 5 | 12 | 1,7 | 37 | 40 % | 4,0 | 53 % | 38 | 10,1 |
| Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Solo dos bonos | 95 % | 57 % | 21 % | 3,76 | 62 % | 59 % | 33 % | 6 | 6 | 0,7 | 35 | 30 % | 4,1 | 59 % | 40 | 10,2 |
| Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta | 94 % | 55 % | 21 % | 3,54 | 62 % | 58 % | 31 % | 8 | 8 | 0,3 | 37 | 28 % | 4,1 | 59 % | 40 | 10,2 |
| Territorios: uno por jugador, máximo 3 + Dos turnos de respuesta + Carta tapada y protegida | 98 % | 72 % | 8 % | 3,05 | 64 % | 62 % | 15 % | 9 | 15 | 2,8 | 36 | 34 % | 4,0 | 53 % | 37 | 10,0 |
| Reglamento oficial | 69 % | 38 % | 41 % | 2,00 | 37 % | 37 % | 27 % | 10 | 16 | 1,7 | 14 | 27 % | 4,1 | 56 % | 32 | 17,5 |

### Por número de jugadores

| | Reglamento oficial | | | | Recomendada | | | | Recomendada con carta tapada | | | |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **Jugadores** | **2** | **3** | **4** | **5** | **2** | **3** | **4** | **5** | **2** | **3** | **4** | **5** |
| Territorios disputados | 71 % | 68 % | 68 % | 68 % | 95 % | 93 % | 97 % | 99 % | 99 % | 98 % | 99 % | 100 % |
| Territorios reñidos | 35 % | 38 % | 39 % | 40 % | 47 % | 60 % | 69 % | 69 % | 64 % | 76 % | 83 % | 82 % |
| Se responde a un desafío rival | 47 % | 39 % | 32 % | 29 % | 72 % | 61 % | 62 % | 64 % | 76 % | 62 % | 63 % | 66 % |
| Jugadas a dos bandas | 27 % | 24 % | 29 % | 29 % | 33 % | 34 % | 32 % | 28 % | 39 % | 46 % | 43 % | 34 % |
| El que empieza gana de más (pp sobre el último) | +10 | −4 | +5 | +1 | +4 | +1 | +2 | −2 | +5 | +5 | +8 | +3 |
| Opciones por turno | 11,8 | 15,8 | 19,4 | 22,9 | 7,4 | 11,5 | 11,4 | 10,9 | 7,3 | 11,3 | 11,1 | 10,5 |
| Duración (min) | 10 | 14 | 18 | 22 | 11 | 17 | 24 | 31 | 11 | 16 | 22 | 28 |
| Cartas tapadas por partida | — | — | — | — | — | — | — | — | 5,3 | 9,1 | 13,1 | 16,1 |

- La mejora es mayor cuantos más jugadores: con el reglamento, a más jugadores menos se responde a los
  desafíos (47 → 29 %); con la recomendada se mantiene por encima del 60 %.
- Con 2 jugadores la recomendada también reduce la ventaja de quien empieza (+10 → +4 pp).
- Con 5 jugadores la partida recomendada dura 31 minutos: en el límite de un juego ligero. Si se hace
  larga, lo primero que acorta sin perder lucha es el desafío a 3 cartas.

## 9. Lo que queda fuera

- **Juega una IA.** La matriz dice qué reglas dan pie a pelear, remontar y elegir; no sustituye a una
  prueba en mesa. Las recomendadas están disponibles en la pantalla de preparación del juego digital.
- **El farol no está medido.** La IA no intenta engañar, así que la carta tapada está probablemente
  infravalorada (ver `sistema-evaluacion.md`, apartado 3).
- **No se han probado todas las combinaciones** (son miles): solo las que salen de las variantes sueltas
  con mejor nota. Una variante mediocre sola podría brillar en una combinación concreta.
- **Habilidades propias de cada territorio y el Candado «hasta que se tapa»** (del feedback del Word)
  siguen sin definirse y no se han implementado.
- **Duelo por equipos:** la matriz es para partidas individuales.

## 10. La propuesta del autor y el Candado

Añadido tras la matriz, a petición del autor. Mismas condiciones que la exploración (300 partidas con
2, 3 y 4 jugadores, mismas semillas).

### La propuesta

- **Canje:** se gana con 3 territorios y cada 15 puntos cuentan como uno. En cada desafío todos los que
  tienen cartas suman la fuerza de su pila; el ganador, además, se lleva el territorio (sin puntos extra).
- **Carta tapada** (sin proteger), **Volteador** y **Alguacil** (4 copias de cada uno).
- **Un territorio por jugador, máximo 3.**
- **Desafío a 5 cartas.**
- **Mensajero de cualquier valor** y **solo dos bonos** (la «propuesta completa»; sin estos dos, la
  «propuesta» a secas).

| # | Configuración | **Nota** | ± | Frente al reglamento | Lucha | Hasta el final | Justicia | Estrategia | Tensión | Sencillez | Penalización | Defectos y avisos |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Ídem, a 4 cartas | **8,8** | 0,0 | +2,2 ✔ | 9,2 | 8,9 | 8,8 | 8,2 | 8,6 | 9,1 | — | — |
| 2 | Ídem, sin Volteador ni Alguacil | **8,7** | 0,0 | +2,1 ✔ | 9,4 | 8,4 | 8,5 | 8,3 | 8,5 | 9,1 | — | — |
| 3 | Recomendada + canje a 15 (todos suman su pila) | **8,7** | 0,1 | +2,1 ✔ | 9,3 | 8,8 | 9,0 | 8,3 | 8,9 | 7,6 | — | — |
| 4 | Recomendada + canje a 25 | **8,7** | 0,0 | +2,1 ✔ | 9,2 | 8,5 | 9,3 | 8,4 | 8,9 | 7,6 | — | — |
| 5 | Ídem, sin Volteador ni Alguacil y con Candado en igualdad | **8,7** | 0,1 | +2,0 ✔ | 9,4 | 8,4 | 8,0 | 8,5 | 8,4 | 9,1 | — | — |
| 6 | Propuesta completa, a 4 cartas + dos turnos de respuesta | **8,6** | 0,0 | +2,0 ✔ | 9,4 | 9,3 | 8,6 | 8,5 | 8,5 | 6,7 | — | — |
| 7 | Propuesta completa + dos turnos de respuesta | **8,5** | 0,0 | +1,9 ✔ | 9,7 | 8,8 | 8,1 | 8,8 | 8,4 | 6,7 | — | — |
| 8 | Propuesta completa sin canje + dos turnos de respuesta | **8,5** | 0,1 | +1,9 ✔ | 9,6 | 8,7 | 8,2 | 8,8 | 8,4 | 6,9 | — | — |
| 9 | Propuesta a 4 cartas + dos turnos de respuesta | **8,4** | 0,0 | +1,8 ✔ | 9,2 | 9,0 | 8,3 | 8,1 | 8,6 | 6,7 | — | — |
| 10 | Recomendada sin dos turnos de respuesta + canje a 15 | **8,3** | 0,1 | +1,6 ✔ | 8,2 | 7,9 | 9,1 | 7,6 | 8,8 | 8,1 | — | — |
| 11 | Propuesta completa, con desafío a 4 cartas | **8,2** | 0,0 | +1,6 ✔ | 9,0 | 8,5 | 8,6 | 7,4 | 8,5 | 6,6 | — | — |
| 12 | Propuesta completa sin el canje (se gana con 2 territorios) | **8,2** | 0,1 | +1,5 ✔ | 8,9 | 7,6 | 8,1 | 8,3 | 8,5 | 7,4 | — | — |
| 13 | Propuesta + dos turnos de respuesta | **8,2** | 0,0 | +1,5 ✔ | 9,1 | 8,3 | 7,5 | 8,4 | 8,4 | 6,7 | — | — |
| 14 | Propuesta completa del autor (con Mensajero de cualquier valor y dos bonos) | **7,9** | 0,1 | +1,3 ✔ | 8,8 | 7,6 | 7,7 | 8,2 | 8,3 | 6,7 | — | — |
| 15 | Propuesta, con la carta tapada protegida | **7,8** | 0,0 | +1,2 ✔ | 8,5 | 7,6 | 7,6 | 8,1 | 8,4 | 6,7 | — | — |
| 16 | Propuesta completa sin Volteador ni Alguacil | **7,8** | 0,4 | +1,1 ✔ | 8,4 | 7,5 | 7,5 | 7,5 | 8,3 | 7,4 | — | — |
| 17 | Propuesta sin el desafío a 5 cartas (a 4) | **7,7** | 0,1 | +1,1 ✔ | 8,3 | 7,9 | 7,8 | 7,2 | 8,6 | 6,6 | — | — |
| 18 | Propuesta, con +3 puntos al ganador de cada desafío | **7,5** | 0,1 | +0,9 ✔ | 7,7 | 7,1 | 7,6 | 7,7 | 8,4 | 6,7 | — | — |
| 19 | Propuesta, con canje a 25 puntos | **7,5** | 0,1 | +0,8 ✔ | 7,7 | 6,9 | 7,5 | 7,7 | 8,5 | 6,7 | — | — |
| 20 | Propuesta sin el canje (se gana con 2 territorios) | **7,5** | 0,1 | +0,8 ✔ | 7,6 | 6,9 | 7,9 | 7,4 | 8,6 | 6,7 | — | — |
| 21 | Propuesta del autor | **7,4** | 0,1 | +0,8 ✔ | 7,8 | 7,2 | 7,0 | 7,6 | 8,4 | 6,7 | — | — |
| 22 | Propuesta sin Volteador ni Alguacil | **7,2** | 0,1 | +0,6 ✔ | 7,4 | 6,9 | 7,4 | 6,8 | 8,4 | 6,7 | — | — |
| 23 | Reglamento oficial | **6,6** | 0,1 | — | 3,5 | 5,1 | 8,3 | 7,2 | 9,0 | 9,0 | — | — |

**La propuesta completa saca un 7,9: mejora con claridad al reglamento (+1,3 ✔) y queda un punto por
debajo de la recomendada (8,9).**

| Medida | Reglamento | Propuesta completa | Recomendada |
|---|---|---|---|
| Nota | 6,6 | 7,9 | 8,9 |
| Territorios disputados | 69 % | 97 % | 94 % |
| Territorios reñidos | 36 % | 58 % | 59 % |
| Paseos | 42 % | 16 % | 20 % |
| Se responde a un desafío rival | 40 % | 68 % | 65 % |
| Jugadas a dos bandas | 26 % | 42 % | 33 % |
| Ventaja del primero en colocar | +7 pp | +9 pp | +1 pp |
| Ventaja de quien inicia el desafío | +13 pp | +21 pp | 0 pp |
| Jugar bien (0–100) | 21 | 21 | 41 |
| Pilar de sencillez | 9,0 | 6,7 | 9,8 |

En lucha está a la altura de la recomendada, y en juego a dos bandas la supera. Pierde en tres sitios:
quien inicia el desafío gana demasiado a menudo, pensar pesa la mitad, y lleva cuatro mecánicas nuevas
(canje, carta tapada, Volteador y Alguacil).

**Pieza a pieza**, partiendo de la propuesta completa (7,9):

| Cambio | Nota | Efecto |
|---|---|---|
| Añadir dos turnos de respuesta | 8,5 | **+0,6** |
| Añadir dos turnos de respuesta y bajar el desafío a 4 cartas | 8,6 | **+0,7** |
| Bajar el desafío a 4 cartas | 8,2 | +0,3 |
| Quitar el canje (ganar con 2 territorios) | 8,2 | +0,3 |
| Quitar Volteador y Alguacil | 7,8 | −0,1 (dentro del margen) |
| Quitar Mensajero de cualquier valor y dos bonos (la propuesta a secas) | 7,4 | −0,5 |

Y sobre la propuesta a secas (7,4): dar +3 puntos al ganador de cada desafío, 7,5; canje a 25 puntos,
7,5; carta tapada protegida, 7,8.

- **Lo que le falta son los dos turnos de respuesta.** Es el cambio que más la mejora y el que corrige su
  punto flojo: la ventaja de quien inicia baja de +21 a +12 pp y jugar bien pasa de 21 a 33.
- **El desafío a 5 cartas resta (−0,3), salvo con dos turnos de respuesta**, donde casi da igual (8,5
  frente a 8,6). Con las dos cosas juntas sale la partida con más juego a dos bandas de toda la matriz
  (48 % de las jugadas) y la lucha más alta (9,7), a cambio de partidas un 20 % más largas. Si te gusta
  el desafío a 5, que vaya siempre con dos turnos de respuesta.
- **El canje, en esta combinación, no mueve la lucha** (8,8 con él y 8,9 sin él), aunque sí se responde
  más a los desafíos (68 % frente a 58 %). A cambio hay que llevar la cuenta de puntos. Sobre la
  recomendada su efecto es más claro: ver «El canje sobre la recomendada», más abajo.
- **Volteador y Alguacil son neutros** en esta combinación: ni suman ni restan de forma apreciable.
- **El Mensajero de cualquier valor y los dos bonos sí suman** (+0,5), igual que en el resto de la matriz.

**Si quieres tu propuesta en su mejor versión: añádele dos turnos de respuesta** (8,5 con desafío a 5
cartas; 8,6 a 4). Sigue por debajo de la recomendada (8,9) solo por la cantidad de reglas.

Medido después, ya con dos turnos de respuesta:

| Versión (todas con máximo 3 territorios, carta tapada, Mensajero de cualquier valor, dos bonos y dos turnos de respuesta) | Nota |
|---|---|
| Con canje, Volteador, Alguacil y desafío a 5 | 8,5 |
| Sin canje, con Volteador, Alguacil y desafío a 5 | 8,5 |
| Sin canje, sin Volteador ni Alguacil, desafío a 5 | 8,7 |
| Lo anterior con Candado en igualdad | 8,7 |
| Lo anterior con desafío a 4 | 8,8 |

- **Con dos turnos de respuesta el canje ni suma ni resta** (8,5 con él y sin él). Quitarlo es una
  cuestión de tener menos reglas, no de que se juegue mejor.
- **Quitar Volteador y Alguacil sube 0,2**, casi todo por sencillez.
- **Desafío a 5 con dos turnos de respuesta: 8,7 frente a 8,8 a 4 cartas.** A cambio de partidas un 20–25 %
  más largas (52 turnos frente a 44 con 4 jugadores) da más juego a dos bandas (40–47 % de las jugadas
  frente a 32–37 %) y deja algo más de ventaja a quien proclama el desafío.

**¿Perjudican los dos turnos de respuesta a quien va por delante?** Le quitan un privilegio, no lo
castigan. Con el reglamento, quien proclama un desafío lo gana el 64–71 % de las veces cuando lo justo
sería el 48–58 %. Con la recomendada lo gana más o menos lo que le toca: 48 % con 2 jugadores (justo,
51 %), 38 % con 3 (39 %), 36 % con 4 (31 %) y 35 % con 5 (28 %). El desafío a 5 cartas empuja en sentido
contrario (solo, quien proclama gana el 73–78 %), así que las dos reglas juntas se compensan: con desafío
a 5 y dos turnos de respuesta gana el 50–55 % con 3 y 4 jugadores (justo, 30–38 %).

### El canje sobre la recomendada

Pregunta del autor: ¿no anima el canje a seguir poniendo cartas a quien va perdiendo un territorio?
Medido añadiendo el canje (3 territorios para ganar, 15 puntos valen uno, todos suman la fuerza de su
pila) a la combinación recomendada:

| Medida | Recomendada | Recomendada + canje a 15 | Sin dos turnos de respuesta | Sin dos turnos + canje a 15 |
|---|---|---|---|---|
| Nota | 8,9 | 8,7 | 8,3 | 8,3 |
| Pilar de lucha | 8,8 | 9,3 | 7,5 | 8,2 |
| Pilar «hasta el final» | 8,1 | 8,8 | 7,3 | 7,9 |
| Pilar de sencillez | 9,8 | 7,6 | 10,0 | 8,1 |
| Territorios disputados | 94 % | 97 % | 88 % | 94 % |
| Territorios reñidos | 59 % | 62 % | 52 % | 55 % |
| Paseos | 20 % | 15 % | 25 % | 20 % |
| Se responde a un desafío rival | 65 % | 73 % | 54 % | 67 % |
| Perdedores descolgados | 29 % | 24 % | 29 % | 27 % |
| Quien proclama gana el desafío | 41 % | 42 % | 48 % | 50 % |
| Turnos por partida | 34 | 35 | 31 | 32 |

- **Sí: el canje da motivos para seguir.** Se responde más a los desafíos, hay menos paseos y menos
  perdedores descolgados. Suben los dos pilares que le importan al autor (lucha +0,5; hasta el final +0,7).
- **La nota total baja 0,2 solo por la sencillez.** Al canje le asigné a mano un coste en reglas alto
  (apuntar puntos y canjearlos). Ese coste es un criterio, no una medida: si llevar la cuenta no te
  molesta, la versión con canje es igual de buena o algo mejor.
- **El canje ayuda más donde hay un solo turno de respuesta** (lucha 7,5 → 8,2): suple en parte a los dos
  turnos, aunque rinde menos que ellos (8,8).
- **No alarga la partida** ni da más ventaja apreciable a quien proclama. Con canje a 25 puntos la nota
  es la misma y la partida se alarga (41 turnos).

**Criterio del autor (15-12-2026): llevar la cuenta de puntos no es mucho más complejo.** Con el canje
contado como una regla sencilla (coste 1 en lugar de 3), «recomendada + canje» saca un 8,9, igual que la
recomendada, y con un solo turno de respuesta un 8,5. La nota de la propuesta del autor no cambia (7,9):
su sencillez baja por sumar cuatro mecánicas, no por el canje en sí.

Las mismas medidas para la propuesta del autor, con un solo turno de respuesta:

| Medida | Recomendada + canje (2 turnos) | Recomendada + canje (1 turno) | Propuesta del autor (1 turno) | Propuesta a 4 cartas (1 turno) |
|---|---|---|---|---|
| Nota (canje con coste 1) | 8,9 | 8,5 | 7,9 | 8,2 |
| Pilar de lucha | 9,3 | 8,2 | 8,8 | 9,0 |
| Pilar «hasta el final» | 8,8 | 7,9 | 7,6 | 8,5 |
| Pilar de justicia | 9,0 | 9,1 | 7,7 | 8,6 |
| Pilar de estrategia | 8,3 | 7,6 | 8,2 | 7,4 |
| Territorios disputados | 97 % | 94 % | 97 % | 97 % |
| Territorios reñidos | 62 % | 55 % | 58 % | 65 % |
| Paseos | 15 % | 20 % | 16 % | 10 % |
| Se responde a un desafío rival | 73 % | 67 % | 68 % | 70 % |
| Perdedores descolgados | 24 % | 27 % | 21 % | 17 % |
| Quien proclama gana (lo justo) | 42 % (39 %) | 50 % (41 %) | 60 % (39 %) | 51 % (39 %) |
| Jugadas a dos bandas | 32 % | 27 % | 42 % | 29 % |
| Jugar bien (0–100) | 48 | 21 | 21 | 21 |
| Turnos (2 / 3 / 4 jugadores) | 23 / 34 / 48 | 22 / 32 / 44 | 25 / 37 / 48 | 20 / 30 / 39 |

La propuesta del autor pelea tanto como la recomendada con canje; su punto débil es que, con desafío a
5 cartas y un solo turno de respuesta, quien proclama gana el 60 % de las veces cuando lo justo sería
el 39 %. A 4 cartas eso baja al 51 % y las peleas son las más reñidas de la tabla, pero se pierde el
juego a dos bandas (42 % → 29 %).

### Medidas principales de la propuesta y sus variaciones

| Configuración | Disputados | Reñidos | Paseos | Cambios de líder | Responde al desafío | Juega por detrás | Descolgados | 1.º coloca (pp) | Iniciador (pp) | Asientos (pp) | Jugar bien | A dos bandas | Cartas a elegir | Ganador por detrás | Turnos | Opciones |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Ídem, a 4 cartas | 98 % | 68 % | 9 % | 3,24 | 66 % | 58 % | 17 % | 5 | 8 | 0,6 | 41 | 35 % | 4,0 | 51 % | 32 | 9,8 |
| Ídem, sin Volteador ni Alguacil | 97 % | 65 % | 13 % | 3,70 | 64 % | 58 % | 20 % | 5 | 12 | 0,0 | 34 | 44 % | 4,1 | 51 % | 39 | 10,2 |
| Recomendada + canje a 15 (todos suman su pila) | 97 % | 62 % | 15 % | 3,96 | 73 % | 57 % | 24 % | 3 | 3 | 1,4 | 48 | 32 % | 4,1 | 56 % | 35 | 10,1 |
| Recomendada + canje a 25 | 98 % | 61 % | 15 % | 3,92 | 71 % | 57 % | 27 % | 5 | 6 | 0,0 | 47 | 33 % | 4,2 | 53 % | 41 | 10,3 |
| Ídem, sin Volteador ni Alguacil y con Candado en igualdad | 97 % | 64 % | 13 % | 3,74 | 64 % | 58 % | 19 % | 6 | 12 | 1,8 | 40 | 45 % | 4,2 | 51 % | 40 | 10,1 |
| Propuesta completa, a 4 cartas + dos turnos de respuesta | 99 % | 69 % | 7 % | 3,46 | 71 % | 60 % | 16 % | 5 | 8 | 1,1 | 38 | 38 % | 4,1 | 52 % | 33 | 10,1 |
| Propuesta completa + dos turnos de respuesta | 99 % | 64 % | 10 % | 4,02 | 71 % | 59 % | 17 % | 6 | 12 | 1,0 | 33 | 48 % | 4,2 | 53 % | 40 | 10,3 |
| Propuesta completa sin canje + dos turnos de respuesta | 98 % | 64 % | 12 % | 4,13 | 65 % | 59 % | 18 % | 5 | 9 | 1,0 | 35 | 48 % | 4,2 | 52 % | 40 | 10,3 |
| Propuesta a 4 cartas + dos turnos de respuesta | 98 % | 68 % | 7 % | 3,09 | 72 % | 58 % | 16 % | 8 | 11 | 0,7 | 34 | 32 % | 4,1 | 51 % | 32 | 10,1 |
| Recomendada sin dos turnos de respuesta + canje a 15 | 94 % | 55 % | 20 % | 3,31 | 67 % | 52 % | 27 % | 4 | 8 | 1,0 | 21 | 27 % | 4,1 | 56 % | 32 | 10,4 |
| Propuesta completa, con desafío a 4 cartas | 97 % | 65 % | 10 % | 3,08 | 70 % | 55 % | 17 % | 5 | 12 | 0,0 | 21 | 29 % | 4,1 | 52 % | 29 | 10,4 |
| Propuesta completa sin el canje (se gana con 2 territorios) | 94 % | 60 % | 17 % | 3,57 | 58 % | 54 % | 19 % | 5 | 14 | 2,3 | 27 | 43 % | 4,1 | 50 % | 36 | 10,6 |
| Propuesta + dos turnos de respuesta | 99 % | 61 % | 14 % | 3,46 | 72 % | 56 % | 20 % | 11 | 18 | 1,7 | 31 | 40 % | 4,2 | 53 % | 40 | 10,3 |
| Propuesta completa del autor (con Mensajero de cualquier valor y dos bonos) | 97 % | 58 % | 16 % | 3,46 | 68 % | 54 % | 21 % | 9 | 21 | 0,0 | 21 | 42 % | 4,1 | 52 % | 36 | 10,5 |
| Propuesta, con la carta tapada protegida | 97 % | 56 % | 16 % | 3,27 | 67 % | 54 % | 21 % | 12 | 21 | 1,1 | 25 | 44 % | 4,2 | 54 % | 37 | 10,6 |
| Propuesta completa sin Volteador ni Alguacil | 96 % | 55 % | 18 % | 3,31 | 69 % | 54 % | 22 % | 10 | 22 | 1,5 | 21 | 39 % | 4,1 | 54 % | 37 | 10,4 |
| Propuesta sin el desafío a 5 cartas (a 4) | 95 % | 60 % | 14 % | 2,67 | 67 % | 52 % | 20 % | 10 | 17 | 1,0 | 25 | 26 % | 4,1 | 52 % | 29 | 10,4 |
| Propuesta, con +3 puntos al ganador de cada desafío | 95 % | 52 % | 21 % | 2,95 | 68 % | 50 % | 25 % | 12 | 24 | 0,6 | 22 | 36 % | 4,1 | 55 % | 35 | 10,5 |
| Propuesta, con canje a 25 puntos | 96 % | 51 % | 22 % | 3,03 | 64 % | 51 % | 27 % | 13 | 24 | 0,5 | 21 | 37 % | 4,2 | 51 % | 41 | 10,7 |
| Propuesta sin el canje (se gana con 2 territorios) | 90 % | 53 % | 23 % | 3,10 | 53 % | 50 % | 21 % | 10 | 18 | 1,3 | 18 | 37 % | 4,2 | 51 % | 36 | 10,6 |
| Propuesta del autor | 95 % | 52 % | 21 % | 3,00 | 67 % | 50 % | 25 % | 12 | 23 | 3,0 | 23 | 35 % | 4,2 | 53 % | 36 | 10,6 |
| Propuesta sin Volteador ni Alguacil | 95 % | 49 % | 23 % | 2,84 | 67 % | 50 % | 26 % | 13 | 25 | 0,0 | 19 | 32 % | 4,1 | 53 % | 36 | 10,4 |
| Reglamento oficial | 69 % | 36 % | 42 % | 2,02 | 40 % | 36 % | 27 % | 7 | 13 | 2,1 | 21 | 26 % | 4,1 | 53 % | 28 | 15,6 |

### El Candado: ¿también en igualdad?, ¿cuánto dura?

Tres preguntas: si el Candado debe bloquear también cuando estás en igualdad de cartas (hoy solo en
inferioridad), y si el bloqueo debe durar una ronda (como ahora), un solo turno, o hasta que alguien lo
quite. Para esta última hubo que definir la regla:

> **Candado hasta que lo quiten:** el territorio queda bloqueado (nadie juega en él, tampoco quien puso el
> Candado) hasta que un Ladrón descarte ese Candado o un Mensajero lo mueva a otro territorio. Son las
> únicas cartas que pueden tocarlo.

| # | Configuración | **Nota** | ± | Frente al reglamento | Lucha | Hasta el final | Justicia | Estrategia | Tensión | Sencillez | Penalización | Defectos y avisos |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Recomendada + Candado en igualdad | **8,9** | 0,0 | +2,3 ✔ | 9,0 | 8,0 | 9,1 | 8,8 | 9,1 | 9,8 | — | — |
| 2 | Recomendada + Candado en igualdad, de 1 turno | **8,9** | 0,0 | +2,2 ✔ | 8,9 | 8,1 | 9,2 | 8,5 | 9,1 | 9,8 | — | — |
| 3 | Recomendada | **8,9** | 0,1 | +2,2 ✔ | 8,8 | 8,1 | 9,2 | 8,5 | 9,1 | 9,8 | — | — |
| 4 | Recomendada + Candado de 1 turno | **8,8** | 0,0 | +2,2 ✔ | 8,8 | 8,1 | 9,2 | 8,3 | 9,1 | 9,8 | — | — |
| 5 | Propuesta completa + Candado en igualdad | **8,0** | 0,1 | +1,4 ✔ | 8,8 | 7,7 | 7,8 | 8,3 | 8,4 | 6,7 | — | — |
| 6 | Propuesta completa del autor | **7,9** | 0,1 | +1,3 ✔ | 8,8 | 7,6 | 7,7 | 8,2 | 8,3 | 6,7 | — | — |
| 7 | Propuesta completa + Candado en igualdad, de 1 turno | **7,9** | 0,1 | +1,3 ✔ | 8,9 | 7,8 | 7,5 | 8,0 | 8,3 | 6,7 | — | — |
| 8 | Candado: inferioridad o igualdad + Candado de 1 turno | **6,8** | 0,1 | +0,2 | 3,6 | 5,4 | 8,8 | 7,2 | 9,3 | 8,9 | — | — |
| 9 | Candado: inferioridad o igualdad | **6,8** | 0,1 | +0,2 | 3,5 | 5,2 | 8,9 | 7,3 | 9,3 | 9,0 | — | — |
| 10 | Reglamento oficial | **6,6** | 0,1 | — | 3,5 | 5,1 | 8,3 | 7,2 | 9,0 | 9,0 | — | — |
| 11 | Candado de 1 turno | **6,5** | 0,1 | −0,1 | 3,5 | 5,1 | 8,1 | 6,8 | 9,2 | 9,0 | — | — |
| 12 | Candado hasta que lo quiten | **6,2** | 0,2 | −0,4 ✔ | 4,1 | 5,7 | 8,0 | 8,2 | 8,9 | 9,1 | −0,8 | partidas sin ganador |
| 13 | Recomendada + Candado hasta que lo quiten | **5,7** | 0,2 | −1,0 ✔ | 8,9 | 8,2 | 7,5 | 8,5 | 8,2 | 9,8 | −2,8 | partidas sin ganador |
| 14 | Candado: inferioridad o igualdad + Candado hasta que lo quiten | **5,6** | 0,3 | −1,1 ✔ | 4,0 | 5,6 | 7,5 | 7,9 | 8,8 | 9,1 | −1,3 | partidas sin ganador |
| 15 | Recomendada + Candado en igualdad, hasta que lo quiten | **5,5** | 0,0 | −1,1 ✔ | 9,1 | 8,3 | 7,2 | 8,6 | 7,8 | 9,8 | −3,0 | partidas sin ganador |
| 16 | Propuesta completa + Candado en igualdad, hasta que lo quiten | **4,8** | 0,1 | −1,8 ✔ | 9,2 | 8,1 | 6,2 | 8,5 | 7,5 | 6,7 | −3,0 | partidas sin ganador |

| | Sobre el reglamento (6,6) | Sobre la recomendada (8,9) | Sobre la propuesta completa (7,9) |
|---|---|---|---|
| Candado también en igualdad | 6,8 (+0,2) | 8,9 (igual) | 8,0 (+0,1) |
| Candado de un solo turno | 6,5 (−0,1) | 8,8 (igual) | — |
| En igualdad y de un solo turno | 6,8 (+0,2) | 8,9 (igual) | 7,9 (igual) |
| Hasta que lo quiten | 6,2 (−0,4 ✔) | 5,7 (−3,2 ✔) | — |
| En igualdad y hasta que lo quiten | 5,6 (−1,1 ✔) | 5,5 (−3,4 ✔) | 4,8 (−3,1 ✔) |

- **En igualdad: sí.** La nota apenas se mueve (las diferencias están dentro del margen de error), pero
  arregla la carta: el Candado pasa de no tener efecto el 55 % de las veces al 37 %, y de bloquear 1,0
  veces por partida a 1,5. No estropea nada en ninguna de las tres bases. Es la mejora barata para la
  carta más floja del mazo.
- **Una ronda o un solo turno: da igual.** Ninguna medida cambia de forma apreciable. Elige la que te
  resulte más fácil de explicar.
- **Hasta que lo quiten: no.** Empeora en las tres bases, y mucho, porque las partidas se atascan: con
  los territorios bloqueados nadie puede jugar y la partida acaba sin ganador.

| Partidas sin ganador con el Candado «hasta que lo quiten» | 2 jugadores | 3 jugadores | 4 jugadores |
|---|---|---|---|
| Sobre el reglamento | 11 % | 1 % | 1 % |
| Sobre la recomendada | 31 % | 8 % | 22 % |
| Sobre la recomendada, y además en igualdad | 46 % | 13 % | 28 % |
| Sobre la propuesta completa, y además en igualdad | 44 % | 10 % | 11 % |

  Cuantos menos territorios hay en mesa, peor: con 2 jugadores y 2 territorios basta con dos Candados
  para parar la partida. La idea en sí no es mala (sobre el reglamento sube algo la lucha, de 3,5 a 4,1),
  pero necesitaría una salida que no dependa de robar un Ladrón o un Mensajero; por ejemplo, que su
  dueño pueda levantarlo, o que no pueda haber más de un territorio bloqueado. Eso no está probado.

**Recomendación para el Candado: que bloquee en inferioridad o en igualdad, y que dure lo que dura hoy.**
