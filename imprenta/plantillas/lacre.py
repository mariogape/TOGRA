"""
Plantilla de producción «Lacre»: la ilustración a sangre, los puntos como sellos de lacre con el emblema
en relieve, el nombre en una etiqueta de papel y el texto en un pie de papel rasgado. Tintas planas,
sombras de corte duro y grano de serigrafía, como las ilustraciones.

Las casillas no se mueven: los tres puntos arriba a la izquierda (naranja → azul → gris), la habilidad
arriba a la derecha, la etiqueta del nombre debajo y el texto en el pie. render.py usa esta plantilla
por defecto (con --clasico, la anterior).
"""
import colorsys
import html
import math
import random

import render as R

b = R.SANGRADO

PAPEL, PAPEL_OSC, PAPEL_RAYA = '#f2e5c6', '#d9c49a', '#d8c59c'
TINTA, ROJO = '#3a2410', '#8a2e12'
# Lacre: luz, base y sombra.
LACRE = {'toledo': ('#ee8c42', '#cb5a1d', '#8f3a10'), 'granada': ('#5b93d9', '#2b60ae', '#173a72'), 'flex': ('#d3d0ca', '#a19e98', '#6c6964')}
LACRE_HAB = ('#6a5240', '#3e2c1f', '#1e140c')

# Tintes del papel del pie y de la etiqueta del nombre, según el color de la carta: (papel, hoja de
# detrás, tinta del texto, rótulo). «mezcla» solo da las tintas: el papel de las cartas naranja y azul
# es un degradado directo del naranja al azul (sin pasar por rosas ni morados), con el punto medio donde
# cae la proporción de puntos de cada color. Producción: tinte «medio».
TINTES = {
    'crema': {k: ('#f2e5c6', '#d9c49a', '#3a2410', '#8a2e12') for k in ('toledo', 'granada', 'flex', 'mezcla')},
    'palido': {
        'toledo': ('#f7dcc0', '#e7b98c', '#3a2410', '#8f2f10'),
        'granada': ('#dce6f3', '#aec4e0', '#13233f', '#1d4a87'),
        'flex': ('#e9e5dd', '#cbc4b6', '#2f2b27', '#57504a'),
        'mezcla': (None, None, '#2a1a26', '#6b2a5c'),
    },
    'medio': {
        'toledo': ('#efb07a', '#d38646', '#2a1205', '#5e1c06'),
        'granada': ('#a6c2e6', '#7099cf', '#0b1830', '#102e62'),
        'flex': ('#cdc7bc', '#a39c8f', '#211e1a', '#3b3631'),
        'mezcla': (None, None, '#1d1915', '#3a2a1e'),
    },
    'pleno': {
        'toledo': ('#8a3a12', '#5e260a', '#fcf0de', '#ffe6c4'),
        'granada': ('#21508a', '#14345e', '#f4f2ea', '#c6e2ff'),
        'flex': ('#5b544b', '#3b3631', '#f4ecde', '#eadbbb'),
        'mezcla': (None, None, '#fdf3e8', '#ffe2ee'),
    },
}
TINTE = 'medio'

# Casillas fijas de la carta de mano (mm, con sangrado).
CX = [b + 4.2 + 4.7, b + 14.4 + 4.7, b + 24.6 + 4.7]
CY, PR = b + 3.6 + 4.7, 4.7
MX, MY, MR = b + R.MANO[0] - 4.2 - 5.2, b + 3.1 + 5.2, 5.2
ETIQUETA_Y = b + 15.8  # etiqueta del nombre: deja aire de sobra bajo los sellos
ETIQUETA_H = 5.8
PIE = b + 69.5  # borde del pie de papel


# ───────────────────────────── utilidades ─────────────────────────────
def f(x: float) -> str:
    return f'{x:.3f}'


_n = [0]


def uid(pref: str = 'k') -> str:
    _n[0] += 1
    return f'{pref}{_n[0]}'


def hexrgb(c: str) -> tuple:
    c = c.lstrip('#')
    return tuple(int(c[i:i + 2], 16) / 255 for i in (0, 2, 4))


def rgbhex(t) -> str:
    return '#%02x%02x%02x' % tuple(max(0, min(255, round(v * 255))) for v in t)


