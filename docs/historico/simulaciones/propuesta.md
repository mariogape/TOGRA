# TOGRA · informe de simulación

Semilla 2027 · bots: ismcts:400

## Ficha · 2 jugadores · 1500 partidas por configuración
| Configuración | Turnos | Min | 1.º −últ. (pp) | Asientos (pp) | 1.er conq. gana | Jug./terr. | Disput. | Reñidos | Paseos | Cambios líder | 1.º coloca gana | Inic. gana | Vuelcos | Cartas perdidas | Bono A | Opciones | Empates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| tres-territorios | 19.8 | 10 | 12.7 | 12.7 | 74 | 1.77 | 77 | 41 | 36 | 2.15 | 57 | 56 | 42 | 39 | 59 | 12.2 | 0 |

## tres-territorios · 2 jugadores · 1500 partidas
Bots: ismcts:400

### Victorias por orden de turno
| Posición | Victorias (IC 95 %) | Frente a lo esperado |
| --- | --- | --- |
| 1.º | 56.3 % (53.8–58.8) | +6.3 pp **significativo** |
| 2.º | 43.7 % (41.2–46.2) | -6.3 pp **significativo** |

### Partida
- Final: conquista 100.0 %
- Empates: 0.0 % (0.0–0.3)
- Turnos: media 19.8 · mediana 20 · p10 15 · p90 25 · mín 9 · máx 34 (unos 10 minutos a medio minuto por turno)
- Rondas: media 9.9 · mediana 10 · p10 8 · p90 13 · mín 5 · máx 17
- Opciones al empezar el turno (carta y territorio): 12.2
- Quien conquista el primer territorio acaba ganando: 73.5 % (71.2–75.7)
- Mano máxima alcanzada: media 5.7 · máx 10
- Partidas que rebarajan los descartes: 0.0 % (0.0–0.3)
- Turnos pasados sin poder jugar: 0.00 por partida
- Cartas que quedan en mesa al terminar: 2.4
- Puntos al terminar: ganador 26.7 · media 22.1

### Lucha por los territorios
- Desafíos resueltos por partida: 2.61 (sin ganador: 0.00)
- Jugadores con cartas en el territorio al resolverse: 1.77
- Disputados (2 o más jugadores con cartas): 76.7 % (75.3–78.0)
- Reñidos (disputados y decididos por 2 puntos o menos): 40.5 % (39.0–42.1)
- Paseos (sin rival o por 6 puntos o más): 36.0 % (34.5–37.5)
- Cambios de líder por territorio: 2.15
- Gana quien puso la primera carta en el territorio: 57.5 % (55.9–59.0)
- Gana el iniciador del desafío: 55.7 % (54.1–57.2)
- Vuelcos (gana otro distinto del que iba ganando al proclamarse): 42.3 % (40.8–43.9)
- Forzados por un Mensajero rival: 1.8 % (1.4–2.3)
- Ganados con menos cartas que el tope: 34.6 % (33.1–36.1)
- Cartas perdidas (en pilas que no ganaron su territorio): 38.6 % (37.9–39.2)
- Vida de un territorio, de su primera carta a su resolución: 11.4 turnos
- Cartas en la pila ganadora: 1 cartas 4.5 % · 2 cartas 14.2 % · 3 cartas 15.9 % · 4 cartas 65.4 %
- Fuerza total del ganador: media 9.2 · mediana 9 · p10 7 · p90 12 · mín 3 · máx 17
- Margen sobre el segundo: media 4.4 · mediana 4 · p10 1 · p90 9 · mín 0 · máx 15
- Desempates: peso del color local 4.0 % · fuerza base 3.3 % · iniciador 0.2 %
- Territorios conquistados: Toledo 50.6 % · Granada 49.4 %

### Bonos
| Bono | En la pila ganadora | En todas las pilas |
| --- | --- | --- |
| A) Equilibrio perfecto | 58.7 % (57.2–60.3) | 42.1 % (41.0–43.3) |
| B) Todo del color del territorio | 9.7 % (8.9–10.7) | 13.2 % (12.5–14.0) |
| C) Monocolor no local | 3.8 % (3.2–4.4) | 8.1 % (7.4–8.7) |
| D) Mayoría local | 19.9 % (18.7–21.2) | 24.2 % (23.2–25.2) |
| Sin bono | 7.9 % (7.0–8.7) | 12.4 % (11.6–13.2) |

