"""
Piezas de maqueta del reglamento de TOGRA: página A6, cabeceras, sellos, cartas, pilas y cajas.

Usa la línea gráfica de las cartas (plantilla «Lacre» de imprenta/plantillas): el mismo papel, los mismos
sellos de lacre, las mismas etiquetas y las mismas fuentes.

Las cartas de las figuras y los rótulos de la portada salen en el idioma en curso: R.usar_idioma('es' | 'en').
"""
import html
import random
import sys
from pathlib import Path

from PIL import Image

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parent
sys.path.insert(0, str(RAIZ / 'plantillas'))

import lacre as L  # noqa: E402
import render as R  # noqa: E402

CACHE = AQUI / '_cache'
ANCHO, ALTO = 105.0, 148.0  # A6, tamaño de corte
S = 3.0  # sangrado
LOMO, FUERA, ARRIBA, ABAJO = 10.0, 8.5, 8.0, 11.0  # márgenes desde el corte
UTIL = ANCHO - LOMO - FUERA  # ancho de la caja de texto

PAPEL, PAPEL_OSC, TINTA, ROJO = L.PAPEL, L.PAPEL_OSC, L.TINTA, L.ROJO
NARANJA, NARANJA_OSC = '#efb07a', '#d38646'  # tintes «medio» de las cartas de Toledo
AZUL, AZUL_OSC = '#a6c2e6', '#7099cf'  # y de las de Granada
GRIS = '#dcd5c6'
CARTA = (63.0, 88.0)
TERR = (70.0, 120.0)
TIRA = 0.255  # parte de la carta que asoma en una pila: los sellos y la etiqueta del nombre
TIRA_TERR = 0.30  # parte de un territorio que basta para reconocerlo: las escuadras y el nombre
# Rótulos de la portada.
PORTADA = {
    'es': {'titulo': 'TOGRA · Reglamento', 'sub': 'Toledo y Granada', 'que': 'Reglamento',
           'datos': 'De 2 a 5 jugadores · 20–35 minutos · A partir de 10 años'},
    'en': {'titulo': 'TOGRA · Rulebook', 'sub': 'Toledo and Granada', 'que': 'Rulebook', 'datos': '2–5 players · 20–35 minutes · Ages 10 and up'},
}


# ───────────────────────────── recursos ─────────────────────────────
def miniatura(clave: str, ancho_px: int = 520) -> str:
    """Carta maquetada sin el sangrado, reducida, para las figuras. Devuelve su URI."""
    CACHE.mkdir(exist_ok=True)
    src = R.png_de(clave)
    out = CACHE / f'{"" if src.parent.name == "cartas" else src.parent.name + "-"}{clave}.jpg'
    if not out.exists() or out.stat().st_mtime < src.stat().st_mtime:
        im = Image.open(src).convert('RGB')
        m = round(R.SANGRADO * R.MM)
        im = im.crop((m, m, im.width - m, im.height - m))
        im = im.resize((ancho_px, round(im.height * ancho_px / im.width)), Image.LANCZOS)
        im.save(out, quality=90)
    return out.as_uri()


def ilustracion(clave: str, caja: tuple, ancho_px: int = 1300) -> str:
    """Recorte de una ilustración. caja = (x0, y0, x1, y1) en fracciones de la imagen."""
    CACHE.mkdir(exist_ok=True)
    out = CACHE / f'ilus-{clave}-{"-".join(f"{int(v * 1000)}" for v in caja)}.jpg'
    if not out.exists():
        im = Image.open(RAIZ / 'ilustraciones' / f'{clave}.jpg').convert('RGB')
        w, h = im.size
        im = im.crop((round(caja[0] * w), round(caja[1] * h), round(caja[2] * w), round(caja[3] * h)))
        if im.width > ancho_px:
            im = im.resize((ancho_px, round(im.height * ancho_px / im.width)), Image.LANCZOS)
        im.save(out, quality=88)
    return out.as_uri()


