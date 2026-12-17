# TOGRA · informe de simulación

Semilla 2026 · bots: ismcts:400

## Ficha · 2 jugadores · 2000 partidas por configuración
| Configuración | Turnos | Min | 1.º −últ. (pp) | Asientos (pp) | 1.er conq. gana | Jug./terr. | Disput. | Reñidos | Paseos | Cambios líder | 1.º coloca gana | Inic. gana | Vuelcos | Cartas perdidas | Bono A | Opciones | Empates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| oficial | 19.6 | 10 | 10.1 | 10.1 | 71 | 1.75 | 75 | 38 | 37 | 2.14 | 57 | 57 | 41 | 38 | 58 | 12.2 | 0 |

## oficial · 2 jugadores · 2000 partidas
Bots: ismcts:400

### Victorias por orden de turno
| Posición | Victorias (IC 95 %) | Frente a lo esperado |
| --- | --- | --- |
| 1.º | 55.0 % (52.9–57.2) | +5.0 pp **significativo** |
| 2.º | 45.0 % (42.8–47.1) | -5.0 pp **significativo** |

### Partida
- Final: conquista 100.0 %
- Empates: 0.0 % (0.0–0.2)
- Turnos: media 19.6 · mediana 19 · p10 15 · p90 25 · mín 9 · máx 33 (unos 10 minutos a medio minuto por turno)
- Rondas: media 9.8 · mediana 10 · p10 8 · p90 13 · mín 5 · máx 17
- Opciones al empezar el turno (carta y territorio): 12.2
- Quien conquista el primer territorio acaba ganando: 71.4 % (69.3–73.3)
- Mano máxima alcanzada: media 5.7 · máx 10
- Partidas que rebarajan los descartes: 0.0 % (0.0–0.2)
- Turnos pasados sin poder jugar: 0.00 por partida
- Cartas que quedan en mesa al terminar: 2.4
- Puntos al terminar: ganador 26.7 · media 22.0

### Lucha por los territorios
- Desafíos resueltos por partida: 2.62 (sin ganador: 0.00)
- Jugadores con cartas en el territorio al resolverse: 1.75
- Disputados (2 o más jugadores con cartas): 75.2 % (74.0–76.3)
- Reñidos (disputados y decididos por 2 puntos o menos): 38.3 % (37.0–39.7)
- Paseos (sin rival o por 6 puntos o más): 37.5 % (36.2–38.8)
- Cambios de líder por territorio: 2.14
- Gana quien puso la primera carta en el territorio: 56.7 % (55.4–58.1)
- Gana el iniciador del desafío: 57.4 % (56.1–58.7)
- Vuelcos (gana otro distinto del que iba ganando al proclamarse): 40.7 % (39.4–42.0)
- Forzados por un Mensajero rival: 1.7 % (1.4–2.1)
- Ganados con menos cartas que el tope: 33.9 % (32.6–35.2)
- Cartas perdidas (en pilas que no ganaron su territorio): 37.6 % (37.1–38.2)
- Vida de un territorio, de su primera carta a su resolución: 11.3 turnos
- Cartas en la pila ganadora: 1 cartas 3.7 % · 2 cartas 14.3 % · 3 cartas 15.9 % · 4 cartas 66.1 %
- Fuerza total del ganador: media 9.1 · mediana 9 · p10 7 · p90 11 · mín 3 · máx 15
- Margen sobre el segundo: media 4.5 · mediana 4 · p10 1 · p90 9 · mín 0 · máx 15
- Desempates: peso del color local 3.8 % · fuerza base 3.1 % · iniciador 0.2 %
- Territorios conquistados: Toledo 50.2 % · Granada 49.8 %

### Bonos
| Bono | En la pila ganadora | En todas las pilas |
| --- | --- | --- |
| A) Equilibrio perfecto | 57.6 % (56.2–58.9) | 42.0 % (41.0–43.0) |
| B) Todo del color del territorio | 9.3 % (8.6–10.2) | 12.7 % (12.1–13.4) |
| C) Monocolor no local | 3.7 % (3.3–4.3) | 8.6 % (8.0–9.2) |
| D) Mayoría local | 21.1 % (20.0–22.3) | 24.2 % (23.3–25.1) |
| Sin bono | 8.2 % (7.5–9.0) | 12.4 % (11.8–13.1) |

