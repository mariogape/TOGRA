"""
Datos de la baraja y figuras del reglamento, comunes a las dos ediciones: contenido.py (español) y
contenido_en.py (inglés). Los nombres y las imágenes de las cartas salen en el idioma en curso (render.IDIOMA).
"""
import json

from maqueta import (A, G, N, PAPEL, R, RAIZ, ROJO, TERR, TIRA_TERR, UTIL, alto_tira, carta, icono, ilustracion, num, pila, territorio,
                     tira_territorio)

AUTOR = 'mariopeces'
LICENCIA = 'CC BY-NC-ND 4.0'

def registro() -> tuple:
    """Lista de páginas de una edición y el decorador que las apunta: @pag(id, sección, título en el índice o None)."""
    paginas = []

    def pag(ident: str, seccion: str, indice: str = None):
        def registrar(f):
            paginas.append((ident, seccion, indice, f))
            return f
        return registrar
    return paginas, pag


DISENO = json.loads((RAIZ / 'diseno.json').read_text(encoding='utf-8'))
NOMBRES = {
    'es': {c['key']: c['name'] for c in DISENO['mano'] + DISENO['territorios']},
    'en': {c['key']: c['en']['name'] for c in DISENO['mano'] + DISENO['territorios']},
}
COPIAS = json.loads((RAIZ / 'plantillas' / 'copias.json').read_text(encoding='utf-8'))
PUNTOS = json.loads((RAIZ / 'plantillas' / 'puntos.json').read_text(encoding='utf-8'))
BARAJA = {k: v for k, v in COPIAS.items() if not k.startswith('t-') and v}
TOTAL = sum(BARAJA.values())
COPIAS_TERRITORIO = 2  # decisión del autor (17-12-2026): dos cartas de cada territorio
TERRITORIOS = COPIAS_TERRITORIO * len(DISENO['territorios'])


def n(clave: str) -> str:
    """Nombre de una carta o de un territorio en el idioma en curso."""
    return NOMBRES[R.IDIOMA][clave]


def puntos_de(clave: str) -> str:
    q = PUNTOS[clave]
    return N * q['orange'] + A * q['blue'] + G * q['flex']


# ───────────────────────────── figuras ─────────────────────────────
def marca(numero: int, x: float, y: float) -> str:
    """Sello numerado sobre una figura, en porcentajes de su caja."""
    return f'<div style="position:absolute;left:{x}%;top:{y}%;transform:translate(-50%,-50%);line-height:0">{num(numero, 5.4, llamada=True)}</div>'


def leyenda(items: list) -> str:
    return '<ol class="pasos" style="margin:0">' + ''.join(f'<li>{num(i + 1, llamada=True)}<span>{t}</span></li>' for i, t in enumerate(items)) + '</ol>'


def banda(clave: str, recorte: tuple, alto: float) -> str:
    """Ilustración a todo el ancho de la caja."""
    return f'<div class="carta" style="height:{alto}mm;border-radius:1.2mm;background:url(\'{ilustracion(clave, recorte)}\') center/cover"></div>'


def traslado(cols: list, desde: int, hasta: int, w: float = 20.0) -> str:
    """Varias pilas, cada una bajo su territorio, y una flecha de la carta que sale a la que llega.
    cols: [{quien, terr, claves, hueco, marcas}]. La carta sale del hueco de la columna `desde` y es la última de `hasta`."""
    margen = .6  # a la derecha se deja sitio para los sellos numerados
    sep = (UTIL - margen - 6.2 - len(cols) * w) / (len(cols) - 1)
    ht = w * TERR[1] / TERR[0] * TIRA_TERR
    hs = alto_tira(w)
    y0 = 4.6 + ht + 1.2

    def centro(j: int) -> float:
        return y0 + j * (hs + .25) + hs / 2

    filas = max(len(c['claves']) + (1 if c.get('hueco') else 0) for c in cols)
    alto = y0 + filas * (hs + .25)
    out = ''
    for i, c in enumerate(cols):
        out += (f'<div style="position:absolute;left:{margen + i * (w + sep):.2f}mm;top:0;width:{w}mm"><div class="col-quien">{c["quien"]}</div>'
                f'{tira_territorio(c["terr"], w)}<div style="height:1.2mm"></div>'
                f'{pila(c["claves"], w, compacta=True, hueco=c.get("hueco", False), marcas=c.get("marcas"))}</div>')
    d = 1 if hasta > desde else -1
    x1 = margen + desde * (w + sep) + (w + .7 if d > 0 else -.7)
    x2 = margen + hasta * (w + sep) + (-.9 if d > 0 else w + .9)
    y1, y2 = centro(len(cols[desde]['claves'])), centro(len(cols[hasta]['claves']) - 1)
    k = abs(x2 - x1) * .5
    curva = f'M{x1:.2f} {y1:.2f} C{x1 + d * k:.2f} {y1:.2f} {x2 - d * k:.2f} {y2:.2f} {x2 - d * 1.8:.2f} {y2:.2f}'
    punta = f'{x2:.2f},{y2:.2f} {x2 - d * 2.6:.2f},{y2 - 1.5:.2f} {x2 - d * 2.6:.2f},{y2 + 1.5:.2f}'
    flecha = (f'<svg viewBox="0 0 {UTIL} {alto:.2f}" style="position:absolute;left:0;top:0;width:{UTIL}mm;height:{alto:.2f}mm;z-index:30;overflow:visible">'
              f'<path d="{curva}" fill="none" stroke="{PAPEL}" stroke-width="1.7" stroke-linecap="round"/>'
              f'<polygon points="{punta}" fill="{PAPEL}" stroke="{PAPEL}" stroke-width=".9" stroke-linejoin="round"/>'
              f'<path d="{curva}" fill="none" stroke="{ROJO}" stroke-width=".75" stroke-linecap="round"/><polygon points="{punta}" fill="{ROJO}"/></svg>')
    return f'<div style="position:relative;height:{alto:.2f}mm;margin:2.4mm 0 2.2mm">{out}{flecha}</div>'