### Habilidades
| Habilidad | Usos con efecto / partida | Sin efecto | Sobre rival | Sobre carta propia | Sobre sí mismo | En territorio en desafío |
| --- | --- | --- | --- | --- | --- | --- |
| Ojeador | 2.41 | 0.0 % (0.0–0.1) | — | — | — | — |
| Mensajero | 2.48 | 13.9 % (12.9–15.0) | 60.1 % (58.5–61.7) | 39.9 % (38.3–41.5) | — | 10.3 % (9.3–11.3) |
| Candado | 0.57 | 70.0 % (68.3–71.7) | — | — | — | 18.0 % (15.6–20.7) |
| Ladrón | 2.84 | 0.0 % (0.0–0.1) | 99.4 % (99.1–99.6) | 0.3 % (0.2–0.6) | 0.3 % (0.1–0.5) | 12.9 % (11.9–13.9) |

### Cartas
Ventaja del ganador: jugadas de esa carta por quien gana frente a la media (1,00 = neutro). En pila ganadora: de las copias presentes al resolverse un desafío, cuántas estaban en la pila que ganó.
| Carta | Jugadas / partida | Ventaja del ganador | En pila ganadora |
| --- | --- | --- | --- |
| Road Alliance | 1.54 | 1.13 | 74.9 % (72.7–77.0) |
| Capitulations | 1.06 | 1.09 | 71.1 % (68.4–73.7) |
| Albayzín Shadow | 1.41 | 1.09 | 55.6 % (53.2–58.0) |
| Toledo Cutpurse | 1.43 | 1.08 | 56.2 % (53.8–58.5) |
| Courts of the Tagus | 1.13 | 1.07 | 72.1 % (69.4–74.5) |
| Warden of the Alhambra | 0.69 | 1.04 | 69.1 % (65.6–72.5) |
| Cartographer | 1.18 | 1.02 | 65.8 % (63.2–68.4) |
| Toledo Steelmaster | 0.67 | 1.01 | 67.0 % (63.3–70.4) |
| Damascene Forge | 1.14 | 0.98 | 63.3 % (60.6–65.9) |
| Toledo Emissary | 1.40 | 0.98 | 57.9 % (55.5–60.3) |
| Tagus Lookout | 1.21 | 0.96 | 57.4 % (54.8–60.0) |
| Mirador Lookout | 1.20 | 0.96 | 54.9 % (52.3–57.6) |
| Albaicín Silk Guild | 1.13 | 0.94 | 64.6 % (61.9–67.2) |
| Sacromonte Guide | 1.48 | 0.93 | 55.2 % (52.9–57.5) |
| Royal Interpreter | 1.20 | 0.92 | 61.9 % (59.1–64.6) |
| Alhambra Gatekeeper | 0.98 | 0.90 | 56.7 % (53.7–59.6) |
| Alcázar Sentinel | 0.93 | 0.84 | 50.9 % (47.9–54.0) |

## Ficha · 3 jugadores · 1500 partidas por configuración
| Configuración | Turnos | Min | 1.º −últ. (pp) | Asientos (pp) | 1.er conq. gana | Jug./terr. | Disput. | Reñidos | Paseos | Cambios líder | 1.º coloca gana | Inic. gana | Vuelcos | Cartas perdidas | Bono A | Opciones | Empates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| tres-territorios | 29.0 | 15 | 2.6 | 2.6 | 48 | 2.23 | 82 | 51 | 26 | 2.77 | 49 | 48 | 49 | 48 | 61 | 12.1 | 0 |

## tres-territorios · 3 jugadores · 1500 partidas
Bots: ismcts:400

### Victorias por orden de turno
| Posición | Victorias (IC 95 %) | Frente a lo esperado |
| --- | --- | --- |
| 1.º | 35.0 % (32.6–37.4) | +1.7 pp |
| 2.º | 32.6 % (30.3–35.0) | -0.7 pp |
| 3.º | 32.4 % (30.1–34.8) | -0.9 pp |