### Habilidades
| Habilidad | Usos con efecto / partida | Sin efecto | Sobre rival | Sobre carta propia | Sobre sí mismo | En territorio en desafío |
| --- | --- | --- | --- | --- | --- | --- |
| Ojeador | 2.41 | 0.0 % (0.0–0.1) | — | — | — | — |
| Mensajero | 2.55 | 14.1 % (13.3–15.0) | 59.7 % (58.4–61.1) | 40.3 % (38.9–41.6) | — | 11.1 % (10.3–12.0) |
| Candado | 0.58 | 68.7 % (67.2–70.2) | — | — | — | 17.4 % (15.3–19.6) |
| Ladrón | 2.73 | 0.0 % (0.0–0.1) | 99.2 % (99.0–99.4) | 0.3 % (0.2–0.5) | 0.4 % (0.3–0.7) | 12.4 % (11.6–13.3) |

### Cartas
Ventaja del ganador: jugadas de esa carta por quien gana frente a la media (1,00 = neutro). En pila ganadora: de las copias presentes al resolverse un desafío, cuántas estaban en la pila que ganó.
| Carta | Jugadas / partida | Ventaja del ganador | En pila ganadora |
| --- | --- | --- | --- |
| Capitulations | 1.14 | 1.13 | 73.4 % (71.2–75.5) |
| Road Alliance | 1.53 | 1.13 | 74.7 % (72.8–76.6) |
| Courts of the Tagus | 1.05 | 1.10 | 73.6 % (71.2–75.8) |
| Toledo Cutpurse | 1.39 | 1.09 | 58.2 % (56.1–60.2) |
| Albayzín Shadow | 1.35 | 1.08 | 59.3 % (57.2–61.4) |
| Warden of the Alhambra | 0.67 | 1.06 | 70.5 % (67.5–73.4) |
| Toledo Steelmaster | 0.68 | 1.04 | 71.5 % (68.5–74.4) |
| Cartographer | 1.14 | 1.01 | 66.4 % (64.2–68.7) |
| Damascene Forge | 1.12 | 0.97 | 66.6 % (64.2–68.8) |
| Royal Interpreter | 1.21 | 0.96 | 61.4 % (59.0–63.7) |
| Sacromonte Guide | 1.48 | 0.96 | 57.4 % (55.4–59.3) |
| Albaicín Silk Guild | 1.11 | 0.95 | 65.0 % (62.6–67.3) |
| Tagus Lookout | 1.21 | 0.94 | 55.8 % (53.5–58.0) |
| Toledo Emissary | 1.49 | 0.94 | 56.6 % (54.6–58.5) |
| Mirador Lookout | 1.20 | 0.92 | 55.2 % (52.9–57.5) |
| Alcázar Sentinel | 0.93 | 0.85 | 53.9 % (51.3–56.6) |
| Alhambra Gatekeeper | 0.94 | 0.85 | 53.0 % (50.4–55.6) |

## Ficha · 3 jugadores · 2000 partidas por configuración
| Configuración | Turnos | Min | 1.º −últ. (pp) | Asientos (pp) | 1.er conq. gana | Jug./terr. | Disput. | Reñidos | Paseos | Cambios líder | 1.º coloca gana | Inic. gana | Vuelcos | Cartas perdidas | Bono A | Opciones | Empates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| oficial | 27.9 | 14 | 2.2 | 2.2 | 48 | 2.06 | 74 | 46 | 34 | 2.26 | 54 | 55 | 44 | 43 | 56 | 16.2 | 0 |

## oficial · 3 jugadores · 2000 partidas
Bots: ismcts:400

### Victorias por orden de turno
| Posición | Victorias (IC 95 %) | Frente a lo esperado |
| --- | --- | --- |
| 1.º | 34.7 % (32.6–36.8) | +1.4 pp |
| 2.º | 32.8 % (30.8–34.9) | -0.5 pp |
| 3.º | 32.5 % (30.5–34.6) | -0.8 pp |