def escena(terr: str, girado: bool, pie: str, jugadores: list, w: float = 18.5, ancho_terr: float = 22.0) -> str:
    """Un territorio y, a su derecha, la pila de cada jugador con su cuenta. jugadores: [(nombre, claves, cuenta, girada)]."""
    img = territorio(terr, ancho_terr * TERR[0] / TERR[1], girado=True) if girado else territorio(terr, 11.5)
    out = (f'<div style="width:{ancho_terr}mm;flex:none;text-align:center;padding-top:4.6mm"><div style="display:flex;justify-content:center">{img}</div>'
           f'<div class="pie" style="margin-top:1.2mm">{pie}</div></div>')
    for nombre, claves, cuenta, *resto in jugadores:
        out += (f'<div style="width:{w}mm;flex:none"><div class="col-quien">{nombre}</div>'
                f'{pila(claves, w, compacta=True, girada=bool(resto and resto[0]))}<div class="cuenta-pie">{cuenta}</div></div>')
    return f'<div style="display:flex;gap:2.5mm;align-items:flex-start;margin:1.6mm 0 2mm">{out}</div>'


def hab(ab: str, nombre: str, claves: tuple, resumen: str, detalles: str) -> str:
    """Una habilidad: sello, nombre, las dos cartas que la tienen (una de cada ciudad), qué hace y sus reglas."""
    c1, c2 = claves
    return (f'<div class="bloque-hab"><div style="display:flex;gap:3mm;align-items:flex-start;margin-bottom:1.6mm"><div style="flex:1">'
            f'<div class="hab">{icono(ab, 9.2)}<div><div class="hab-nombre">{nombre}</div><div class="hab-cartas">{n(c1)}<br>{n(c2)}</div></div></div>'
            f'<p class="hab-resumen" style="margin:0">{resumen}</p></div>'
            f'<div style="display:flex;flex:none;gap:1.4mm">{carta(c1, 16.4)}{carta(c2, 16.4)}</div></div>{detalles}</div>')


def paso_titulo(numero: int, titulo: str) -> str:
    return f'<div class="hab" style="margin-bottom:1mm">{num(numero, 6.4)}<div class="hab-nombre" style="font-size:12pt">{titulo}</div></div>'


def abanico() -> str:
    """Cuatro cartas en abanico, la última por el reverso."""
    cartas = [('tagus-lookout', -9, 1.6), ('cartographer', -3, .2), ('warden-of-the-alhambra', 3, .2), ('reverso', 9, 1.6)]
    return '<div class="fig" style="margin:4mm 0 5mm;justify-content:flex-start;padding-left:9mm">' + ''.join(
        f'<div style="margin-left:{-9 if i else 0}mm;transform:rotate({g}deg) translateY({y}mm);position:relative;z-index:{i}">{carta(k, 21)}</div>'
        for i, (k, g, y) in enumerate(cartas)) + '</div>'


