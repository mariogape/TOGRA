# Imprenta de TOGRA

Todo lo necesario para imprimir y cortar la baraja física de la versión de producción, en A4 o en A3, y
su reglamento.

## El reglamento: `reglamento/`

Un cuadernillo A6 (105 × 148 mm) de 32 páginas, grapado, con la misma línea gráfica que las cartas. Hay dos
ediciones, en español y en inglés, con el mismo contenido página a página. Los PDF están en
`reglamento/pdf/`; los de la edición en inglés se llaman `TOGRA-rulebook-screen.pdf`,
`TOGRA-rulebook-booklet-A4.pdf` y `TOGRA-rulebook-print.pdf`, en el mismo orden que esta tabla:

| Archivo | Para qué |
|---|---|
| `TOGRA-reglamento-pantalla.pdf` | Leerlo en pantalla: páginas al tamaño de corte |
| `TOGRA-reglamento-cuadernillo-A4.pdf` | Imprimirlo en casa: 4 hojas A4 a doble cara y una última hoja con las instrucciones de montaje |
| `TOGRA-reglamento-imprenta.pdf` | Una imprenta: 32 páginas sueltas de 111 × 154 mm, con 3 mm de sangrado por lado y la caja de corte marcada |

Para montar el cuadernillo en casa: imprime a doble cara, a tamaño real (100 %) y volteando por el borde
largo; corta cada hoja por la mitad; apila las medias hojas en orden; dobla y grapa en el lomo. Una
impresora doméstica deja unos milímetros en blanco en los bordes de la hoja: el texto queda dentro.

El texto está en `reglamento/contenido.py` (español, el de referencia) y `reglamento/contenido_en.py`
(inglés); las figuras y las tablas que comparten, en `reglamento/figuras.py`; las piezas de maqueta, en
`reglamento/maqueta.py`. `reglamento/reglamento.py` comprueba que ninguna página desborda ni usa letra de menos
de 8 puntos, y genera los PDF y las páginas que enseña la aplicación (`public/reglas/` y `src/ui/rulebook.json`,
con el índice y los enlaces):

```
python imprenta/plantillas/render.py --en           # una vez, antes de la edición en inglés: sus cartas
python imprenta/reglamento/reglamento.py            # comprueba y rehace las dos ediciones (o pasa es o en)
python imprenta/reglamento/reglamento.py medir      # solo comprueba la maqueta
python imprenta/reglamento/reglamento.py revisar    # además, una imagen por página en reglamento/_revision/
```

Las reglas que cuenta son las de la versión de producción (`PRODUCTION` en `src/rules/config.ts`). Si
cambian, hay que cambiar los dos textos a mano.

## Para imprimir: `para-imprimir-A4/` y `para-imprimir-A3/`

Los PDF de impresión no están en el repositorio: son ocho archivos que suman unos 270 MB. Se generan con
`python imprenta/plantillas/tirada.py` a partir de `cartas/` (ver «Material de trabajo») y se publicarán
también como descarga aparte.

Cada carpeta solo tiene lo que se imprime, con los mismos nombres:

| Archivo | A4 | A3 |
|---|---|---|
| `1-cartas-de-mano.pdf` | 108 cartas: 12 hojas a doble cara (24 páginas, 9 por hoja, 3 × 3) | 108 cartas: 9 hojas a doble cara (18 páginas, 12 por hoja, 3 × 4) |
| `2-territorios.pdf` | 20 territorios: 5 hojas (10 páginas, 4 por hoja, 2 × 2) | 20 territorios: 2 hojas (4 páginas, 10 por hoja, girados) |
| `para-plotter/` | Lo mismo con la línea de corte encima de cada anverso. **Solo** si la imprenta corta con plóter | Ídem |

### Cómo imprimir