### Partida
- Final: conquista 100.0 %
- Empates: 0.0 % (0.0–0.2)
- Turnos: media 27.9 · mediana 28 · p10 20 · p90 36 · mín 13 · máx 49 (unos 14 minutos a medio minuto por turno)
- Rondas: media 9.3 · mediana 9 · p10 7 · p90 12 · mín 4 · máx 16
- Opciones al empezar el turno (carta y territorio): 16.2
- Quien conquista el primer territorio acaba ganando: 48.2 % (46.0–50.4)
- Mano máxima alcanzada: media 5.9 · máx 9
- Partidas que rebarajan los descartes: 1.9 % (1.4–2.6)
- Turnos pasados sin poder jugar: 0.00 por partida
- Cartas que quedan en mesa al terminar: 4.4
- Puntos al terminar: ganador 27.0 · media 21.0

### Lucha por los territorios
- Desafíos resueltos por partida: 3.45 (sin ganador: 0.00)
- Jugadores con cartas en el territorio al resolverse: 2.06
- Disputados (2 o más jugadores con cartas): 74.0 % (73.0–75.0)
- Reñidos (disputados y decididos por 2 puntos o menos): 46.4 % (45.2–47.5)
- Paseos (sin rival o por 6 puntos o más): 34.0 % (32.9–35.1)
- Cambios de líder por territorio: 2.26
- Gana quien puso la primera carta en el territorio: 54.0 % (52.8–55.1)
- Gana el iniciador del desafío: 55.1 % (54.0–56.3)
- Vuelcos (gana otro distinto del que iba ganando al proclamarse): 43.6 % (42.5–44.8)
- Forzados por un Mensajero rival: 1.4 % (1.1–1.7)
- Ganados con menos cartas que el tope: 40.4 % (39.2–41.5)
- Cartas perdidas (en pilas que no ganaron su territorio): 43.5 % (43.0–44.0)
- Vida de un territorio, de su primera carta a su resolución: 15.7 turnos
- Cartas en la pila ganadora: 1 cartas 7.0 % · 2 cartas 17.0 % · 3 cartas 16.4 % · 4 cartas 59.6 %
- Fuerza total del ganador: media 9.0 · mediana 9 · p10 7 · p90 11 · mín 3 · máx 17
- Margen sobre el segundo: media 4.2 · mediana 3 · p10 0 · p90 9 · mín 0 · máx 17
- Desempates: fuerza base 5.0 % · peso del color local 4.6 % · iniciador 0.4 % · orden de turno 0.2 %
- Territorios conquistados: Toledo 50.0 % · Granada 50.0 %

### Bonos
| Bono | En la pila ganadora | En todas las pilas |
| --- | --- | --- |
| A) Equilibrio perfecto | 55.6 % (54.4–56.8) | 39.7 % (38.9–40.5) |
| B) Todo del color del territorio | 9.6 % (9.0–10.3) | 15.7 % (15.1–16.3) |
| C) Monocolor no local | 3.4 % (3.0–3.8) | 9.4 % (9.0–9.9) |
| D) Mayoría local | 23.2 % (22.2–24.2) | 23.4 % (22.8–24.2) |
| Sin bono | 8.2 % (7.6–8.9) | 11.7 % (11.2–12.3) |

### Habilidades
| Habilidad | Usos con efecto / partida | Sin efecto | Sobre rival | Sobre carta propia | Sobre sí mismo | En territorio en desafío |
| --- | --- | --- | --- | --- | --- | --- |
| Ojeador | 3.38 | 0.0 % (0.0–0.1) | — | — | — | — |
| Mensajero | 3.71 | 8.0 % (7.4–8.6) | 60.7 % (59.6–61.8) | 39.3 % (38.2–40.4) | — | 12.6 % (11.8–13.3) |
| Candado | 0.70 | 74.0 % (72.8–75.2) | — | — | — | 24.2 % (22.0–26.5) |
| Ladrón | 3.39 | 0.0 % (0.0–0.1) | 98.0 % (97.6–98.3) | 0.8 % (0.6–1.0) | 1.3 % (1.0–1.5) | 23.0 % (22.0–24.0) |