### Partida
- Final: conquista 100.0 %
- Empates: 0.0 % (0.0–0.3)
- Turnos: media 29.0 · mediana 29 · p10 20 · p90 38 · mín 13 · máx 50 (unos 15 minutos a medio minuto por turno)
- Rondas: media 9.7 · mediana 10 · p10 7 · p90 13 · mín 4 · máx 17
- Opciones al empezar el turno (carta y territorio): 12.1
- Quien conquista el primer territorio acaba ganando: 47.9 % (45.4–50.5)
- Mano máxima alcanzada: media 6.0 · máx 9
- Partidas que rebarajan los descartes: 4.4 % (3.5–5.6)
- Turnos pasados sin poder jugar: 0.00 por partida
- Cartas que quedan en mesa al terminar: 3.8
- Puntos al terminar: ganador 28.3 · media 22.4

### Lucha por los territorios
- Desafíos resueltos por partida: 3.40 (sin ganador: 0.00)
- Jugadores con cartas en el territorio al resolverse: 2.23
- Disputados (2 o más jugadores con cartas): 82.2 % (81.1–83.2)
- Reñidos (disputados y decididos por 2 puntos o menos): 51.2 % (49.8–52.6)
- Paseos (sin rival o por 6 puntos o más): 26.1 % (24.9–27.3)
- Cambios de líder por territorio: 2.77
- Gana quien puso la primera carta en el territorio: 48.9 % (47.5–50.3)
- Gana el iniciador del desafío: 47.8 % (46.5–49.2)
- Vuelcos (gana otro distinto del que iba ganando al proclamarse): 49.3 % (48.0–50.7)
- Forzados por un Mensajero rival: 1.8 % (1.4–2.2)
- Ganados con menos cartas que el tope: 42.8 % (41.5–44.2)
- Cartas perdidas (en pilas que no ganaron su territorio): 47.9 % (47.4–48.5)
- Vida de un territorio, de su primera carta a su resolución: 15.6 turnos
- Cartas en la pila ganadora: 1 cartas 5.5 % · 2 cartas 16.5 % · 3 cartas 20.9 % · 4 cartas 57.2 %
- Fuerza total del ganador: media 9.2 · mediana 9 · p10 7 · p90 12 · mín 3 · máx 15
- Margen sobre el segundo: media 3.7 · mediana 2 · p10 0 · p90 9 · mín 0 · máx 15
- Desempates: fuerza base 5.3 % · peso del color local 6.1 % · iniciador 0.5 % · orden de turno 0.2 %
- Territorios conquistados: Toledo 50.3 % · Granada 49.7 %

### Bonos
| Bono | En la pila ganadora | En todas las pilas |
| --- | --- | --- |
| A) Equilibrio perfecto | 60.7 % (59.4–62.0) | 41.2 % (40.3–42.1) |
| B) Todo del color del territorio | 9.2 % (8.5–10.0) | 15.8 % (15.1–16.5) |
| C) Monocolor no local | 2.8 % (2.3–3.3) | 9.4 % (8.9–10.0) |
| D) Mayoría local | 20.5 % (19.4–21.6) | 22.8 % (22.0–23.6) |
| Sin bono | 6.8 % (6.1–7.5) | 10.8 % (10.2–11.4) |

### Habilidades
| Habilidad | Usos con efecto / partida | Sin efecto | Sobre rival | Sobre carta propia | Sobre sí mismo | En territorio en desafío |
| --- | --- | --- | --- | --- | --- | --- |
| Ojeador | 3.50 | 0.0 % (0.0–0.1) | — | — | — | — |
| Mensajero | 3.77 | 9.2 % (8.5–9.9) | 65.0 % (63.7–66.2) | 35.0 % (33.8–36.3) | — | 14.9 % (14.0–15.9) |
| Candado | 0.79 | 69.7 % (68.3–71.2) | — | — | — | 25.3 % (22.9–27.8) |
| Ladrón | 3.72 | 0.0 % (0.0–0.1) | 98.6 % (98.3–98.9) | 0.6 % (0.4–0.8) | 0.8 % (0.6–1.0) | 22.6 % (21.6–23.7) |