- **Doble cara, volteo por el borde largo.** Los reversos ya van en espejo para casar con su anverso.
- **Tamaño real (100 %)**, sin «ajustar a la página».
- Cartulina de **300–350 g/m²**, mejor mate.
- Antes de imprimirlo todo, imprime solo las páginas 1 y 2 de `1-cartas-de-mano.pdf` y mira al trasluz que el reverso casa con el anverso (las impresoras suelen descuadrar 0,5–1 mm entre caras; el sangrado lo absorbe).
- Los PDF de `para-plotter/` no se imprimen en una impresora normal: la línea de corte saldría como un trazo magenta.

### Cómo cortar

- **Con guillotina o cizalla**: las marcas de corte están en los márgenes de cada hoja. Cada carta se corta por sus dos líneas (doble corte) y la tira de en medio se tira: en A4 las cartas van juntas, con 4 mm de sangrado entre una y otra; en A3 hay 10 mm entre líneas de corte (3 mm de sangrado por carta y 4 mm de calle). Después, esquinas redondeadas de 3 mm con una redondeadora.
- **Con plóter**: los PDF de `para-plotter/` llevan la línea de corte, con las esquinas ya redondeadas, en tinta plana **CutContour** (magenta 100 %) sobreimpresa, solo en los anversos. La imprenta añade las marcas de registro de su máquina.
- En las cartas de mano en A4 el margen lateral es de 4,5 mm, así que las marcas laterales entran un poco en el sangrado exterior (que se tira) para que se vean aunque la impresora no imprima hasta el borde.

## Medidas y cantidades

| | Corte | Con sangrado en A4 | Con sangrado en A3 | Cantidad |
|---|---|---|---|---|
| Cartas de mano | 63 × 88 mm (póker) | 67 × 92 mm | 69 × 94 mm | 68 + 40 de repuesto = **108** |
| Territorios | 70 × 120 mm (tarot) | 74 × 124 mm | 76 × 126 mm | 10 lugares × 2 = **20** |

- **Baraja**: 68 cartas de mano de 20 tipos. El Trujamán del Rey se ha retirado, también de la aplicación: tiene 0 copias en `plantillas/copias.json` y no se maqueta ni se imprime (su texto e ilustración siguen en el repo).
- **Territorios**: el juego usa los 20, dos cartas de cada uno de los 10 lugares (decisión del autor, 17-12-2026). No llevan repuesto.
- **Repuesto**: dos copias más de cada tipo de carta de mano. Así las hojas salen llenas, sin huecos, tanto en A4 como en A3.
- **Sangrado**: 3 mm por lado en A3; en A4 se recorta a 2 mm para que quepan 3 × 3 cartas (los PNG de `cartas/` llevan 3 mm). El texto y los puntos quedan a más de 4 mm del corte.
- **Esquinas** redondeadas de 3 mm.
- **Color**: las ilustraciones están en RGB (sRGB). Al pasar a CMYK, los naranjas y azules saturados pueden apagarse un poco.

## Material de trabajo

No se imprime. Es lo que hace falta para rehacer las cartas o los PDF.

| Carpeta / archivo | Contenido |
|---|---|
| `muestrario.jpg` | Todas las cartas de un vistazo, para revisarlas |
| `diseno.json` | Nombres y textos de cada carta, en español y en inglés (campo `en`), y encargos de ilustración |
| `ilustraciones/` | Ilustraciones sin texto (Nano Banana 3 desde Gemini), una por tipo de carta |
| `cartas/` | Cartas maquetadas a 300 ppp con 3 mm de sangrado: anversos, `reverso.png` y `reverso-territorio.png` |
| `cartas-en/` | Los anversos en inglés, para la aplicación y el reglamento inglés. No está en el repositorio: lo genera `render.py --en` |
| `plantillas/` | Scripts: `render.py` (maqueta), `lacre.py` (plantilla), `reversos.py` (prolonga la celosía de los reversos), `tirada.py` (PDF de impresión), `app.py` (lleva las cartas a la aplicación), `copias.json`, `puntos.json`, `traer.py` y `portapapeles.ps1` (traer ilustraciones) |
| `fuentes/` | IM Fell English SC, EB Garamond y Cinzel, con licencia SIL Open Font License 1.1 (`fuentes/OFL.txt`) |
| `reglamento/` | El reglamento: texto (`contenido.py` y `contenido_en.py`), figuras (`figuras.py`), maqueta (`maqueta.py`), generador (`reglamento.py`) y los PDF (`pdf/`) |
| `requirements.txt` | Dependencias de Python de los scripts |

