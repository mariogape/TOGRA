# TOGRA — Sistema de evaluación: la nota de diversión

Este documento explica cómo se decide si una variante de reglas es más divertida que otra, y por qué
nos podemos fiar de esa decisión. El código está en `src/sim/fun.ts` (la nota), `src/sim/evaluate.ts`
(las mediciones) y `src/sim/validate.ts` (las comprobaciones).

## 1. Qué es la nota

Una nota de 0 a 10 que resume lo que el autor quiere del juego:

| Pilar | Peso | Qué pregunta |
|---|---|---|
| **Lucha** | 22 % | ¿Se pelean los territorios, o se los lleva quien llega primero? |
| **Hasta el final** | 18 % | ¿Merece la pena seguir peleando cuando otro va por delante? |
| **Justicia** | 18 % | ¿Gana quien juega mejor, o quien se sienta primero o coloca primero? |
| **Estrategia** | 18 % | ¿Hay decisiones: cartas entre las que elegir, dos bandas, molestar al rival? |
| **Tensión** | 10 % | ¿La partida está abierta, con varias batallas y cambios de líder? |
| **Sencillez** | 14 % | ¿Se explica rápido, no abruma y dura lo que un juego ligero? |

Los criterios son los de la investigación en evaluación automática de juegos (C. Browne, *Evolutionary
Game Design*, 2011: ventaja, compleción, duración, dramatismo, incertidumbre, cambio de líder,
interacción, profundidad), adaptados a un juego de cartas de control de territorios.

### Cómo se calcula

1. **Se juegan partidas.** Por cada variante, la IA (ISMCTS con 300 simulaciones por jugada) juega contra
   sí misma con 2, 3 y 4 jugadores. Además juega contra un bot que no anticipa (1 fuerte contra el resto
   flojos) para medir cuánto pesa jugar bien. La IA nunca ve las manos rivales.
2. **Se miden 25 cosas** en esas partidas (tabla de abajo).
3. **Cada medida se convierte en una utilidad de 0 a 10** con dos umbrales fijos y a la vista: el valor
   inaceptable (0) y el ideal (10); entre medias, proporcional. Algunas medidas tienen un tramo ideal y
   bajan por los dos lados (por ejemplo, que jugar bien importe, pero no tanto que gane siempre el mismo).
4. **Cada pilar es la media de sus utilidades**, promediada entre 2, 3 y 4 jugadores.
5. **La nota es la media ponderada de los pilares menos las penalizaciones** por defectos graves.

### Las medidas

| Pilar | Medida | 0 puntos | 10 puntos |
|---|---|---|---|
| Lucha | Territorios disputados (con 2 o más jugadores) | 50 % | 95 % |
| Lucha | Territorios reñidos (decididos por 2 puntos o menos) | 20 % | 65 % |
| Lucha | Paseos (sin rival, o por 6 puntos o más) | 55 % | 10 % |
| Lucha | Cambios de líder por territorio | 1 | 4 |
| Hasta el final | Turnos en que se responde a un desafío rival pudiendo hacerlo | 25 % | 75 % |
| Hasta el final | Cartas jugadas yendo por detrás en ese territorio | 20 % | 50 % |
| Hasta el final | Fuerza del segundo frente a la del ganador | 50 % | 85 % |
| Hasta el final | Perdedores descolgados (menos de la mitad que el ganador, o sin puntuar) | 55 % | 15 % |
| Hasta el final | Vuelcos: el desafío lo gana quien no iba ganando al proclamarse | 15 % | 50 % |
| Justicia | Ventaja del primero en colocar carta en un territorio, sobre lo justo | +25 pp | 0 pp |
| Justicia | Ventaja de quien inicia el desafío, sobre lo justo | ideal entre 0 y +10 pp | (0 con −20 o +35 pp) |
| Justicia | Desequilibrio real entre asientos (descontado el azar) | 8 pp | 1,5 pp |
| Justicia | Ventaja de conquistar el primer territorio, sobre lo justo | +45 pp | +10 pp |
| Justicia | Partidas sin ganador claro (empates o territorios agotados) | 15 % | 0 % |
| Estrategia | Ventaja de la IA fuerte sobre el bot que no anticipa (0 = azar, 100 = gana siempre) | ideal entre 22 y 45 | (0 con 0 o con 80) |
| Estrategia | Cartas distintas en la mano entre las que elegir | 1 | 3,3 |
| Estrategia | Jugadas a dos bandas: con cartas en 2 o más territorios y 2 o más cartas para elegir | 5 % | 45 % |
| Estrategia | Jugadas fuera del territorio donde el jugador tiene más cartas | 15 % | 50 % |
| Estrategia | Turnos que afectan a un rival (robar, mover, bloquear…) | 8 % | 28 % |
| Tensión | Cambios de líder de la partida, por cada 10 turnos | 1,5 | 4,5 |
| Tensión | El ganador estuvo por detrás (1 = tanto como saldría al azar) | ideal entre 0,55 y 0,9 | (0 con 0,2 o 1,2) |
| Tensión | El líder a tres cuartos de partida acaba ganando (1 = al azar) | ideal entre 1,25 y 2,2 | (0 con 0,8 o 3,6) |
| Tensión | Desafíos resueltos por partida | ideal entre 3 y 8 | (0 con 1 o con 14) |
| Sencillez | Coste en reglas de la variante (criterio, no medida; ver `RULE_COST`) | +3,5 | −1 |
| Sencillez | Opciones por turno | ideal entre 5 y 16 | (0 con 2 o con 32) |
| Sencillez | Duración estimada (medio minuto por turno) | ideal entre 10 y 30 min | (0 con 4 o con 50) |