def _oklab(c: str) -> tuple:
    r, g, bb = [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in hexrgb(c)]
    l = (.4122214708 * r + .5363325363 * g + .0514459929 * bb) ** (1 / 3)
    m = (.2119034982 * r + .6806995451 * g + .1073969566 * bb) ** (1 / 3)
    s_ = (.0883024619 * r + .2817188376 * g + .6299787005 * bb) ** (1 / 3)
    return (.2104542553 * l + .7936177850 * m - .0040720468 * s_,
            1.9779984951 * l - 2.4285922050 * m + .4505937099 * s_,
            .0259040371 * l + .7827717662 * m - .8086757660 * s_)


def _desde_oklab(L: float, A: float, B: float) -> str:
    l, m, s_ = [x ** 3 for x in (L + .3963377774 * A + .2158037573 * B, L - .1055613458 * A - .0638541728 * B, L - .0894841775 * A - 1.2914855480 * B)]
    rgb = (4.0767416621 * l - 3.3077115913 * m + .2309699292 * s_,
           -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s_,
           -.0041960863 * l - .7034186147 * m + 1.7076147010 * s_)
    return rgbhex([12.92 * x if x <= .0031308 else 1.055 * max(x, 0) ** (1 / 2.4) - .055 for x in rgb])


def transicion(c1: str, c2: str, t: float) -> str:
    """Del naranja al azul en línea recta (espacio OKLab): el centro es un arena neutro, sin rosas ni morados."""
    a, c = _oklab(c1), _oklab(c2)
    return _desde_oklab(*[a[i] + (c[i] - a[i]) * t for i in range(3)])


def luminancia(c: str) -> float:
    lin = [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in hexrgb(c)]
    return .2126 * lin[0] + .7152 * lin[1] + .0722 * lin[2]


def contraste(a: str, c: str) -> float:
    la, lc = sorted((luminancia(a), luminancia(c)), reverse=True)
    return (la + .05) / (lc + .05)