Las pruebas de maqueta, de estilo y de color que se descartaron, y los scripts y fuentes que solo servían
para ellas, no se publican en el repositorio.

Para rehacerlo todo hacen falta Python 3 con las dependencias de `requirements.txt` y, para maquetar,
Google Chrome o Chromium. `render.py` busca Chrome en su ruta habitual de Windows; en otro equipo, indica
la ruta del ejecutable en la variable de entorno `TOGRA_CHROME`.

```
pip install -r imprenta/requirements.txt
python imprenta/plantillas/render.py      # maqueta todas las cartas y el muestrario (o pasa claves concretas)
python imprenta/plantillas/render.py --en # lo mismo en inglés, en cartas-en/
python imprenta/plantillas/tirada.py      # rehace para-imprimir-A4/ y para-imprimir-A3/ (o pasa A4, A3, SRA3)
python imprenta/plantillas/app.py         # copia las cartas, sin sangrado, a public/cards/ para la aplicación (las inglesas, a public/cards/en/)
```

La edición en inglés no tiene PDF de impresión: `tirada.py` monta los pliegos con `cartas/`.

`tirada.py SRA3` genera también `para-imprimir-SRA3/` (320 × 450 mm, 16 cartas por pliego), por si algún día se imprime en una imprenta de pliego grande.

## Diseño

- Época: hacia **1365**, con Pedro I en Castilla y Muhammad V en Granada (aliados). Toledo ya es cristiana; Granada sigue siendo nazarí.
- Estilo: cartel serigrafiado retro con sombreado cel, sin contornos negros, de colores planos y grano punteado. Toledo en ocres y terracotas; Granada en añiles, rosas y violetas.
- Maqueta «Lacre»: la ilustración a sangre; los puntos son sellos de lacre con el emblema en relieve (castillo, granada, estrella); el nombre va en una etiqueta de papel y el texto en un pie de papel rasgado. El papel y el lacre llevan el mismo grano de serigrafía que las ilustraciones.
- El papel del pie y de la etiqueta va teñido del color de la carta: naranja (Toledo), azul (Granada) o gris (flexible). Las cartas con puntos de los dos colores llevan un degradado directo del naranja al azul, cuyo punto medio cae según la proporción de puntos de cada color. Los territorios van del color de su ciudad. El texto tiene un contraste de más de 9:1 con el papel y los rótulos de más de 6,5:1. Los tintes están en `TINTES` de `lacre.py` (en producción, «medio»).
- Maquetación fija en todas las cartas: los puntos arriba a la izquierda, siempre en las mismas tres casillas (naranja → azul → gris); la habilidad en el sello oscuro de arriba a la derecha; la etiqueta del nombre debajo; el texto en el pie. Las cartas sin habilidad solo dicen «Sin habilidad».
- Reversos: el medallón a sangre y centrado, sin texto. El de las cartas de mano lleva el sello gris en la primera casilla, en la misma posición que los puntos del anverso. Las ilustraciones originales no tenían la proporción de la carta; `reversos.py` prolonga su celosía (que es periódica) y genera `ilustraciones/*-full.jpg`. Solo hay que volver a ejecutarlo si cambian las ilustraciones de reverso.
- Territorios: las cuatro esquinas llevan una escuadra con la silueta de una carta, que marca dónde pone sus cartas cada jugador; el nombre va en una etiqueta bajo las escuadras de arriba.
- La maqueta anterior (bandas oscuras con marco dorado) se puede rehacer con `render.py --clasico`.