### Cartas
Ventaja del ganador: jugadas de esa carta por quien gana frente a la media (1,00 = neutro). En pila ganadora: de las copias presentes al resolverse un desafío, cuántas estaban en la pila que ganó.
| Carta | Jugadas / partida | Ventaja del ganador | En pila ganadora |
| --- | --- | --- | --- |
| Road Alliance | 2.30 | 1.17 | 69.5 % (67.8–71.1) |
| Capitulations | 1.55 | 1.12 | 69.7 % (67.7–71.6) |
| Warden of the Alhambra | 0.98 | 1.11 | 68.2 % (65.6–70.6) |
| Courts of the Tagus | 1.51 | 1.10 | 69.8 % (67.8–71.7) |
| Toledo Steelmaster | 1.02 | 1.04 | 66.0 % (63.4–68.5) |
| Cartographer | 1.90 | 1.03 | 54.5 % (52.6–56.4) |
| Toledo Cutpurse | 1.72 | 1.02 | 47.6 % (45.6–49.6) |
| Damascene Forge | 1.73 | 1.01 | 63.3 % (61.4–65.2) |
| Mirador Lookout | 1.69 | 1.00 | 52.2 % (50.2–54.1) |
| Albayzín Shadow | 1.67 | 1.00 | 46.9 % (44.9–48.9) |
| Royal Interpreter | 1.72 | 0.97 | 57.5 % (55.5–59.4) |
| Tagus Lookout | 1.69 | 0.96 | 50.9 % (48.9–52.8) |
| Albaicín Silk Guild | 1.66 | 0.94 | 62.4 % (60.4–64.3) |
| Sacromonte Guide | 2.02 | 0.93 | 47.8 % (46.1–49.5) |
| Toledo Emissary | 2.02 | 0.92 | 48.4 % (46.6–50.1) |
| Alhambra Gatekeeper | 1.34 | 0.86 | 50.2 % (48.0–52.5) |
| Alcázar Sentinel | 1.33 | 0.84 | 48.0 % (45.8–50.3) |

## Ficha · 4 jugadores · 2000 partidas por configuración
| Configuración | Turnos | Min | 1.º −últ. (pp) | Asientos (pp) | 1.er conq. gana | Jug./terr. | Disput. | Reñidos | Paseos | Cambios líder | 1.º coloca gana | Inic. gana | Vuelcos | Cartas perdidas | Bono A | Opciones | Empates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| oficial | 36.4 | 18 | 0.9 | 2.5 | 37 | 2.17 | 72 | 47 | 35 | 2.19 | 58 | 61 | 38 | 43 | 52 | 19.9 | 0 |

## oficial · 4 jugadores · 2000 partidas
Bots: ismcts:400

### Victorias por orden de turno
| Posición | Victorias (IC 95 %) | Frente a lo esperado |
| --- | --- | --- |
| 1.º | 24.7 % (22.9–26.6) | -0.3 pp |
| 2.º | 26.3 % (24.4–28.3) | +1.3 pp |
| 3.º | 25.1 % (23.3–27.1) | +0.2 pp |
| 4.º | 23.8 % (22.0–25.8) | -1.2 pp |

### Partida
- Final: conquista 100.0 %
- Empates: 0.0 % (0.0–0.2)
- Turnos: media 36.4 · mediana 37 · p10 26 · p90 45 · mín 17 · máx 59 (unos 18 minutos a medio minuto por turno)
- Rondas: media 9.1 · mediana 9 · p10 7 · p90 11 · mín 4 · máx 15
- Opciones al empezar el turno (carta y territorio): 19.9
- Quien conquista el primer territorio acaba ganando: 36.6 % (34.5–38.7)
- Mano máxima alcanzada: media 6.1 · máx 9
- Partidas que rebarajan los descartes: 45.6 % (43.5–47.8)
- Turnos pasados sin poder jugar: 0.00 por partida
- Cartas que quedan en mesa al terminar: 7.6
- Puntos al terminar: ganador 27.1 · media 20.0