### Cartas
Ventaja del ganador: jugadas de esa carta por quien gana frente a la media (1,00 = neutro). En pila ganadora: de las copias presentes al resolverse un desafío, cuántas estaban en la pila que ganó.
| Carta | Jugadas / partida | Ventaja del ganador | En pila ganadora |
| --- | --- | --- | --- |
| Capitulations | 1.61 | 1.18 | 63.3 % (61.0–65.6) |
| Road Alliance | 2.43 | 1.14 | 64.2 % (62.3–66.1) |
| Courts of the Tagus | 1.67 | 1.08 | 62.9 % (60.6–65.1) |
| Toledo Cutpurse | 1.86 | 1.06 | 44.6 % (42.5–46.8) |
| Cartographer | 1.94 | 1.03 | 53.5 % (51.4–55.6) |
| Warden of the Alhambra | 1.05 | 1.03 | 63.2 % (60.2–66.0) |
| Albayzín Shadow | 1.87 | 1.02 | 42.9 % (40.8–45.1) |
| Albaicín Silk Guild | 1.72 | 1.01 | 56.7 % (54.5–58.9) |
| Toledo Steelmaster | 1.06 | 1.00 | 60.7 % (57.7–63.6) |
| Damascene Forge | 1.74 | 0.99 | 57.5 % (55.3–59.7) |
| Tagus Lookout | 1.75 | 0.98 | 49.1 % (46.9–51.3) |
| Royal Interpreter | 1.82 | 0.96 | 52.3 % (50.1–54.4) |
| Mirador Lookout | 1.75 | 0.95 | 46.6 % (44.5–48.8) |
| Sacromonte Guide | 2.09 | 0.93 | 43.8 % (41.8–45.7) |
| Toledo Emissary | 2.06 | 0.93 | 44.6 % (42.7–46.6) |
| Alcázar Sentinel | 1.29 | 0.90 | 44.4 % (41.8–46.9) |
| Alhambra Gatekeeper | 1.31 | 0.87 | 45.2 % (42.6–47.7) |

## Ficha · 4 jugadores · 1500 partidas por configuración
| Configuración | Turnos | Min | 1.º −últ. (pp) | Asientos (pp) | 1.er conq. gana | Jug./terr. | Disput. | Reñidos | Paseos | Cambios líder | 1.º coloca gana | Inic. gana | Vuelcos | Cartas perdidas | Bono A | Opciones | Empates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| tres-territorios | 39.5 | 20 | 3.7 | 3.7 | 39 | 2.64 | 87 | 56 | 22 | 3.24 | 49 | 47 | 49 | 53 | 61 | 11.5 | 0 |

## tres-territorios · 4 jugadores · 1500 partidas
Bots: ismcts:400

### Victorias por orden de turno
| Posición | Victorias (IC 95 %) | Frente a lo esperado |
| --- | --- | --- |
| 1.º | 26.7 % (24.5–29.0) | +1.7 pp |
| 2.º | 25.2 % (23.1–27.5) | +0.2 pp |
| 3.º | 25.1 % (23.0–27.4) | +0.1 pp |
| 4.º | 23.0 % (20.9–25.2) | -2.0 pp |

### Partida
- Final: conquista 100.0 %
- Empates: 0.0 % (0.0–0.3)
- Turnos: media 39.5 · mediana 39 · p10 29 · p90 51 · mín 17 · máx 65 (unos 20 minutos a medio minuto por turno)
- Rondas: media 9.9 · mediana 10 · p10 7 · p90 13 · mín 4 · máx 16
- Opciones al empezar el turno (carta y territorio): 11.5
- Quien conquista el primer territorio acaba ganando: 39.1 % (36.6–41.6)
- Mano máxima alcanzada: media 6.1 · máx 9
- Partidas que rebarajan los descartes: 55.3 % (52.8–57.8)
- Turnos pasados sin poder jugar: 0.01 por partida
- Cartas que quedan en mesa al terminar: 5.9
- Puntos al terminar: ganador 29.8 · media 23.1