def suave(pts: list) -> str:
    """Curva cerrada Catmull-Rom que pasa por los puntos."""
    n = len(pts)
    d = f'M{f(pts[0][0])},{f(pts[0][1])} '
    for i in range(n):
        p0, p1, p2, p3 = pts[(i - 1) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += f'C{f(c1[0])},{f(c1[1])} {f(c2[0])},{f(c2[1])} {f(p2[0])},{f(p2[1])} '
    return d + 'Z'


def gota(cx: float, cy: float, r: float, seed: int, n: int = 22, var: float = .08) -> str:
    """Contorno irregular de una gota de lacre."""
    rnd = random.Random(seed)
    pts = []
    for i in range(n):
        a = 2 * math.pi * i / n
        rr = r * (1 + var * (rnd.random() * 2 - 1))
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    return suave(pts)


def rasgado(y: float, seed: int, w: float, h: float, arriba: bool = False, paso: float = 1.15, amp: float = .55) -> str:
    """Hoja de papel con el borde rasgado en y; ocupa hacia abajo (pie) o hacia arriba (tira superior)."""
    rnd = random.Random(seed)
    lado = -1 if arriba else h + 1
    x, d = -1.0, f'M-1,{f(lado)} L-1,{f(y)} '
    while x < w + 1:
        x += paso * (.6 + rnd.random() * .8)
        d += f'L{f(x)},{f(y + amp * (rnd.random() * 2 - 1))} '
    return d + f'L{f(w + 1)},{f(lado)} Z'


def etiqueta(x0: float, x1: float, y0: float, y1: float, muesca: float = 1.0, papel: str = PAPEL, raya: str = TINTA) -> str:
    """Etiqueta de papel con muescas en los extremos, sombra dura y una raya de pauta."""
    ym = (y0 + y1) / 2
    pts = f'{f(x0)},{f(y0)} {f(x1)},{f(y0)} {f(x1 - muesca)},{f(ym)} {f(x1)},{f(y1)} {f(x0)},{f(y1)} {f(x0 + muesca)},{f(ym)}'
    return (f'<polygon points="{pts}" transform="translate(.5,.75)" fill="#000" opacity=".32"/><polygon points="{pts}" fill="{papel}"/>'
            f'<rect x="{f(x0 + 1.2)}" y="{f(y1 - .7)}" width="{f(x1 - x0 - 2.4)}" height=".35" fill="{raya}" opacity=".16"/>')


def papel(tinte: str, tono: str, W: float, p: dict = None) -> dict:
    """Colores del papel de una carta. tono: toledo | granada | flex | mixed (degradado)."""
    T = TINTES[tinte]
    if tono != 'mixed':
        c, osc, tinta, rot = T[tono]
        return {'defs': '', 'papel': c, 'osc': osc, 'tinta': tinta, 'rotulo': rot}
    m = p['orange'] / (p['orange'] + p['blue']) if p else .5
    xm = .1 + .8 * m
    defs = ''
    for nombre, i in (('papel', 0), ('osc', 1)):
        c1, c2 = T['toledo'][i], T['granada'][i]
        stops = ''
        for j in range(9):
            t = j / 8
            x = .1 + (xm - .1) * t / .5 if t <= .5 else xm + (.9 - xm) * (t - .5) / .5
            stops += f'<stop offset="{x:.4f}" stop-color="{transicion(c1, c2, t)}"/>'
        defs += f'<linearGradient id="{nombre}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="{f(W)}" y2="0">{stops}</linearGradient>'
    _, _, tinta, rot = T['mezcla']
    return {'defs': defs, 'papel': 'url(#papel)', 'osc': 'url(#osc)', 'tinta': tinta, 'rotulo': rot}


def informe_contraste(tinte: str) -> list:
    """Contraste WCAG del texto sobre el papel (en el degradado, el peor punto)."""
    T = TINTES[tinte]
    filas = []
    for tono in ('toledo', 'granada', 'flex'):
        c, _, tinta, rot = T[tono]
        filas.append((tono, contraste(tinta, c), contraste(rot, c)))
    _, _, tinta, rot = T['mezcla']
    fondos = [transicion(T['toledo'][0], T['granada'][0], j / 20) for j in range(21)]
    filas.append(('mezcla', min(contraste(tinta, x) for x in fondos), min(contraste(rot, x) for x in fondos)))
    return filas


def emblema(kind: str, cx: float, cy: float, s: float, color: str) -> str:
    return f'<g transform="translate({f(cx - s / 2)},{f(cy - s / 2)}) scale({s / 24:.4f})" style="color:{color}">{R.EMBLEMA[kind]}</g>'


def icono(ab: str, cx: float, cy: float, s: float, color: str) -> str:
    return (f'<g transform="translate({f(cx - s / 2)},{f(cy - s / 2)}) scale({s / 24:.4f})" fill="none" stroke="{color}" '
            f'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="color:{color}">{R.ICONO[ab]}</g>')


def sello(cx: float, cy: float, r: float, colores: tuple, seed: int, contenido: str) -> str:
    """Sello de lacre: gota con luz de corte duro, anillo estampado y el motivo en relieve."""
    luz, base, osc = colores
    g = gota(cx, cy, r, seed)
    c = uid('s')
    return (f'<path d="{g}" transform="translate(.6,.9)" fill="#000" opacity=".35"/>'
            f'<clipPath id="{c}"><path d="{g}"/></clipPath><path d="{g}" fill="{base}"/>'
            f'<circle cx="{f(cx - .9)}" cy="{f(cy - .9)}" r="{f(r * .78)}" fill="{luz}" clip-path="url(#{c})"/>'
            f'<circle cx="{f(cx + .2)}" cy="{f(cy + .25)}" r="{f(r * .7)}" fill="none" stroke="{luz}" stroke-width=".35"/>'
            f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{f(r * .7)}" fill="{base}" stroke="{osc}" stroke-width=".35"/>' + contenido)


def sello_punto(kind: str, cx: float, cy: float, seed: int) -> str:
    luz, base, osc = LACRE[kind]
    relieve = emblema(kind, cx + .25, cy + .3, 5.2, luz) + emblema(kind, cx, cy, 5.2, osc)
    return sello(cx, cy, PR, LACRE[kind], seed, relieve)


# Grano punteado de serigrafía, solo sobre el papel y el lacre (la ilustración ya trae el suyo).
GRANO = '''<filter id="grano" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="2.4" numOctaves="2" seed="11" result="n"/>
<feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  5.5 0 0 0 -3.78" result="osc"/>
<feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 5.5 0 0 -3.98" result="cla"/>
<feComponentTransfer in="osc" result="osc2"><feFuncA type="linear" slope=".34"/></feComponentTransfer>
<feComponentTransfer in="cla" result="cla2"><feFuncA type="linear" slope=".2"/></feComponentTransfer>
<feMerge result="m"><feMergeNode in="osc2"/><feMergeNode in="cla2"/></feMerge>
<feComposite in="m" in2="SourceGraphic" operator="in" result="g"/>
<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="g"/></feMerge>
</filter>'''

CSS = f"""
.capa {{ position: absolute; left: 0; top: 0; overflow: visible; }}
.t {{ position: absolute; text-align: center; color: {TINTA}; }}
.name {{ position: absolute; font-family: 'Fell'; color: {TINTA}; text-transform: none; text-shadow: none; letter-spacing: .02em; }}
.lab {{ font-family: 'Fell'; color: {ROJO}; font-size: 2.6mm; letter-spacing: .05em; }}
.txt {{ font-size: 2.72mm; line-height: 3.15mm; margin-top: .9mm; color: {TINTA}; }}
"""


def pagina(size_mm: tuple, arte: str, svg: str, textos: str, css: str = '', arte_css: str = '', fondo: str = '#000') -> str:
    w, h = size_mm[0] + 2 * b, size_mm[1] + 2 * b
    fell = (R.FUENTES / 'IMFellSC.ttf').as_uri()
    base = R.BASE_CSS + f"""
    @font-face {{ font-family: 'Fell'; src: url('{fell}'); }}
    :root {{ --w: {w}mm; --h: {h}mm; }}
    .card {{ background: {fondo}; }}
    .art {{ {arte_css} }}
    .capa {{ width: {w}mm; height: {h}mm; }}
    """ + CSS
    url = (R.ILUS / f'{arte}.jpg').as_uri()
    capa = f'<svg class="capa" viewBox="0 0 {w} {h}" xmlns="http://www.w3.org/2000/svg"><defs>{GRANO}</defs><g filter="url(#grano)">{svg}</g></svg>'
    return (f'<!doctype html><html><head><meta charset="utf-8"><style>{R.font_css()}{base}{css}</style></head><body>'
            f'<div class="card"><div class="art" style="background-image:url(\'{url}\')"></div>{capa}{textos}</div>{R.FIT_JS}</body></html>')


def kinds(p: dict) -> list:
    return ['toledo'] * p['orange'] + ['granada'] * p['blue'] + ['flex'] * p['flex']


# ───────────────────────────── cartas de mano ─────────────────────────────
def hand_html(card: dict, p: dict, tinte: str = None) -> str:
    W, H = R.MANO[0] + 2 * b, R.MANO[1] + 2 * b
    c = papel(tinte or TINTE, R.tono(p), W, p)
    svg = c['defs'] + ''.join(sello_punto(k, CX[i], CY, 31 + i) for i, k in enumerate(kinds(p)))
    ab = p.get('ability')
    if ab:
        svg += sello(MX, MY, MR, LACRE_HAB, 77, icono(ab, MX, MY, 5.8, '#e8d2a2'))
    x0, x1 = b + 5.6, W - b - 5.6
    svg += etiqueta(x0, x1, ETIQUETA_Y, ETIQUETA_Y + ETIQUETA_H, papel=c['papel'], raya=c['tinta'])
    # Pie de papel rasgado, en dos hojas.
    svg += f'<path d="{rasgado(PIE - .2, 5, W, H)}" fill="{c["osc"]}"/>'
    hoja = rasgado(PIE + 1.4, 9, W, H)
    svg += f'<path d="{hoja}" transform="translate(.4,.6)" fill="#000" opacity=".22"/><path d="{hoja}" fill="{c["papel"]}"/>'
    nombre = (f'<div class="name" id="fit" style="top:{ETIQUETA_Y}mm;left:{b + 7.5}mm;right:{b + 7.5}mm;'
              f'font-size:3.6mm;line-height:{ETIQUETA_H}mm">{html.escape(card["name"])}</div>')
    if ab:
        pie = (f'<div class="t" style="top:{PIE + 3}mm;left:{b + 4.6}mm;right:{b + 4.6}mm">'
               f'<div class="lab">{R.ABILITY_LABEL[ab]}</div><p class="txt">{html.escape(card["text"])}</p></div>')
    else:
        # Sin habilidad no hay texto: solo el rótulo, centrado en el papel.
        pie = (f'<div class="t" style="top:{PIE + 1.4}mm;bottom:{b}mm;left:{b + 4.6}mm;right:{b + 4.6}mm;display:flex;align-items:center;justify-content:center">'
               f'<div class="lab">{R.ROTULO["sin"]}</div></div>')
    css = f".name, .t, .txt {{ color: {c['tinta']}; }} .lab {{ color: {c['rotulo']}; }}"
    return pagina(R.MANO, card['key'], svg, nombre + pie, css)


def back_html() -> str:
    """Reverso: el medallón a sangre y centrado, y el sello gris en la primera casilla (boca abajo vale
    1 punto), en el mismo sitio que los puntos del anverso. La ilustración la prepara reversos.py."""
    return pagina(R.MANO, 'back-art-full', sello_punto('flex', CX[0], CY, 31), '')


# ───────────────────────────── territorios ─────────────────────────────
def esquinas(W: float, H: float, inset: float = 3.0, brazo: float = 15.0, grueso: float = .7) -> str:
    """Escuadras de papel en las cuatro esquinas, con la silueta de una carta: ahí va la pila de cada jugador."""
    out = ''
    for sy in (1, -1):
        for sx in (1, -1):
            x = b + inset if sx > 0 else W - b - inset
            y = b + inset if sy > 0 else H - b - inset
            bx = x if sx > 0 else x - brazo
            by = y if sy > 0 else y - grueso
            vx = x if sx > 0 else x - grueso
            vy = y if sy > 0 else y - brazo
            barras = (f'<rect x="{f(bx)}" y="{f(by)}" width="{f(brazo)}" height="{f(grueso)}"/>'
                      f'<rect x="{f(vx)}" y="{f(vy)}" width="{f(grueso)}" height="{f(brazo)}"/>')
            sw, sh = 7.2, 10.0
            rx = x + 2 if sx > 0 else x - 2 - sw
            ry = y + 2 if sy > 0 else y - 2 - sh
            out += (f'<g transform="translate(.4,.55)" fill="{TINTA}" opacity=".7">{barras}</g><g fill="{PAPEL}">{barras}</g>'
                    f'<rect x="{f(rx)}" y="{f(ry)}" width="{sw}" height="{sh}" rx="1" fill="{TINTA}" fill-opacity=".5" '
                    f'stroke="{PAPEL}" stroke-width=".45" stroke-dasharray="1.3 .8"/>')
    return out


def territory_html(t: dict, tinte: str = None) -> str:
    W, H = R.TERRITORIO[0] + 2 * b, R.TERRITORIO[1] + 2 * b
    c = papel(tinte or TINTE, t['city'], W)
    # La etiqueta va bajo las escuadras de arriba, como en las cartas de mano va bajo los sellos.
    x0, x1, y0, y1 = b + 10, W - b - 10, b + 17.6, b + 28
    pie = b + R.TERRITORIO[1] - 18
    svg = etiqueta(x0, x1, y0, y1, muesca=1.3, papel=c['papel'], raya=c['tinta'])
    svg += f'<path d="{rasgado(pie - .2, 6, W, H)}" fill="{c["osc"]}"/>'
    hoja = rasgado(pie + 1.4, 12, W, H)
    svg += f'<path d="{hoja}" transform="translate(.4,.6)" fill="#000" opacity=".22"/><path d="{hoja}" fill="{c["papel"]}"/>'
    svg += esquinas(W, H)
    textos = (f'<div class="name" id="fit" style="top:{y0 + .5}mm;left:{x0 + 2}mm;right:{W - x1 + 2}mm;text-align:center;font-size:4.3mm;line-height:5.8mm">'
              f'{html.escape(t["name"])}</div>'
              f'<div class="lab" style="position:absolute;top:{y0 + 6.1}mm;left:{x0}mm;right:{W - x1}mm;text-align:center;font-size:2.4mm;letter-spacing:.08em;white-space:nowrap">'
              f'{R.CIUDAD[t["city"]]} · {R.ROTULO["territorio"]}</div>'
              f'<div class="t" style="top:{pie + 4.2}mm;left:{b + 18.5}mm;right:{b + 18.5}mm">'
              f'<p class="txt" style="font-style:italic;font-size:2.6mm;margin:0">{html.escape(t["blurb"])}</p></div>')
    css = f".name, .t, .txt {{ color: {c['tinta']}; }} .lab {{ color: {c['rotulo']}; }}"
    return pagina(R.TERRITORIO, t['key'], svg, textos, css)


def territory_back_html() -> str:
    """Reverso del territorio: solo el medallón, a sangre y centrado (ilustración de reversos.py)."""
    return pagina(R.TERRITORIO, 'territory-back-art-full', '', '')
