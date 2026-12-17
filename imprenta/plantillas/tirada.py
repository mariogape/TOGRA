"""
Prepara la tirada de imprenta de TOGRA: pliegos con las cartas (anverso y reverso para imprimir a doble
cara), marcas de corte y el trazado de troquel.

- A4: 9 cartas de mano por hoja (3 × 3) y 4 territorios (2 × 2). Para que
  quepan 3 × 3, el sangrado se recorta a 2 mm y las cartas van juntas: entre dos cartas quedan 4 mm de
  sangrado y se corta dos veces (doble corte), sin que se vea el blanco del papel.
- SRA3 y A3: 3 mm de sangrado y 4 mm de calle entre cartas (10 mm entre líneas de corte).
- Copias de repuesto: 2 más de cada tipo de carta de mano (así las hojas A4 quedan llenas). Las cartas
  con 0 copias en copias.json no se imprimen. De cada territorio van las 2 cartas que usa el juego.
- Reversos en espejo (volteo por el borde largo) para que coincidan con su anverso.
- Troquel: rectángulos de esquinas redondeadas (3 mm) en tinta plana «CutContour» sobreimpresa. Va en un
  PDF aparte (<nombre>-troquel.pdf) y también dentro del de impresión, encima de cada anverso
  (<nombre>-con-corte.pdf), según lo prefiera la imprenta.

Uso: python imprenta/plantillas/tirada.py [A4|A3|SRA3 ...]   (por defecto, A4 y A3)
Salida: imprenta/para-imprimir-<formato>/, con solo lo que se imprime (y la versión con línea de corte
para plóter en para-plotter/).
"""
import json
import sys
from pathlib import Path

from reportlab.lib.colors import CMYKColor, CMYKColorSep, white
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas

RAIZ = Path(__file__).resolve().parents[1]
CARTAS = RAIZ / 'cartas'

# margen: mínimo a los lados y arriba/abajo (mm), para la rejilla.
FORMATOS = {
    'A4': {'pliego': (210, 297), 'sangrado': 2.0, 'calle': 0.0, 'margen': (4.0, 10.0)},
    'SRA3': {'pliego': (320, 450), 'sangrado': 3.0, 'calle': 4.0, 'margen': (5.0, 10.0)},
    'A3': {'pliego': (297, 420), 'sangrado': 3.0, 'calle': 4.0, 'margen': (5.0, 10.0)},
}
POR_DEFECTO = ['A4', 'A3']
SANGRADO_PNG = 3.0  # el que traen los PNG de render.py
RADIO = 3.0
EXTRA = {'mano': 2}  # copias de repuesto de cada tipo de carta de mano
COPIAS_TERRITORIO = 2  # el juego usa dos cartas de cada territorio (decisión del autor, 17-12-2026)

MANO = {'trim': (63.0, 88.0), 'back': 'reverso'}
TERR = {'trim': (70.0, 120.0), 'back': 'reverso-territorio'}

CUT = CMYKColorSep(0, 1, 0, 0, spotName='CutContour', density=1)
REG = CMYKColor(1, 1, 1, 1)


def lista_mano() -> list:
    datos = json.loads((RAIZ / 'diseno.json').read_text(encoding='utf-8'))
    copias = json.loads((RAIZ / 'plantillas' / 'copias.json').read_text(encoding='utf-8'))
    out = []
    for c in datos['mano']:
        if copias[c['key']]:
            out += [c['key']] * (copias[c['key']] + EXTRA['mano'])
    return out


def lista_territorios() -> list:
    datos = json.loads((RAIZ / 'diseno.json').read_text(encoding='utf-8'))
    return [t['key'] for t in datos['territorios'] for _ in range(COPIAS_TERRITORIO)]