### Lucha por los territorios
- Desafíos resueltos por partida: 4.12 (sin ganador: 0.00)
- Jugadores con cartas en el territorio al resolverse: 2.64
- Disputados (2 o más jugadores con cartas): 87.0 % (86.2–87.8)
- Reñidos (disputados y decididos por 2 puntos o menos): 56.2 % (54.9–57.4)
- Paseos (sin rival o por 6 puntos o más): 21.8 % (20.8–22.9)
- Cambios de líder por territorio: 3.24
- Gana quien puso la primera carta en el territorio: 48.8 % (47.5–50.0)
- Gana el iniciador del desafío: 47.3 % (46.1–48.6)
- Vuelcos (gana otro distinto del que iba ganando al proclamarse): 49.1 % (47.8–50.3)
- Forzados por un Mensajero rival: 1.7 % (1.4–2.0)
- Ganados con menos cartas que el tope: 43.5 % (42.3–44.8)
- Cartas perdidas (en pilas que no ganaron su territorio): 52.9 % (52.4–53.4)
- Vida de un territorio, de su primera carta a su resolución: 19.9 turnos
- Cartas en la pila ganadora: 1 cartas 3.8 % · 2 cartas 16.8 % · 3 cartas 22.9 % · 4 cartas 56.5 %
- Fuerza total del ganador: media 9.5 · mediana 9 · p10 7 · p90 13 · mín 4 · máx 17
- Margen sobre el segundo: media 3.4 · mediana 2 · p10 0 · p90 8 · mín 0 · máx 17
- Desempates: peso del color local 6.2 % · fuerza base 5.9 % · iniciador 0.9 % · orden de turno 0.8 %
- Territorios conquistados: Toledo 50.1 % · Granada 49.9 %

### Bonos
| Bono | En la pila ganadora | En todas las pilas |
| --- | --- | --- |
| A) Equilibrio perfecto | 61.2 % (60.0–62.4) | 40.5 % (39.8–41.3) |
| B) Todo del color del territorio | 8.5 % (7.8–9.2) | 17.2 % (16.7–17.8) |
| C) Monocolor no local | 2.5 % (2.1–2.9) | 10.8 % (10.3–11.2) |
| D) Mayoría local | 21.2 % (20.2–22.2) | 21.6 % (21.0–22.3) |
| Sin bono | 6.6 % (6.0–7.3) | 9.8 % (9.4–10.3) |

### Habilidades
| Habilidad | Usos con efecto / partida | Sin efecto | Sobre rival | Sobre carta propia | Sobre sí mismo | En territorio en desafío |
| --- | --- | --- | --- | --- | --- | --- |
| Ojeador | 4.39 | 0.0 % (0.0–0.1) | — | — | — | — |
| Mensajero | 4.98 | 9.5 % (8.9–10.2) | 68.2 % (67.1–69.3) | 31.8 % (30.7–32.9) | — | 19.4 % (18.5–20.3) |
| Candado | 1.86 | 53.6 % (52.4–54.9) | — | — | — | 17.7 % (16.3–19.2) |
| Ladrón | 4.56 | 0.0 % (0.0–0.1) | 97.8 % (97.4–98.1) | 0.9 % (0.7–1.1) | 1.3 % (1.1–1.6) | 27.5 % (26.5–28.6) |

### Cartas
Ventaja del ganador: jugadas de esa carta por quien gana frente a la media (1,00 = neutro). En pila ganadora: de las copias presentes al resolverse un desafío, cuántas estaban en la pila que ganó.
| Carta | Jugadas / partida | Ventaja del ganador | En pila ganadora |
| --- | --- | --- | --- |
| Road Alliance | 3.35 | 1.18 | 62.8 % (61.2–64.4) |
| Toledo Steelmaster | 1.45 | 1.14 | 60.8 % (58.3–63.3) |
| Courts of the Tagus | 2.27 | 1.13 | 60.1 % (58.2–62.0) |
| Capitulations | 2.22 | 1.11 | 57.5 % (55.5–59.4) |
| Toledo Cutpurse | 2.27 | 1.04 | 36.3 % (34.4–38.2) |
| Cartographer | 2.88 | 1.03 | 49.5 % (47.8–51.2) |
| Warden of the Alhambra | 1.47 | 1.03 | 58.9 % (56.4–61.4) |
| Albaicín Silk Guild | 2.42 | 1.02 | 52.7 % (50.8–54.6) |
| Damascene Forge | 2.45 | 0.99 | 54.1 % (52.2–56.0) |
| Albayzín Shadow | 2.29 | 0.99 | 36.7 % (34.8–38.6) |
| Royal Interpreter | 2.53 | 0.98 | 44.8 % (43.0–46.7) |
| Tagus Lookout | 2.22 | 0.95 | 40.6 % (38.7–42.6) |
| Toledo Emissary | 2.72 | 0.95 | 38.1 % (36.5–39.8) |
| Mirador Lookout | 2.17 | 0.94 | 39.8 % (37.9–41.8) |
| Alhambra Gatekeeper | 2.02 | 0.92 | 37.1 % (35.1–39.1) |
| Alcázar Sentinel | 1.99 | 0.91 | 37.7 % (35.7–39.7) |
| Sacromonte Guide | 2.79 | 0.90 | 39.5 % (37.8–41.2) |