### Lucha por los territorios
- Desafíos resueltos por partida: 4.26 (sin ganador: 0.00)
- Jugadores con cartas en el territorio al resolverse: 2.17
- Disputados (2 o más jugadores con cartas): 71.9 % (70.9–72.8)
- Reñidos (disputados y decididos por 2 puntos o menos): 46.6 % (45.5–47.6)
- Paseos (sin rival o por 6 puntos o más): 34.9 % (33.8–35.9)
- Cambios de líder por territorio: 2.19
- Gana quien puso la primera carta en el territorio: 57.9 % (56.8–58.9)
- Gana el iniciador del desafío: 60.8 % (59.8–61.8)
- Vuelcos (gana otro distinto del que iba ganando al proclamarse): 37.6 % (36.6–38.6)
- Forzados por un Mensajero rival: 1.2 % (1.0–1.5)
- Ganados con menos cartas que el tope: 39.4 % (38.4–40.4)
- Cartas perdidas (en pilas que no ganaron su territorio): 43.0 % (42.6–43.5)
- Vida de un territorio, de su primera carta a su resolución: 20.9 turnos
- Cartas en la pila ganadora: 1 cartas 6.4 % · 2 cartas 16.9 % · 3 cartas 16.1 % · 4 cartas 60.6 %
- Fuerza total del ganador: media 9.0 · mediana 9 · p10 7 · p90 11 · mín 3 · máx 17
- Margen sobre el segundo: media 4.3 · mediana 3 · p10 0 · p90 10 · mín 0 · máx 17
- Desempates: fuerza base 5.5 % · peso del color local 4.9 % · orden de turno 0.4 % · iniciador 0.7 %
- Territorios conquistados: Toledo 49.3 % · Granada 50.7 %

### Bonos
| Bono | En la pila ganadora | En todas las pilas |
| --- | --- | --- |
| A) Equilibrio perfecto | 52.3 % (51.3–53.4) | 39.4 % (38.7–40.1) |
| B) Todo del color del territorio | 8.9 % (8.3–9.6) | 16.4 % (15.9–17.0) |
| C) Monocolor no local | 2.9 % (2.6–3.3) | 10.0 % (9.5–10.4) |
| D) Mayoría local | 26.3 % (25.4–27.3) | 23.2 % (22.6–23.8) |
| Sin bono | 9.5 % (8.9–10.1) | 11.0 % (10.6–11.5) |

### Habilidades
| Habilidad | Usos con efecto / partida | Sin efecto | Sobre rival | Sobre carta propia | Sobre sí mismo | En territorio en desafío |
| --- | --- | --- | --- | --- | --- | --- |
| Ojeador | 4.33 | 0.0 % (0.0–0.0) | — | — | — | — |
| Mensajero | 4.90 | 4.9 % (4.5–5.4) | 63.5 % (62.5–64.4) | 36.5 % (35.6–37.5) | — | 15.1 % (14.4–15.8) |
| Candado | 0.89 | 74.4 % (73.4–75.4) | — | — | — | 26.3 % (24.3–28.4) |
| Ladrón | 4.06 | 0.0 % (0.0–0.0) | 97.2 % (96.8–97.5) | 0.8 % (0.6–1.0) | 2.1 % (1.8–2.4) | 25.9 % (25.0–26.9) |

### Cartas
Ventaja del ganador: jugadas de esa carta por quien gana frente a la media (1,00 = neutro). En pila ganadora: de las copias presentes al resolverse un desafío, cuántas estaban en la pila que ganó.
| Carta | Jugadas / partida | Ventaja del ganador | En pila ganadora |
| --- | --- | --- | --- |
| Road Alliance | 3.10 | 1.18 | 67.9 % (66.4–69.4) |
| Courts of the Tagus | 1.93 | 1.14 | 70.2 % (68.5–71.9) |
| Capitulations | 1.96 | 1.11 | 69.7 % (67.9–71.4) |
| Warden of the Alhambra | 1.32 | 1.10 | 71.3 % (69.1–73.4) |
| Toledo Steelmaster | 1.36 | 1.05 | 69.9 % (67.7–72.1) |
| Toledo Cutpurse | 2.01 | 1.03 | 45.3 % (43.4–47.3) |
| Cartographer | 2.78 | 1.02 | 51.7 % (50.1–53.4) |
| Albaicín Silk Guild | 2.31 | 1.00 | 66.5 % (64.8–68.1) |
| Damascene Forge | 2.32 | 0.98 | 65.0 % (63.3–66.6) |
| Albayzín Shadow | 2.05 | 0.98 | 43.7 % (41.9–45.6) |
| Toledo Emissary | 2.58 | 0.97 | 48.2 % (46.6–49.7) |
| Mirador Lookout | 2.18 | 0.96 | 52.8 % (51.0–54.6) |
| Royal Interpreter | 2.26 | 0.96 | 57.5 % (55.8–59.3) |
| Sacromonte Guide | 2.58 | 0.93 | 49.3 % (47.7–50.9) |
| Tagus Lookout | 2.15 | 0.92 | 49.3 % (47.5–51.1) |
| Alhambra Gatekeeper | 1.73 | 0.84 | 49.7 % (47.6–51.7) |
| Alcázar Sentinel | 1.73 | 0.83 | 50.3 % (48.2–52.3) |