def textura_papel() -> str:
    """Papel crema con el grano punteado de serigrafía de las cartas, como fondo de página."""
    CACHE.mkdir(exist_ok=True)
    out = CACHE / 'papel.png'
    if not out.exists():
        rnd = random.Random(7)
        w, h = 700, 970
        base = tuple(int(PAPEL.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4))
        im = Image.new('RGB', (w, h), base)
        px = im.load()
        for _ in range(int(w * h * .05)):
            x, y = rnd.randrange(w), rnd.randrange(h)
            d = rnd.choice((-16, -11, -8, 7))
            px[x, y] = tuple(max(0, min(255, c + d)) for c in base)
        im.save(out, optimize=True)
    return out.as_uri()


# ───────────────────────────── sellos ─────────────────────────────
def punto(kind: str, mm: float = 3.2) -> str:
    """Un punto (sello de lacre) dentro del texto. kind: toledo | granada | flex."""
    return (f'<svg class="pt" style="width:{mm}mm;height:{mm}mm" viewBox="0.2 0.2 12.4 12.4">'
            f'{L.sello_punto(kind, 6.2, 6.1, 31)}</svg>')


N, A, G = punto('toledo'), punto('granada'), punto('flex')


def sello_texto(texto: str, mm: float, cuerpo: float = 5.4, seed: int = 5, colores: tuple = L.LACRE_HAB, tinta: str = '#f0dcae') -> str:
    """Sello de lacre con un número o un rótulo corto dentro."""
    # Las cifras van en Garamond: el 1 de IM Fell se confunde con una I («10» se lee «IO»).
    cifras = any(c.isdigit() for c in texto)
    fuente = 'font-family="Garamond" font-weight="700" style="font-variant-numeric:lining-nums"' if cifras else 'font-family="Fell"'
    t = (f'<text x="6.2" y="6.3" text-anchor="middle" dominant-baseline="central" {fuente} '
         f'font-size="{cuerpo * (.84 if cifras else 1):.2f}" fill="{tinta}">{html.escape(texto)}</text>')
    return (f'<svg class="sello" style="width:{mm}mm;height:{mm}mm" viewBox="0.2 0.2 12.4 12.4">'
            f'{L.sello(6.2, 6.1, 4.9, colores, seed, t)}</svg>')


def icono(ab: str, mm: float = 7.4, cls: str = 'sello') -> str:
    """El sello oscuro de una habilidad, como en las cartas. ab: scout | messenger | lock | thief | flip | exile."""
    return (f'<svg class="{cls}" style="width:{mm}mm;height:{mm}mm" viewBox="0.2 0.2 12.4 12.4">'
            f'{L.sello(6.2, 6.1, 4.9, L.LACRE_HAB, 77, L.icono(ab, 6.2, 6.1, 5.6, "#e8d2a2"))}</svg>')


LLAMADA = ('#c0563a', '#8a2e12', '#4d180a')  # lacre rojo: las llamadas de las figuras no se confunden con el sello de habilidad


def num(n: int, mm: float = 4.8, llamada: bool = False) -> str:
    """Sello numerado. llamada=True: número que señala algo en una figura (rojo); si no, paso de una lista (oscuro)."""
    return sello_texto(str(n), mm, cuerpo=7.4, seed=20 + n, colores=LLAMADA if llamada else L.LACRE_HAB)


# ───────────────────────────── cartas ─────────────────────────────
def carta(clave: str, ancho: float, estilo: str = '') -> str:
    alto = ancho * CARTA[1] / CARTA[0]
    return (f'<img class="carta" src="{miniatura(clave)}" '
            f'style="width:{ancho:.2f}mm;height:{alto:.2f}mm;border-radius:{ancho * 3 / 63:.2f}mm;{estilo}">')