## Ficha · 5 jugadores · 1500 partidas por configuración
| Configuración | Turnos | Min | 1.º −últ. (pp) | Asientos (pp) | 1.er conq. gana | Jug./terr. | Disput. | Reñidos | Paseos | Cambios líder | 1.º coloca gana | Inic. gana | Vuelcos | Cartas perdidas | Bono A | Opciones | Empates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| tres-territorios | 51.5 | 26 | -1.2 | 2.1 | 31 | 2.99 | 94 | 64 | 13 | 3.95 | 44 | 40 | 54 | 58 | 65 | 11.2 | 0 |

## tres-territorios · 5 jugadores · 1500 partidas
Bots: ismcts:400

### Victorias por orden de turno
| Posición | Victorias (IC 95 %) | Frente a lo esperado |
| --- | --- | --- |
| 1.º | 18.7 % (16.8–20.8) | -1.3 pp |
| 2.º | 19.6 % (17.7–21.7) | -0.4 pp |
| 3.º | 20.9 % (18.9–23.0) | +0.9 pp |
| 4.º | 20.9 % (18.9–23.0) | +0.9 pp |
| 5.º | 19.9 % (18.0–22.0) | -0.1 pp |

### Partida
- Final: conquista 100.0 %
- Empates: 0.0 % (0.0–0.3)
- Turnos: media 51.5 · mediana 50 · p10 41 · p90 66 · mín 22 · máx 84 (unos 26 minutos a medio minuto por turno)
- Rondas: media 10.3 · mediana 10 · p10 8 · p90 13 · mín 4 · máx 17
- Opciones al empezar el turno (carta y territorio): 11.2
- Quien conquista el primer territorio acaba ganando: 30.7 % (28.4–33.0)
- Mano máxima alcanzada: media 6.4 · máx 10
- Partidas que rebarajan los descartes: 93.9 % (92.6–95.0)
- Turnos pasados sin poder jugar: 0.04 por partida
- Cartas que quedan en mesa al terminar: 7.6
- Puntos al terminar: ganador 32.0 · media 24.3

### Lucha por los territorios
- Desafíos resueltos por partida: 4.83 (sin ganador: 0.00)
- Jugadores con cartas en el territorio al resolverse: 2.99
- Disputados (2 o más jugadores con cartas): 94.2 % (93.6–94.7)
- Reñidos (disputados y decididos por 2 puntos o menos): 64.3 % (63.2–65.4)
- Paseos (sin rival o por 6 puntos o más): 13.3 % (12.5–14.1)
- Cambios de líder por territorio: 3.95
- Gana quien puso la primera carta en el territorio: 43.8 % (42.7–45.0)
- Gana el iniciador del desafío: 40.1 % (38.9–41.2)
- Vuelcos (gana otro distinto del que iba ganando al proclamarse): 53.9 % (52.8–55.1)
- Forzados por un Mensajero rival: 2.0 % (1.7–2.4)
- Ganados con menos cartas que el tope: 46.5 % (45.4–47.7)
- Cartas perdidas (en pilas que no ganaron su territorio): 57.9 % (57.5–58.3)
- Vida de un territorio, de su primera carta a su resolución: 23.9 turnos
- Cartas en la pila ganadora: 1 cartas 3.1 % · 2 cartas 16.5 % · 3 cartas 26.9 % · 4 cartas 53.5 %
- Fuerza total del ganador: media 9.7 · mediana 9 · p10 7 · p90 13 · mín 4 · máx 17
- Margen sobre el segundo: media 2.7 · mediana 2 · p10 0 · p90 6 · mín 0 · máx 15
- Desempates: peso del color local 7.9 % · iniciador 1.2 % · fuerza base 8.0 % · orden de turno 1.0 %
- Territorios conquistados: Toledo 50.2 % · Granada 49.8 %