«Lo justo» es lo que le correspondería a ese jugador si nada diera ventaja: 100 % dividido entre los
jugadores que pelean el territorio (o que juegan la partida).

### Penalizaciones por defectos graves

Un juego injusto o que no termina no se arregla con más lucha. Por eso hay cinco defectos que **restan
directamente de la nota** y no se compensan con otros pilares. Se miran con el número de jugadores en
que peor sale: si el juego se rompe con 4 jugadores, está roto.

| Defecto | Empieza a restar | Resta como máximo |
|---|---|---|
| Partidas sin ganador claro | más del 3 % | 3 puntos (con un tercio de las partidas) |
| Partidas largas | más de 35 minutos | 2 puntos (55 minutos) |
| Asientos desiguales | más de 8 pp de desequilibrio real | 2 puntos (16 pp) |
| Sin cartas entre las que elegir | menos de 2 cartas distintas en la mano | 2 puntos |
| Casi todo azar | la IA fuerte gana menos de un 10 % de lo posible al bot flojo | 1,5 puntos |

### Precisión y comparación entre variantes

- Todas las variantes se miden con **las mismas partidas** (mismas semillas: mismo reparto, mismo orden
  de territorios). Así la diferencia entre dos variantes no depende de que a una le tocaran partidas
  más raras.
- El margen de error de cada nota (**±**) se calcula recalculando la nota cinco veces, dejando fuera
  cada vez una quinta parte de las partidas (*jackknife*).
- La columna «frente al reglamento» de las matrices es una **diferencia emparejada**: se compara cada
  variante con el reglamento oficial bloque a bloque de partidas. Lleva ✔ cuando supera dos errores
  típicos, es decir, cuando la diferencia es real y no ruido.
- «Jugar bien» se mide con otras partidas (IA fuerte contra bot flojo), así que su incertidumbre se
  suma aparte: se mira cuánto cambia la nota al mover esa ventaja un error típico arriba y abajo.
- Con 300 partidas por número de jugadores, el error típico de una nota es de alrededor de 0,1 puntos
  y diferencias de 0,3 puntos ya se distinguen. Los finalistas se repiten con 1000 partidas.

## 2. Validación

Una nota así solo vale si se comprueba. Hay cinco comprobaciones; todas se pueden repetir con
`bash scripts/validacion.sh` y `npm run validar -- <comprobación>`.

**Resumen.** La nota hunde las nueve variantes rotas a propósito, acierta con variantes de control que
no se usaron para ajustarla, da lo mismo al repetir con otras partidas (correlación 0,99), mantiene el
orden con una IA mucho más floja y con una cuatro veces más fuerte (0,96 y 0,95) y no depende de los
pesos elegidos (0,98).

### 2.1 Variantes de control: ¿castiga lo que sabemos que es peor?

Nueve variantes que rompen a propósito un aspecto del juego. Una nota que sirva tiene que bajarlas, y
bajarlas en el pilar que toca. Las columnas de pilares son la diferencia con el reglamento oficial (6,6).