def recorte(clave: str, ancho: float, proporcion: tuple, parte: float) -> str:
    """Solo la parte de arriba de una carta."""
    alto = ancho * proporcion[1] / proporcion[0]
    r = ancho * 3 / proporcion[0]
    return (f'<div class="carta recorte" style="width:{ancho:.2f}mm;height:{alto * parte:.2f}mm;overflow:hidden;'
            f'border-radius:{r:.2f}mm {r:.2f}mm .3mm .3mm"><img src="{miniatura(clave)}" style="display:block;width:{ancho:.2f}mm;height:{alto:.2f}mm"></div>')


def tira(clave: str, ancho: float) -> str:
    """La parte de arriba de una carta: los puntos y el nombre."""
    return recorte(clave, ancho, CARTA, TIRA)


def tira_territorio(clave: str, ancho: float) -> str:
    """La parte de arriba de un territorio: las escuadras y el nombre."""
    return recorte(clave, ancho, TERR, TIRA_TERR)


def alto_tira(ancho: float) -> float:
    return ancho * CARTA[1] / CARTA[0] * TIRA


def tumbada(clave: str, ancho: float, margen: float) -> str:
    """Carta girada 90°, centrada bajo su pila: el Candado que bloquea."""
    alto = ancho * CARTA[1] / CARTA[0]
    return (f'<div style="position:relative;z-index:9;height:{ancho:.2f}mm;margin-top:{margen:.2f}mm">'
            f'<div style="position:absolute;left:{(ancho - alto) / 2:.2f}mm;top:0;width:{alto:.2f}mm;height:{ancho:.2f}mm">'
            f'<div style="transform-origin:top left;transform:translateY({ancho:.2f}mm) rotate(-90deg);line-height:0">{carta(clave, ancho)}</div></div></div>')


def pila(claves: list, ancho: float, compacta: bool = False, girada: bool = False, hueco: bool = False, marcas: dict = None) -> str:
    """Pila de un jugador: cada carta tapa a la anterior y deja ver sus puntos y su nombre.
    compacta: de todas las cartas se ve solo la tira. girada: la última carta está puesta a 90° (Candado que bloquea).
    hueco: debajo queda el sitio, vacío, de una carta que se ha ido. marcas: {posición: número} para señalar cartas."""
    alto = ancho * CARTA[1] / CARTA[0]
    sube = alto * (1 - TIRA)
    out = ''
    for i, k in enumerate(claves):
        ultima = i == len(claves) - 1
        marca = ''
        if marcas and i in marcas:
            marca = f'<div style="position:absolute;left:{ancho + .8:.2f}mm;top:{alto * TIRA / 2 - 2.4:.2f}mm;line-height:0;z-index:20">{num(marcas[i], llamada=True)}</div>'
        if ultima and girada:
            out += tumbada(k, ancho, (.25 if compacta else -sube) if i else 0)
        elif compacta:
            out += f'<div style="margin-top:{.25 if i else 0}mm;position:relative;line-height:0">{tira(k, ancho)}{marca}</div>'
        else:
            estilo = f'margin-top:-{sube:.2f}mm;' if i else ''
            out += f'<div style="{estilo}position:relative;z-index:{i + 1};line-height:0">{carta(k, ancho)}{marca}</div>'
    if hueco:
        out += f'<div class="hueco" style="margin-top:.25mm;height:{alto * TIRA:.2f}mm"></div>'
    return f'<div class="pila" style="width:{ancho:.2f}mm">{out}</div>'


def territorio(clave: str, ancho: float, girado: bool = False) -> str:
    alto = ancho * TERR[1] / TERR[0]
    img = (f'<img class="carta" src="{miniatura(clave)}" style="width:{ancho:.2f}mm;height:{alto:.2f}mm;'
           f'border-radius:{ancho * 3 / 70:.2f}mm">')
    if not girado:
        return img
    return (f'<div style="width:{alto:.2f}mm;height:{ancho:.2f}mm;position:relative;flex:none">'
            f'<div style="position:absolute;left:0;top:0;transform-origin:top left;transform:translateY({ancho:.2f}mm) rotate(-90deg);line-height:0">{img}</div></div>')