### Bonos
| Bono | En la pila ganadora | En todas las pilas |
| --- | --- | --- |
| A) Equilibrio perfecto | 65.4 % (64.3–66.5) | 41.6 % (41.0–42.3) |
| B) Todo del color del territorio | 8.2 % (7.6–8.8) | 18.0 % (17.5–18.5) |
| C) Monocolor no local | 2.3 % (2.0–2.7) | 10.6 % (10.2–11.0) |
| D) Mayoría local | 18.5 % (17.6–19.4) | 20.6 % (20.0–21.1) |
| Sin bono | 5.6 % (5.1–6.2) | 9.2 % (8.8–9.6) |

### Habilidades
| Habilidad | Usos con efecto / partida | Sin efecto | Sobre rival | Sobre carta propia | Sobre sí mismo | En territorio en desafío |
| --- | --- | --- | --- | --- | --- | --- |
| Ojeador | 6.08 | 0.0 % (0.0–0.0) | — | — | — | — |
| Mensajero | 6.06 | 8.4 % (7.9–9.0) | 69.8 % (68.9–70.8) | 30.2 % (29.2–31.1) | — | 24.5 % (23.6–25.4) |
| Candado | 2.69 | 46.8 % (45.6–47.9) | — | — | — | 17.6 % (16.5–18.8) |
| Ladrón | 5.88 | 0.0 % (0.0–0.0) | 97.8 % (97.5–98.1) | 0.9 % (0.7–1.2) | 1.3 % (1.0–1.5) | 28.4 % (27.4–29.3) |

### Cartas
Ventaja del ganador: jugadas de esa carta por quien gana frente a la media (1,00 = neutro). En pila ganadora: de las copias presentes al resolverse un desafío, cuántas estaban en la pila que ganó.
| Carta | Jugadas / partida | Ventaja del ganador | En pila ganadora |
| --- | --- | --- | --- |
| Road Alliance | 4.61 | 1.18 | 56.7 % (55.3–58.1) |
| Capitulations | 2.96 | 1.17 | 54.5 % (52.7–56.1) |
| Toledo Steelmaster | 1.96 | 1.17 | 55.5 % (53.3–57.7) |
| Courts of the Tagus | 3.05 | 1.17 | 54.1 % (52.4–55.7) |
| Cartographer | 3.82 | 1.05 | 44.0 % (42.5–45.4) |
| Toledo Cutpurse | 2.94 | 1.03 | 31.6 % (30.0–33.2) |
| Albaicín Silk Guild | 3.14 | 0.99 | 46.0 % (44.3–47.6) |
| Warden of the Alhambra | 1.95 | 0.99 | 52.3 % (50.1–54.5) |
| Damascene Forge | 3.12 | 0.99 | 47.3 % (45.7–49.0) |
| Royal Interpreter | 3.18 | 0.96 | 39.9 % (38.3–41.5) |
| Albayzín Shadow | 2.94 | 0.95 | 31.6 % (30.0–33.2) |
| Tagus Lookout | 3.04 | 0.94 | 34.9 % (33.3–36.5) |
| Mirador Lookout | 3.04 | 0.94 | 35.5 % (33.9–37.1) |
| Toledo Emissary | 3.31 | 0.93 | 33.1 % (31.7–34.6) |
| Sacromonte Guide | 3.31 | 0.90 | 33.5 % (32.0–35.0) |
| Alcázar Sentinel | 2.54 | 0.90 | 33.5 % (31.8–35.3) |
| Alhambra Gatekeeper | 2.52 | 0.86 | 33.7 % (32.0–35.4) |