| Variante de control | Qué rompe | Nota | Dif. | ± | Lucha | Hasta el final | Justicia | Estrategia | Tensión | Sencillez | Penalización |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Sin turno de respuesta | Quien llega a 4 cartas se lleva el territorio | **5,6** | −1,1 | 0,1 | −1,0 | **−1,8** | −2,6 | −0,5 | +0,4 | 0,0 | — |
| Solo puntúan 4 cartas (Word literal) | Quien va por detrás no puede ganar | **5,8** | −0,8 | 0,1 | **−2,0** | **−1,2** | −1,0 | +0,9 | −1,3 | −0,1 | — |
| Sin Ladrón, Mensajero ni Candado | Cada uno juega su solitario | **1,9** | −4,7 | 0,1 | −3,5 | −2,6 | −3,7 | **−4,5** | +0,1 | −0,3 | −2,0 (asientos) |
| Mano de 1 carta | No eliges carta: juegas la que te toca | **5,7** | −0,9 | 0,1 | +0,3 | −0,7 | −0,8 | **−1,5** | +0,1 | 0,0 | −0,5 (sin cartas a elegir) |
| Salida con 2 cartas menos | Los que no empiezan salen en desventaja | **4,4** | −2,2 | 0,3 | +0,2 | −0,2 | **−1,2** | −0,3 | −0,3 | +0,3 | −2,0 (asientos) |
| Gana el primer territorio | Una sola conquista decide la partida | **6,3** | −0,4 | 0,1 | +2,2 | +0,7 | **−2,5** | −0,9 | **−1,6** | −1,6 | — |
| Ganar con 4 territorios | Partida larguísima y a veces sin ganador | **3,8** | −2,8 | 0,2 | +1,3 | +1,1 | +0,3 | +0,6 | −0,6 | −0,3 | −3,4 (sin ganador, larga) |
| Seis territorios en mesa | Sobra sitio: nadie necesita pelear | **6,2** | −0,4 | 0,1 | **−1,2** | −0,8 | +0,2 | +0,5 | +0,4 | −1,5 | — |
| Sin bonos | Solo cuenta la fuerza: no hay combos | **5,0** | −1,6 | 0,3 | **−2,3** | **−3,5** | −0,7 | −1,8 | +0,5 | 0,0 | −0,1 (azar) |

**Detectadas 9 de 9**: todas quedan por debajo del reglamento por más de dos errores típicos, y cada una
cae donde debe (en negrita, el pilar o la penalización que se esperaba).

Estas nueve sirvieron además para **ajustar** la nota. La primera versión solo detectaba cinco, y de ahí
salieron tres cambios: medir si el jugador tiene cartas entre las que elegir (la mano de 1 carta pasaba
inadvertida porque la partida, vista desde fuera, es casi la misma), descontar el azar al medir el
desequilibrio entre asientos, y que los defectos graves resten de la nota en lugar de promediarse (ganar
con 4 territorios salía *mejor* que el reglamento porque sus muchas batallas tapaban que la partida no
termina). Como una nota ajustada con unas variantes acierta con ellas por construcción, hace falta la
comprobación siguiente.

### 2.2 Variantes de reserva: ¿acierta con lo que no ha visto?

Ocho variantes de control más, con la predicción escrita **antes** de medirlas
(`scripts/listas/anclas-reserva.txt`) y sin tocar la nota después. Todas debían quedar por debajo del
reglamento; las que son una dosis intermedia de una variante de control, entre esa y el reglamento.

| Variante de reserva | Nota | Dif. | ± | ¿Por debajo del reglamento? | ¿En su sitio entre la versión extrema y el reglamento? |
|---|---|---|---|---|---|
| Un solo jugador por territorio (no hay lucha posible) | **4,5** | −2,2 | 0,4 | Sí | — |
| Partida cortada a los 24 turnos | **2,9** | −3,7 | 0,1 | Sí | — |
| Mitad de cartas de interacción | **5,5** | −1,1 | 0,3 | Sí | Sí (1,9 < 5,5 < 6,6) |
| Bonos a menos de la mitad | **5,5** | −1,2 | 0,1 | Sí | Sí (5,0 < 5,5 < 6,6) |
| Mano de 2 cartas | **6,5** | −0,1 | 0,1 | Sí, pero dentro del margen de error | Sí (5,7 < 6,5 < 6,6) |
| Salida con 1 carta menos | **6,6** | −0,1 | 0,6 | Sí, pero dentro del margen de error | Sí (4,4 < 6,6 < 6,6) |
| Los que no empiezan, con 3 cartas más | **6,7** | 0,0 | 0,1 | No | — |
| Seis territorios y ganar con 3 | **6,6** | 0,0 | 0,1 | No | — |

- **Cuatro aciertos claros**, incluidas las dos dosis intermedias con más efecto: la nota no solo separa
  lo roto de lo sano, también ordena bien «un poco roto» entre los dos.
- **Dos dosis pequeñas** (mano de 2, una carta menos) bajan lo esperado pero menos que el margen de error.
  Es coherente: el daño de verdad está en la versión extrema.
- **Dos predicciones mías que no se cumplen**, y en las dos el error es de la predicción, no de la nota:
  - Dar 3 cartas extra a los que no empiezan *no* hace el juego injusto: los asientos quedan igualados
    (con 2 jugadores, el que empieza gana 4 puntos porcentuales menos que el otro; con 4, 1 menos). Tener
    más cartas da poca ventaja porque solo se juega una por turno; tener menos sí duele (con 2 cartas
    menos, el que empieza gana 33 puntos más). La nota hace bien en no castigarla.
  - «Seis territorios y ganar con 3» mezclaba dos cambios. Seis territorios, solo, baja la nota 0,4; al
    añadir que haya que ganar 3 se recupera. Medido por separado en la matriz final, «ganar con 3» sube
    la nota 0,2: era la mitad buena de la mezcla.