# ───────────────────────────── papel ─────────────────────────────
def rasgado_svg(color: str, osc: str, alto: float, seed: int) -> str:
    """Tira de papel rasgado que cierra la cabecera de la página."""
    W = ANCHO + 2 * S
    return (f'<svg class="tira-cab" viewBox="0 0 {W} {alto + 2}" style="height:{alto + 2}mm" preserveAspectRatio="none">'
            f'<path d="{L.rasgado(alto + .6, seed + 3, W, alto, arriba=True)}" fill="{osc}"/>'
            f'<path d="{L.rasgado(alto - .7, seed, W, alto, arriba=True)}" fill="{color}"/></svg>')


def etiqueta_svg(ancho: float, alto: float, papel: str, raya: str = TINTA) -> str:
    return (f'<svg class="fondo-etiqueta" viewBox="-1 -1 {ancho + 2} {alto + 2.4}" '
            f'style="left:-1mm;top:-1mm;width:{ancho + 2}mm;height:{alto + 2.4}mm">'
            f'{L.etiqueta(0, ancho, 0, alto, muesca=1.3, papel=papel, raya=raya)}</svg>')


# ───────────────────────────── bloques de texto ─────────────────────────────
def h1(t: str) -> str:
    return f'<h1>{t}</h1>'


def h2(t: str) -> str:
    return f'<h2>{t}</h2>'


def p(t: str, cls: str = '') -> str:
    return f'<p class="{cls}">{t}</p>' if cls else f'<p>{t}</p>'


def pasos(items: list, inicio: int = 1) -> str:
    return '<ol class="pasos">' + ''.join(f'<li>{num(inicio + i)}<span>{t}</span></li>' for i, t in enumerate(items)) + '</ol>'


def lista(items: list) -> str:
    return '<ul class="lista">' + ''.join(f'<li>{t}</li>' for t in items) + '</ul>'


def formula(texto: str, tono: str = NARANJA) -> str:
    return f'<div class="formula">{etiqueta_svg(UTIL - 4, 8.4, tono)}<span>{texto}</span></div>'


def caja(titulo: str, cuerpo: str, tono: str = 'toledo') -> str:
    """Recuadro de papel teñido: ejemplos y avisos."""
    return f'<div class="recuadro {tono}"><b class="rot">{titulo}</b> {cuerpo}</div>'


def habilidad(ab: str, nombre: str, cartas: str, resumen: str) -> str:
    """Cabecera de una habilidad: su sello, su nombre, las cartas que la tienen y qué hace en una frase."""
    return (f'<div class="hab">{icono(ab, 9.2)}<div><div class="hab-nombre">{nombre}</div>'
            f'<div class="hab-cartas">{cartas}</div></div></div><p class="hab-resumen">{resumen}</p>')