## Ficha · 5 jugadores · 2000 partidas por configuración
| Configuración | Turnos | Min | 1.º −últ. (pp) | Asientos (pp) | 1.er conq. gana | Jug./terr. | Disput. | Reñidos | Paseos | Cambios líder | 1.º coloca gana | Inic. gana | Vuelcos | Cartas perdidas | Bono A | Opciones | Empates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| oficial | 44.4 | 22 | 2.6 | 3.0 | 31 | 2.24 | 73 | 48 | 34 | 2.21 | 59 | 64 | 35 | 43 | 52 | 23.5 | 0 |

## oficial · 5 jugadores · 2000 partidas
Bots: ismcts:400

### Victorias por orden de turno
| Posición | Victorias (IC 95 %) | Frente a lo esperado |
| --- | --- | --- |
| 1.º | 20.8 % (19.1–22.6) | +0.8 pp |
| 2.º | 21.1 % (19.4–23.0) | +1.1 pp |
| 3.º | 20.8 % (19.1–22.7) | +0.8 pp |
| 4.º | 19.1 % (17.4–20.8) | -1.0 pp |
| 5.º | 18.1 % (16.5–19.9) | -1.9 pp **significativo** |

### Partida
- Final: conquista 100.0 %
- Empates: 0.0 % (0.0–0.2)
- Turnos: media 44.4 · mediana 45 · p10 32 · p90 54 · mín 21 · máx 69 (unos 22 minutos a medio minuto por turno)
- Rondas: media 8.9 · mediana 9 · p10 6 · p90 11 · mín 4 · máx 14
- Opciones al empezar el turno (carta y territorio): 23.5
- Quien conquista el primer territorio acaba ganando: 30.8 % (28.8–32.9)
- Mano máxima alcanzada: media 6.2 · máx 9
- Partidas que rebarajan los descartes: 87.4 % (85.8–88.7)
- Turnos pasados sin poder jugar: 0.00 por partida
- Cartas que quedan en mesa al terminar: 10.5
- Puntos al terminar: ganador 27.1 · media 19.3

### Lucha por los territorios
- Desafíos resueltos por partida: 5.02 (sin ganador: 0.00)
- Jugadores con cartas en el territorio al resolverse: 2.24
- Disputados (2 o más jugadores con cartas): 73.0 % (72.2–73.9)
- Reñidos (disputados y decididos por 2 puntos o menos): 47.6 % (46.6–48.5)
- Paseos (sin rival o por 6 puntos o más): 34.1 % (33.2–35.0)
- Cambios de líder por territorio: 2.21
- Gana quien puso la primera carta en el territorio: 58.9 % (58.0–59.9)
- Gana el iniciador del desafío: 63.6 % (62.6–64.5)
- Vuelcos (gana otro distinto del que iba ganando al proclamarse): 34.8 % (33.9–35.8)
- Forzados por un Mensajero rival: 1.0 % (0.9–1.3)
- Ganados con menos cartas que el tope: 39.5 % (38.5–40.4)
- Cartas perdidas (en pilas que no ganaron su territorio): 43.2 % (42.8–43.6)
- Vida de un territorio, de su primera carta a su resolución: 25.7 turnos
- Cartas en la pila ganadora: 1 cartas 7.5 % · 2 cartas 16.6 % · 3 cartas 15.4 % · 4 cartas 60.5 %
- Fuerza total del ganador: media 9.0 · mediana 9 · p10 7 · p90 11 · mín 4 · máx 17
- Margen sobre el segundo: media 4.3 · mediana 3 · p10 0 · p90 10 · mín 0 · máx 17
- Desempates: iniciador 0.9 % · fuerza base 6.4 % · orden de turno 0.8 % · peso del color local 5.2 %
- Territorios conquistados: Toledo 49.6 % · Granada 50.4 %