def rejilla(fmt: dict, trim: tuple) -> tuple:
    """Columnas, filas, origen (abajo-izquierda, mm) y tamaño de celda de la rejilla centrada en el pliego."""
    (pw, ph), s, calle, (mx, my) = fmt['pliego'], fmt['sangrado'], fmt['calle'], fmt['margen']
    cw, ch = trim[0] + 2 * s, trim[1] + 2 * s
    cols = int((pw - 2 * mx + calle) // (cw + calle))
    rows = int((ph - 2 * my + calle) // (ch + calle))
    gw = cols * cw + (cols - 1) * calle
    gh = rows * ch + (rows - 1) * calle
    return cols, rows, (pw - gw) / 2, (ph - gh) / 2, cw, ch


def marcas(c: canvas.Canvas, fmt: dict, cols: int, rows: int, x0: float, y0: float, cw: float, ch: float, trim: tuple) -> None:
    """Marcas de corte en los márgenes, alineadas con las líneas de corte de cada columna y fila. Si el
    margen es estrecho (A4), entran un poco en el sangrado exterior, que se tira, para que se vean aunque
    la impresora no llegue al borde del papel."""
    (pw, ph), s, calle = fmt['pliego'], fmt['sangrado'], fmt['calle']
    xs, ys = [], []
    for i in range(cols):
        left = x0 + i * (cw + calle) + s
        xs += [left, left + trim[0]]
    for j in range(rows):
        bottom = y0 + j * (ch + calle) + s
        ys += [bottom, bottom + trim[1]]
    top, right = y0 + rows * ch + (rows - 1) * calle, x0 + cols * cw + (cols - 1) * calle

    def tramos(margen: float) -> tuple:
        # (desde, hasta) medidos hacia dentro desde el borde de la rejilla; negativo = en el margen.
        return (-5, -1.5) if margen > 6 else (-(margen - .8), s - .4)

    def raya(x1, y1, x2, y2):
        c.setStrokeColor(white)
        c.setLineWidth(.8)
        c.line(x1 * mm, y1 * mm, x2 * mm, y2 * mm)
        c.setStrokeColor(REG)
        c.setLineWidth(.25)
        c.line(x1 * mm, y1 * mm, x2 * mm, y2 * mm)

    a, z = tramos(y0)
    for x in xs:
        raya(x, y0 + a, x, y0 + z)
        raya(x, top - a, x, top - z)
    a, z = tramos(x0)
    for y in ys:
        raya(x0 + a, y, x0 + z, y)
        raya(right - a, y, right - z, y)


def pliegos(nombre: str, keys: list, kind: dict, fmt: dict, destino: Path, troquel: bool = True) -> int:
    """Escribe tres PDF: <nombre>.pdf (impresión), <nombre>-troquel.pdf (solo la línea de corte) y
    <nombre>-con-corte.pdf (impresión con la línea de corte encima de cada anverso, en CutContour).
    Con troquel=False no se escribe el de solo la línea."""
    trim, s, calle = kind['trim'], fmt['sangrado'], fmt['calle']
    pw, ph = fmt['pliego']
    d = SANGRADO_PNG - s  # lo que se recorta del sangrado de cada PNG
    # Si caben más cartas giradas 90°, se giran (los reversos giran al revés para casar con su anverso).
    normal, girada = rejilla(fmt, trim), rejilla(fmt, trim[::-1])
    girar = girada[0] * girada[1] > normal[0] * normal[1]
    celda = trim[::-1] if girar else trim
    cols, rows, x0, y0, cw, ch = girada if girar else normal
    por_pliego = cols * rows
    grupos = [keys[i:i + por_pliego] for i in range(0, len(keys), por_pliego)]

    def lienzo(sufijo: str, titulo: str) -> canvas.Canvas:
        c = canvas.Canvas(str(destino / f'{nombre}{sufijo}.pdf'), pagesize=(pw * mm, ph * mm))
        c.setTitle(f'TOGRA · {nombre}{titulo}')
        return c

    pdf, die, comb = lienzo('', ''), lienzo('-troquel', ' · troquel'), lienzo('-con-corte', ' · con línea de corte')
    pie = f'{pw}x{ph} mm · sangrado {s:g} mm' + (' · doble corte' if not calle else f' · calle {calle:g} mm')

    def cartas(c: canvas.Canvas, cara: str, grupo: list) -> None:
        for k, key in enumerate(grupo):
            col, row = k % cols, k // cols
            if cara == 'reverso':
                col = cols - 1 - col  # espejo: volteo por el borde largo
            img = str(CARTAS / f"{key if cara == 'anverso' else kind['back']}.png")
            x = x0 + col * (cw + calle)
            y = y0 + (rows - 1 - row) * (ch + calle)
            c.saveState()
            if not girar:
                c.translate(x * mm, y * mm)
                w, h = cw, ch
            else:
                # Celda apaisada: la carta se gira. Anverso con la cabecera a la izquierda; reverso con
                # la cabecera a la derecha (tras voltear queda en el mismo borde).
                if cara == 'anverso':
                    c.translate((x + cw) * mm, y * mm)
                    c.rotate(90)
                else:
                    c.translate(x * mm, (y + ch) * mm)
                    c.rotate(-90)
                w, h = ch, cw
            recorte = c.beginPath()
            recorte.rect(0, 0, w * mm, h * mm)
            c.clipPath(recorte, stroke=0, fill=0)
            c.drawImage(img, -d * mm, -d * mm, (w + 2 * d) * mm, (h + 2 * d) * mm)
            c.restoreState()

    def corte(c: canvas.Canvas, grupo: list) -> None:
        """Línea de corte de cada carta (posiciones del anverso), en tinta plana CutContour sobreimpresa."""
        c.saveState()
        c.setStrokeColor(CUT)
        c.setStrokeOverprint(True)
        c.setLineWidth(0.25)
        for k in range(len(grupo)):
            col, row = k % cols, k // cols
            x = x0 + col * (cw + calle) + s
            y = y0 + (rows - 1 - row) * (ch + calle) + s
            c.roundRect(x * mm, y * mm, celda[0] * mm, celda[1] * mm, RADIO * mm, stroke=1, fill=0)
        c.restoreState()

    def rotulo(c: canvas.Canvas, texto: str) -> None:
        c.setFont('Helvetica', 6)
        c.setFillColor(REG)
        c.drawString(6 * mm, 3 * mm, texto)

    for n, grupo in enumerate(grupos, 1):
        for cara in ('anverso', 'reverso'):
            texto = f'TOGRA · {nombre} · pliego {n}/{len(grupos)} · {cara} · {pie} · doble cara, volteo por el borde largo'
            for c in (pdf, comb):
                cartas(c, cara, grupo)
                marcas(c, fmt, cols, rows, x0, y0, cw, ch, celda)
                if c is comb and cara == 'anverso':
                    corte(c, grupo)
                rotulo(c, texto + (' · línea de corte en CutContour' if c is comb and cara == 'anverso' else ''))
                c.showPage()
        corte(die, grupo)
        marcas(die, fmt, cols, rows, x0, y0, cw, ch, celda)
        rotulo(die, f'TOGRA · {nombre} · troquel del pliego {n}/{len(grupos)} · tinta plana CutContour · esquinas de {RADIO:g} mm')
        die.showPage()
    for c in ((pdf, die, comb) if troquel else (pdf, comb)):
        c.save()
    vacios = len(grupos) * por_pliego - len(keys)
    print(f'{nombre}: {len(keys)} cartas en {len(grupos)} pliegos de {por_pliego} ({cols}x{rows}{", giradas" if girar else ""}'
          f'{f", {vacios} huecos" if vacios else ""}); márgenes {x0:.1f} x {y0:.1f} mm')
    return len(grupos)


def preparar(formato: str) -> Path:
    """Carpeta para-imprimir-<formato> con solo lo que se imprime:
        1-cartas-de-mano.pdf, 2-territorios.pdf
        para-plotter/  la misma tirada con la línea de corte (CutContour) encima de cada anverso
    Las instrucciones de impresión y corte están en imprenta/README.md."""
    carpeta = RAIZ / f'para-imprimir-{formato}'
    plotter = carpeta / 'para-plotter'
    plotter.mkdir(parents=True, exist_ok=True)
    mano, terr = lista_mano(), lista_territorios()
    for n, (nombre, keys, kind) in enumerate((('cartas-de-mano', mano, MANO), ('territorios', terr, TERR)), 1):
        pliegos(nombre, keys, kind, FORMATOS[formato], carpeta, troquel=False)
        (carpeta / f'{nombre}.pdf').replace(carpeta / f'{n}-{nombre}.pdf')
        (carpeta / f'{nombre}-con-corte.pdf').replace(plotter / f'{n}-{nombre}-con-corte.pdf')
    print(f'{formato} listo en {carpeta}')
    return carpeta


def main(formatos: list) -> None:
    for f in formatos:
        preparar(f)


if __name__ == '__main__':
    main(sys.argv[1:] or POR_DEFECTO)