# ───────────────────────────── página ─────────────────────────────
def css() -> str:
    return f"""
{R.font_css()}
@font-face {{ font-family: 'Fell'; src: url('{(R.FUENTES / 'IMFellSC.ttf').as_uri()}'); }}
@page {{ size: {ANCHO + 2 * S}mm {ALTO + 2 * S}mm; margin: 0; }}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
html {{ -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
body {{ font-family: 'Garamond', serif; color: {TINTA}; font-size: 8.7pt; line-height: 3.72mm; }}
.pagina {{ position: relative; width: {ANCHO + 2 * S}mm; height: {ALTO + 2 * S}mm; overflow: hidden;
  page-break-after: always; break-after: page; background: {PAPEL} url('{textura_papel()}'); background-size: 59.3mm auto; }}
.caja {{ position: absolute; top: {S + ARRIBA + 7.5}mm; bottom: {S + ABAJO}mm; }}
.par .caja {{ left: {S + FUERA}mm; right: {S + LOMO}mm; }}
.impar .caja {{ left: {S + LOMO}mm; right: {S + FUERA}mm; }}
.tira-cab {{ position: absolute; left: 0; top: 0; width: 100%; }}
.seccion {{ position: absolute; top: {S + 3.4}mm; font-family: 'Fell'; font-size: 8pt; letter-spacing: .09em; }}
.par .seccion {{ left: {S + FUERA}mm; color: #4a2208; }}
.impar .seccion {{ right: {S + FUERA}mm; color: #102e62; }}
.folio {{ position: absolute; bottom: {S + 2.6}mm; line-height: 0; }}
.par .folio {{ left: {S + FUERA - 1.6}mm; }}
.impar .folio {{ right: {S + FUERA - 1.6}mm; }}
svg.sello, svg.pt {{ overflow: visible; flex: none; }}
svg.pt {{ vertical-align: -.75mm; margin: 0 .1mm; }}
h1 {{ font-family: 'Fell'; font-weight: 400; font-size: 15.5pt; line-height: 6mm; color: {ROJO}; letter-spacing: .02em; margin-bottom: 2.6mm; }}
h2 {{ font-family: 'Fell'; font-weight: 400; font-size: 10.4pt; line-height: 4.4mm; color: {ROJO}; letter-spacing: .03em; margin: 2.8mm 0 1mm; }}
h1 + h2 {{ margin-top: 0; }}
p {{ margin-bottom: 1.7mm; }}
b, strong {{ font-weight: 700; }}
.nota {{ font-style: italic; }}
.ref {{ white-space: nowrap; }}
.formula {{ position: relative; margin: 2.4mm 2mm 3.2mm; height: 8.4mm; display: flex; align-items: center; justify-content: center;
  font-family: 'Fell'; font-size: 10.2pt; letter-spacing: .03em; color: #2a1205; }}
.formula span {{ position: relative; }}
.fondo-etiqueta {{ position: absolute; overflow: visible; }}
ol.pasos {{ list-style: none; margin: .6mm 0 1.2mm; }}
ol.pasos li {{ display: flex; gap: 1.8mm; margin-bottom: 1.3mm; }}
ol.pasos li .sello {{ margin-top: -.2mm; }}
ul.lista {{ list-style: none; margin: 0 0 1.7mm; }}
ul.lista li {{ position: relative; padding-left: 3.4mm; margin-bottom: .9mm; }}
ul.lista li::before {{ content: ''; position: absolute; left: .5mm; top: 1.25mm; width: 1.25mm; height: 1.25mm; background: {ROJO}; transform: rotate(45deg); }}
.recuadro {{ margin: 2.2mm 0 2.4mm; padding: 1.9mm 2.6mm 2.1mm; box-shadow: .5mm .7mm 0 rgba(40, 20, 5, .3); }}
.recuadro.toledo {{ background: {NARANJA}; color: #2a1205; }}
.recuadro.granada {{ background: {AZUL}; color: #0b1830; }}
.recuadro.gris {{ background: {GRIS}; color: #211e1a; }}
.recuadro .rot {{ font-family: 'Fell'; font-weight: 400; font-size: 9.4pt; letter-spacing: .03em; }}
.recuadro.toledo .rot {{ color: #5e1c06; }} .recuadro.granada .rot {{ color: #102e62; }} .recuadro.gris .rot {{ color: #3b3631; }}
.recuadro p:last-child {{ margin-bottom: 0; }}
.hab {{ display: flex; gap: 2.2mm; align-items: center; margin: 0 0 1.4mm; }}
.hab-nombre {{ font-family: 'Fell'; font-size: 14pt; line-height: 5.2mm; color: {ROJO}; letter-spacing: .02em; }}
.hab-cartas {{ font-style: italic; font-size: 8.2pt; line-height: 3.4mm; }}
.hab-resumen {{ font-weight: 700; margin-bottom: 1.5mm; }}
.sep {{ height: .25mm; background: {TINTA}; opacity: .28; margin: 3mm 0 3mm; }}
.carta {{ display: block; box-shadow: .35mm .5mm 0 rgba(40, 20, 5, .45); }}
.fig {{ display: flex; justify-content: center; align-items: flex-start; gap: 3mm; margin: 2mm 0; }}
.pie {{ font-style: italic; font-size: 8pt; line-height: 3.3mm; text-align: center; }}
.bono {{ display: flex; gap: 2.2mm; align-items: flex-start; margin: 0 0 1.9mm; }}
.bono .sello {{ margin-top: .1mm; }}
.bono p {{ margin: 0; }}
.bono .nombre {{ font-family: 'Fell'; font-size: 9.6pt; color: {ROJO}; letter-spacing: .03em; display: block; }}
.pilas {{ display: flex; justify-content: space-between; align-items: flex-start; margin-top: .6mm; padding: 0 2.5mm; }}
.jugador .quien {{ font-family: 'Fell'; font-size: 9.6pt; color: {ROJO}; text-align: center; line-height: 4mm; margin-bottom: 1.2mm; letter-spacing: .03em; }}
.jugador .quien small {{ display: block; font-family: 'Garamond'; font-style: italic; font-size: 8pt; color: {TINTA}; letter-spacing: 0; line-height: 3.3mm; }}
.cuenta {{ margin-top: 2mm; font-size: 8.2pt; line-height: 3.5mm; white-space: nowrap; }}
.cuenta div {{ display: flex; justify-content: space-between; }}
.cuenta .total {{ border-top: .25mm solid {TINTA}; margin-top: .6mm; padding-top: .5mm; font-family: 'Fell'; font-size: 9.4pt; color: {ROJO}; }}
.cuenta .total span:last-child {{ font-family: 'Garamond'; font-weight: 700; font-size: 9.6pt; }}
.abajo {{ position: absolute; left: 0; right: 0; bottom: 0; }}
.abajo.recuadro {{ margin: 0; }}
table {{ border-collapse: collapse; width: 100%; }}
td, th {{ text-align: left; vertical-align: top; padding: .55mm 0; }}
th {{ font-family: 'Fell'; font-weight: 400; color: {ROJO}; font-size: 8.6pt; letter-spacing: .03em; border-bottom: .25mm solid {TINTA}; }}
td.n, th.n {{ text-align: right; white-space: nowrap; }}
tr.suma td {{ border-top: .25mm solid {TINTA}; font-weight: 700; }}
dl dt {{ font-family: 'Fell'; color: {ROJO}; font-size: 9.2pt; letter-spacing: .03em; line-height: 3.8mm; }}
dl dd {{ margin-bottom: 1.25mm; }}
/* Portada y contraportada */
.portada {{ background: #241a3a; color: {PAPEL}; }}
.portada .arte {{ position: absolute; inset: 0; background-size: 104% auto; background-position: center 30%; }}
.portada .titulo {{ position: absolute; left: {S + 16}mm; right: {S + 16}mm; top: {S + 9}mm; height: 25mm; text-align: center; color: #2a1205; }}
.portada .titulo .nombre {{ position: relative; font-family: 'Fell'; font-size: 34pt; line-height: 15mm; letter-spacing: .12em; padding-top: 2mm; padding-left: .12em; }}
.portada .titulo .sub {{ position: relative; font-family: 'Fell'; font-size: 9.4pt; letter-spacing: .16em; color: {ROJO}; line-height: 4mm; }}
.portada .pie-portada {{ position: absolute; left: 0; right: 0; bottom: 0; height: {S + 23}mm; }}
.portada .pie-portada svg {{ position: absolute; left: 0; top: 0; width: 100%; height: 100%; }}
.portada .pie-portada .texto {{ position: absolute; left: 0; right: 0; top: 7.2mm; text-align: center; color: #2a1205; }}
.portada .pie-portada .que {{ font-family: 'Fell'; font-size: 13pt; letter-spacing: .14em; color: {ROJO}; line-height: 6mm; }}
.portada .pie-portada .datos {{ font-size: 9pt; font-style: italic; line-height: 4.4mm; }}
.hueco {{ border: .3mm dashed {TINTA}; border-radius: .6mm; opacity: .6; }}
.col-quien {{ font-family: 'Fell'; font-size: 9pt; color: {ROJO}; text-align: center; line-height: 3.8mm; letter-spacing: .03em; margin-bottom: .8mm; white-space: nowrap; }}
.cuenta-pie {{ text-align: center; font-size: 8.4pt; line-height: 3.6mm; margin-top: 1mm; white-space: nowrap; }}
.nota-papel {{ background: #fbf4dc; color: #2b2622; padding: 2mm 3mm 2.2mm; box-shadow: .5mm .7mm 0 rgba(40, 20, 5, .3); transform: rotate(-1.2deg); font-style: italic; }}
.nota-papel table td {{ padding: .35mm 0; border-bottom: .2mm solid rgba(60, 90, 140, .35); }}
.nota-papel s {{ text-decoration-thickness: .25mm; }}
.pie svg.sello {{ vertical-align: -.85mm; margin-right: .5mm; }}
.compacto ol.pasos li {{ margin-bottom: .6mm; }}
.creditos {{ font-size: 8pt; line-height: 3.4mm; }}
.creditos p {{ margin-bottom: 1mm; }}
table.indice td {{ padding: .5mm 0 .45mm; border-bottom: .2mm dotted {TINTA}; }}
.bloque-hab .lista li {{ margin-bottom: .9mm; }}
"""