### Bonos
| Bono | En la pila ganadora | En todas las pilas |
| --- | --- | --- |
| A) Equilibrio perfecto | 51.9 % (50.9–52.9) | 40.3 % (39.6–40.9) |
| B) Todo del color del territorio | 9.6 % (9.0–10.2) | 17.7 % (17.2–18.2) |
| C) Monocolor no local | 2.8 % (2.5–3.2) | 10.0 % (9.6–10.4) |
| D) Mayoría local | 26.9 % (26.0–27.8) | 22.3 % (21.7–22.8) |
| Sin bono | 8.8 % (8.2–9.3) | 9.8 % (9.4–10.1) |

### Habilidades
| Habilidad | Usos con efecto / partida | Sin efecto | Sobre rival | Sobre carta propia | Sobre sí mismo | En territorio en desafío |
| --- | --- | --- | --- | --- | --- | --- |
| Ojeador | 5.38 | 0.0 % (0.0–0.0) | — | — | — | — |
| Mensajero | 5.74 | 4.0 % (3.7–4.4) | 65.2 % (64.3–66.1) | 34.8 % (33.9–35.7) | — | 17.6 % (16.9–18.3) |
| Candado | 1.18 | 72.5 % (71.5–73.4) | — | — | — | 23.4 % (21.8–25.2) |
| Ladrón | 4.78 | 0.0 % (0.0–0.0) | 96.8 % (96.5–97.2) | 1.1 % (1.0–1.4) | 2.0 % (1.8–2.3) | 25.5 % (24.6–26.4) |

### Cartas
Ventaja del ganador: jugadas de esa carta por quien gana frente a la media (1,00 = neutro). En pila ganadora: de las copias presentes al resolverse un desafío, cuántas estaban en la pila que ganó.
| Carta | Jugadas / partida | Ventaja del ganador | En pila ganadora |
| --- | --- | --- | --- |
| Road Alliance | 3.89 | 1.22 | 65.3 % (63.9–66.6) |
| Courts of the Tagus | 2.43 | 1.17 | 71.1 % (69.5–72.6) |
| Capitulations | 2.42 | 1.09 | 70.4 % (68.8–72.0) |
| Toledo Steelmaster | 1.68 | 1.07 | 68.4 % (66.3–70.3) |
| Warden of the Alhambra | 1.65 | 1.05 | 68.4 % (66.4–70.4) |
| Cartographer | 3.44 | 1.02 | 50.7 % (49.2–52.3) |
| Sacromonte Guide | 3.01 | 1.01 | 49.1 % (47.6–50.5) |
| Albaicín Silk Guild | 2.85 | 1.00 | 65.3 % (63.8–66.9) |
| Royal Interpreter | 2.72 | 0.99 | 56.3 % (54.7–57.9) |
| Damascene Forge | 2.90 | 0.97 | 65.9 % (64.4–67.4) |
| Mirador Lookout | 2.65 | 0.96 | 52.3 % (50.7–54.0) |
| Toledo Emissary | 2.97 | 0.95 | 46.1 % (44.6–47.6) |
| Toledo Cutpurse | 2.41 | 0.95 | 44.3 % (42.5–46.1) |
| Tagus Lookout | 2.73 | 0.90 | 51.9 % (50.3–53.6) |
| Albayzín Shadow | 2.37 | 0.88 | 42.5 % (40.7–44.4) |
| Alcázar Sentinel | 2.15 | 0.84 | 49.9 % (48.0–51.8) |
| Alhambra Gatekeeper | 2.13 | 0.82 | 50.6 % (48.7–52.5) |