def mesa_figura(manos: tuple, mazo_terr: str, mazo: str, descartes: str) -> str:
    """La mesa preparada para tres. manos: rótulo de cada mano, las dos de arriba y la de abajo."""
    def mano(nombre: str) -> str:
        cartas = ''.join(f'<div style="margin-left:{-6.5 if i else 0}mm;position:relative;z-index:{i}">{carta("reverso", 9.5)}</div>' for i in range(4))
        return f'<div style="text-align:center"><div style="display:flex;justify-content:center">{cartas}</div><div class="pie" style="margin-top:.8mm">{nombre}</div></div>'

    def monton(clave: str, rotulo: str, terr: bool = False) -> str:
        img = territorio(clave, 12.5) if terr else carta(clave, 12.5)
        return f'<div style="text-align:center;width:17mm"><div style="display:flex;justify-content:center">{img}</div><div class="pie" style="margin-top:.8mm">{rotulo}</div></div>'

    vacio = '<div class="hueco" style="width:12.5mm;height:17.46mm;margin:0 auto"></div>'
    centro = ''.join(f'<div>{territorio(k, 15)}</div>' for k in ['t-la-juderia', 't-alhambra', 't-vega-del-tajo'])
    return f"""
<div style="display:flex;justify-content:space-around;margin-top:2mm">{mano(manos[0])}{mano(manos[1])}</div>
<div style="display:flex;justify-content:space-between;align-items:center;margin-top:4mm">
{monton('reverso-territorio', mazo_terr, True)}
<div style="display:flex;gap:2.2mm">{centro}</div>
<div style="width:17mm">{monton('reverso', mazo)}<div style="text-align:center;margin-top:1.6mm">{vacio}<div class="pie" style="margin-top:.8mm">{descartes}</div></div></div>
</div>
<div style="display:flex;justify-content:center;margin-top:4mm">{mano(manos[2])}</div>"""


def linea_turnos(casillas: list) -> str:
    """Los turnos de una ronda, uno tras otro. casillas: [(quién, qué, color)]."""
    flecha = f'<div style="flex:none;align-self:center;font-family:Fell;font-size:10pt;color:{ROJO}">›</div>'
    return '<div style="display:flex;gap:.8mm;margin:2.6mm 0 3mm">' + flecha.join(
        f'<div style="flex:1;background:{tono};padding:1.4mm 1mm 1.6mm;text-align:center;box-shadow:.4mm .6mm 0 rgba(40,20,5,.3)">'
        f'<div style="font-family:Fell;font-size:9.4pt;line-height:4mm">{quien}</div><div style="font-size:8pt;line-height:3.2mm">{que}</div></div>'
        for quien, que, tono in casillas) + '</div>'


def jugador(nombre: str, nota: str, claves: list, filas: list, fuerza: str, total: int, extra: str = '') -> str:
    """Columna del ejemplo de desafío: la pila de un jugador y su cuenta. fuerza: el rótulo del total."""
    cuenta = ''.join(f'<div><span>{a}</span><span>{b}</span></div>' for a, b in filas)
    return (f'<div class="jugador" style="width:23mm"><div class="quien">{nombre}<small>{nota}</small></div>{pila(claves, 23)}'
            f'<div class="cuenta">{cuenta}<div class="total"><span>{fuerza}</span><span>{total}</span></div></div>{extra}</div>')


def marcador(filas: list) -> str:
    """Territorios de cada jugador, en imagen. filas: [(nombre, territorios, texto de la derecha)]."""
    out = ''
    for nombre, terrs, texto in filas:
        cartas = ''.join(f'<div style="margin-left:{-3.2 if i else 0}mm;position:relative;z-index:{i}">{territorio(k, 9.6)}</div>' for i, k in enumerate(terrs))
        out += (f'<tr><td style="vertical-align:middle;font-family:Fell;font-size:10pt;color:{ROJO};width:15mm">{nombre}</td>'
                f'<td style="vertical-align:middle"><div style="display:flex;padding:.8mm 0">{cartas}</div></td>'
                f'<td class="n" style="vertical-align:middle">{texto}</td></tr>')
    return f'<table style="margin:2mm 0 2.6mm">{out}</table>'


def glosario_html(r, terminos: list) -> str:
    return '<dl>' + ''.join(f'<dd><b style="font-family:Fell;font-weight:400;color:{ROJO};letter-spacing:.03em">{t}.</b> {d}'
                            f'{" (" + r(ref) + ")" if ref else ""}</dd>' for t, d, ref in terminos) + '</dl>'


def indice_html(indice: list) -> str:
    """Tabla del índice. data-a: la página a la que lleva cada fila."""
    return '<table class="indice">' + ''.join(f'<tr data-a="{k}"><td>{t}</td><td class="n">{k}</td></tr>' for t, k in indice) + '</table>'