En ningún caso la nota pone por encima del reglamento una variante rota.

### 2.3 Fiabilidad: ¿sale lo mismo al repetir?

Las 12 configuraciones de control se midieron dos veces con partidas distintas (otra semilla).

| | Resultado |
|---|---|
| Correlación entre las dos notas | 0,99 |
| Correlación entre los dos órdenes (Spearman) | 0,99 |
| Diferencia media de nota | 0,15 puntos |
| Diferencia máxima | 0,45 puntos |
| Por pilares | Lucha 1,00 · Hasta el final 1,00 · Justicia 0,98 · Estrategia 0,99 · Tensión 0,98 · Sencillez 1,00 |

El orden de las 12 es el mismo en las dos mediciones salvo intercambios entre vecinas separadas por
menos de 0,2 puntos. El pilar más ruidoso es Justicia, porque el desequilibrio entre asientos necesita
muchas partidas para medirse bien.

### 2.4 Nivel de la IA: ¿depende de quién juega?

Las mismas 12 configuraciones, jugadas por una IA que no anticipa (elige la mejor jugada inmediata) y por
una IA con cuatro veces más búsqueda (ISMCTS 1200). La medida de «jugar bien» se deja fuera de esta
comparación porque depende del propio nivel.

| Comparación con la IA de referencia | Correlación de notas | Correlación de órdenes | Diferencia media |
|---|---|---|---|
| IA que no anticipa | 0,96 | 0,97 | 0,56 |
| IA fuerte (ISMCTS 1200, 150 partidas) | 0,95 | 0,96 | 0,33 |

Las notas absolutas cambian (con la IA floja todo parece algo más divertido: comete errores que abren
las partidas), pero **el orden de las variantes se mantiene**. Las conclusiones sobre qué variante es mejor
no dependen de lo bien que juegue la IA. El pilar más sensible al nivel es Tensión con la IA floja (0,73).

### 2.5 Pesos: ¿depende de cuánto pesa cada pilar?

Se sortean 2000 juegos de pesos, cada pilar entre la mitad y el doble del suyo, y se mira el orden de las
20 configuraciones de control y de reserva.

| | Resultado |
|---|---|
| Correlación media del orden con el de referencia | 0,98 (mínima 0,94) |
| Quitando un pilar entero | entre 0,95 (sin Lucha o sin Justicia) y 0,99 |
| Las dos mejores (cualquier carta, tres territorios) | siguen siendo las dos mejores en el 100 % de los sorteos |

El orden no es fruto de haber elegido unos pesos concretos.

## 3. Límites: lo que la nota no ve

- **Juega una IA, no personas.** Mide si las reglas dan pie a pelear, remontar o elegir; no mide la
  risa en la mesa, el farol entre amigos ni lo bonito de las cartas. Las variantes mejor puntuadas hay
  que probarlas en mesa.
- **La IA no farolea a propósito.** Sí juega con información oculta (no ve las manos ni las cartas
  tapadas de los rivales), pero no intenta engañar. Las mecánicas de engaño (carta tapada) están
  probablemente infravaloradas.
- **El coste en reglas es un criterio, no una medida.** Cada variante tiene asignado a mano cuánto
  complica o simplifica el reglamento (`RULE_COST` en `src/sim/fun.ts`). Es discutible y está a la vista.
- **Los umbrales son una elección.** Decir que el ideal es un 95 % de territorios disputados es una
  decisión de diseño. La comprobación de pesos indica cuánto cambia el orden si se elige otra cosa.
- **Diferencias pequeñas no significan nada.** Dos variantes separadas por menos de dos errores típicos
  (sin ✔) deben considerarse iguales.

## 4. Cómo usarlo

```bash
# Medir variantes (lo ya medido no se repite; --force para repetir)
npm run evaluar -- run --configs oficial,tres-territorios,mano-5+carta-heraldo
npm run evaluar -- run --file scripts/listas/variantes-sueltas.txt --games 300 --skill 300

# Matriz ordenada por nota, desglose de una variante y equilibrio de cartas
npm run evaluar -- matrix --out docs/matriz.md
npm run evaluar -- detail --configs mano-5
npm run evaluar -- cards  --configs oficial

# Comprobaciones de validez
bash scripts/validacion.sh
npm run validar -- anclas
npm run validar -- reserva
npm run validar -- fiabilidad --a anclas --b anclas-b
npm run validar -- niveles --tags anclas,nivel-voraz,nivel-1200
npm run validar -- pesos --tag base
```

Las mediciones se guardan en `docs/evaluacion/datos/<etiqueta>/`, una por variante, con todas las medidas
por número de jugadores. Cambiar un umbral o un peso no obliga a volver a jugar: la nota se recalcula
a partir de lo guardado.