def pagina(numero: int, seccion: str, cuerpo: str) -> str:
    """Página interior. Las pares (izquierda) llevan la cabecera naranja de Toledo; las impares, la azul de Granada."""
    lado = 'par' if numero % 2 == 0 else 'impar'
    color, osc = (NARANJA, NARANJA_OSC) if lado == 'par' else (AZUL, AZUL_OSC)
    return (f'<section class="pagina {lado}" data-num="{numero}">{rasgado_svg(color, osc, S + 8.6, numero)}'
            f'<div class="seccion">{html.escape(seccion)}</div><div class="caja">{cuerpo}</div>'
            f'<div class="folio">{sello_texto(str(numero), 6.6, cuerpo=5.0, seed=numero)}</div></section>')


def portada() -> str:
    W, H = ANCHO + 2 * S, S + 23
    t = PORTADA[R.IDIOMA]
    arte = ilustracion('back-art-full', (0, 0, 1, 1), ancho_px=1500)   # 111 mm a 340 ppp: de sobra para imprenta
    hoja = L.rasgado(3.4, 9, W, H)
    pie = (f'<svg viewBox="0 0 {W} {H}" preserveAspectRatio="none"><path d="{L.rasgado(1.8, 5, W, H)}" fill="{PAPEL_OSC}"/>'
           f'<path d="{hoja}" transform="translate(.4,.6)" fill="#000" opacity=".22"/><path d="{hoja}" fill="{PAPEL}"/></svg>')
    return (f'<section class="pagina portada" data-num="1"><div class="arte" style="background-image:url(\'{arte}\')"></div>'
            f'<div class="titulo">{etiqueta_svg(ANCHO - 32, 25, PAPEL)}<div class="nombre">TOGRA</div>'
            f'<div class="sub">{t["sub"]}</div></div>'
            f'<div class="pie-portada">{pie}<div class="texto"><div class="que">{t["que"]}</div>'
            f'<div class="datos">{t["datos"]}</div></div></div></section>')


def documento(paginas: list, extra_css: str = '') -> str:
    return (f'<!doctype html><html lang="{R.IDIOMA}"><head><meta charset="utf-8"><title>{PORTADA[R.IDIOMA]["titulo"]}</title>'
            f'<style>{css()}{extra_css}</style></head><body>{"".join(paginas)}</body></html>')
