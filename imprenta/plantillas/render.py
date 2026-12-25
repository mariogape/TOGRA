"""
Maqueta las cartas de TOGRA y las exporta a PNG de imprenta (300 ppp, 3 mm de sangrado).

Las ilustraciones (imprenta/ilustraciones/<clave>.jpg) no llevan texto: el marco, los puntos, los
iconos y los textos se dibujan aquí, con una única plantilla, para que todo quede siempre en el mismo
sitio en todas las cartas.

La plantilla de producción es «Lacre» (lacre.py). Con --clasico se usa la anterior, la de bandas oscuras
con marco dorado, que sigue en este archivo.

Uso:  python imprenta/plantillas/render.py [--en] [--clasico] [clave ...]
Salida: imprenta/cartas/<clave>.png  (y reverso.png, reverso-territorio.png) e imprenta/muestrario.jpg
        Con --en, la edición en inglés: imprenta/cartas-en/<clave>.png (los reversos no llevan texto: son los mismos).
"""
import html
import json
import os
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parents[1]
ILUS = RAIZ / 'ilustraciones'
SALIDA = RAIZ / 'cartas'
FUENTES = RAIZ / 'fuentes'
# Chrome o Chromium con el que se maqueta. En otro equipo, indica su ruta en la variable de entorno TOGRA_CHROME.
CHROME = os.environ.get('TOGRA_CHROME') or r'C:\Program Files\Google\Chrome\Application\chrome.exe'

DPI = 300
MM = DPI / 25.4  # píxeles por milímetro
SANGRADO = 3.0
MANO = (63.0, 88.0)  # tamaño de corte de las cartas de mano (póquer)
TERRITORIO = (70.0, 120.0)  # tamaño de corte de las cartas de territorio (tarot)

# Rótulos fijos de las cartas en cada idioma. Los nombres y los textos están en diseno.json (en inglés, en el campo «en»).
HABILIDADES = {
    'es': {'scout': 'Ojeador', 'messenger': 'Mensajero', 'lock': 'Candado', 'thief': 'Ladrón', 'flip': 'Volteador', 'exile': 'Alguacil'},
    'en': {'scout': 'Scout', 'messenger': 'Messenger', 'lock': 'Lock', 'thief': 'Thief', 'flip': 'Trickster', 'exile': 'Bailiff'},
}
ROTULOS = {'es': {'sin': 'Sin habilidad', 'territorio': 'Territorio'}, 'en': {'sin': 'No ability', 'territorio': 'Territory'}}
CIUDAD = {'toledo': 'Toledo', 'granada': 'Granada', 'neutral': 'Toledo · Granada'}

# Idioma en curso: español, salvo que se llame a usar_idioma('en').
IDIOMA = 'es'
ABILITY_LABEL = HABILIDADES['es']
ROTULO = ROTULOS['es']


def usar_idioma(idioma: str) -> None:
    """Cambia el idioma de las cartas que se maqueten a partir de aquí y la carpeta donde se guardan."""
    global IDIOMA, ABILITY_LABEL, ROTULO, SALIDA
    IDIOMA, ABILITY_LABEL, ROTULO = idioma, HABILIDADES[idioma], ROTULOS[idioma]
    SALIDA = RAIZ / ('cartas' if idioma == 'es' else f'cartas-{idioma}')


def cargar_datos() -> dict:
    """diseno.json con los nombres y los textos en el idioma en curso."""
    datos = json.loads((RAIZ / 'diseno.json').read_text(encoding='utf-8'))
    if IDIOMA != 'es':
        for c in datos['mano'] + datos['territorios']:
            c.update(c[IDIOMA])
    return datos


def png_de(clave: str) -> Path:
    """La carta maquetada en el idioma en curso. Los reversos no llevan texto: valen los de la edición en español."""
    return RAIZ / 'cartas' / f'{clave}.png' if clave.startswith('reverso') else SALIDA / f'{clave}.png'

# ───────────────────────────── Iconos (SVG propios, viewBox 24) ─────────────────────────────
ICONO = {
    'scout': '<path d="M2 12s3.8-6.6 10-6.6S22 12 22 12s-3.8 6.6-10 6.6S2 12 2 12z"/><circle cx="12" cy="12" r="3.3" fill="currentColor"/>',
    'messenger': '<path d="M3 6.5h18v11.5H3z"/><path d="M3 6.5l9 6.5 9-6.5"/><circle cx="12" cy="15.6" r="2.1" fill="currentColor"/>',
    'lock': '<rect x="5" y="10.5" width="14" height="10.5" rx="1.8"/><path d="M8 10.5V7.6a4 4 0 0 1 8 0v2.9"/><circle cx="12" cy="15" r="1.4" fill="currentColor"/><path d="M12 15.5v2.6"/>',
    'thief': '<path d="M8 9.5c-3 3-3.4 8.4-.6 11h9.2c2.8-2.6 2.4-8-.6-11z"/><path d="M8.5 9.5L7 5.6h10l-1.5 3.9"/><path d="M3 22L21 2" stroke-dasharray="2.2 1.6"/>',
    'flip': '<rect x="3.5" y="4" width="9" height="13" rx="1.2"/><rect x="11.5" y="9" width="9" height="12.5" rx="1.2" fill="currentColor" fill-opacity=".35"/><path d="M15 3.2c3 .4 5 2.6 5 5.2"/><path d="M18 7.2l2 1.6 1.4-2.2"/>',
    'exile': '<path d="M4 3h9v18H4z"/><circle cx="10.6" cy="12.4" r=".9" fill="currentColor"/><path d="M11 12h10.5"/><path d="M17.5 8l4 4-4 4"/>',
}
# Emblemas dentro de los puntos: castillo (Toledo), granada (Granada) y estrella de ocho puntas (flexible).
EMBLEMA = {
    'toledo': '<path d="M5 20.5V10h2.2V7.6h2.2V10h1.6V7.6h2v2.4h1.6V7.6h2.2V10H19v10.5zM10.5 20.5v-4.2a1.5 1.5 0 0 1 3 0v4.2z" fill="currentColor" fill-rule="evenodd"/>',
    'granada': '<circle cx="12" cy="14.3" r="6.2" fill="currentColor"/><path d="M8.6 8.9l.8-3.6 1.9 2 0.7-2.6 0.7 2.6 1.9-2 .8 3.6z" fill="currentColor"/>',
    'flex': '<path d="M12 3.2l2.4 3.6 4.2-.9-.9 4.2 3.6 2.4-3.6 2.4.9 4.2-4.2-.9L12 21.8l-2.4-3.6-4.2.9.9-4.2L2.7 12.5l3.6-2.4-.9-4.2 4.2.9z" fill="currentColor"/>',
}


def font_css() -> str:
    url = lambda f: (FUENTES / f).as_uri()
    return f"""
    @font-face {{ font-family: 'Cinzel'; src: url('{url('Cinzel.ttf')}'); font-weight: 400 900; }}
    @font-face {{ font-family: 'Garamond'; src: url('{url('EBGaramond.ttf')}'); font-weight: 400 800; }}
    @font-face {{ font-family: 'Garamond'; src: url('{url('EBGaramond-Italic.ttf')}'); font-style: italic; font-weight: 400 800; }}
    """


def svg(inner: str, cls: str) -> str:
    return f'<svg class="{cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">{inner}</svg>'


def pip(kind: str) -> str:
    """Un punto de influencia: kind = toledo | granada | flex."""
    return f'<div class="pip pip-{kind}">{svg(EMBLEMA[kind], "emblem")}</div>'


def pips_html(p: dict) -> str:
    # Orden fijo: naranjas, azules y grises, siempre desde el primer hueco.
    kinds = ['toledo'] * p['orange'] + ['granada'] * p['blue'] + ['flex'] * p['flex']
    return ''.join(f'<div class="slot s{i}">{pip(k)}</div>' for i, k in enumerate(kinds))


def tono(p: dict) -> str:
    """Color de la cabecera según los puntos de la carta."""
    if p['orange'] and p['blue']:
        return 'mixed'
    if p['orange']:
        return 'toledo'
    if p['blue']:
        return 'granada'
    return 'flex'


BASE_CSS = """
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: var(--w); height: var(--h); overflow: hidden; background: #000; }
.card { position: relative; width: var(--w); height: var(--h); overflow: hidden; font-family: 'Garamond', serif; color: #f6ecd6; }
.art { position: absolute; inset: 0; background-size: cover; background-position: center; }
/* Las medidas se dan respecto al corte; --b es el sangrado. */
.band { position: absolute; left: 0; right: 0; }
.band.top, .band.foot { background-blend-mode: soft-light, normal; }
.band.top::after, .band.foot::after { content: ''; position: absolute; inset: 0; opacity: .13; pointer-events: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40' viewBox='0 0 40 40'%3E%3Cg fill='none' stroke='%23f0cf78' stroke-width='1.2'%3E%3Cpath d='M20 4l4.7 11.3L36 20l-11.3 4.7L20 36l-4.7-11.3L4 20l11.3-4.7z'/%3E%3Crect x='11' y='11' width='18' height='18' transform='rotate(45 20 20)'/%3E%3C/g%3E%3C/svg%3E");
  background-size: 7mm 7mm; }
.tone-toledo { --c1: #6e2a10; --c2: #a54a1c; }
.tone-granada { --c1: #0f2347; --c2: #1f5490; }
.tone-mixed { --c1: #6e2a10; --c2: #1f5490; }
.tone-flex { --c1: #2f2b27; --c2: #5b544b; }
.pip { position: absolute; inset: 0; border-radius: 50%; border: .55mm solid #f0cf78;
  box-shadow: 0 .35mm .6mm rgba(0,0,0,.55), inset 0 -.6mm 1mm rgba(0,0,0,.35); display: grid; place-items: center; }
.pip .emblem { width: 70%; height: 70%; stroke: none; }
.pip-toledo { background: radial-gradient(circle at 35% 30%, #ffc27a 0, #f08a2c 38%, #b24b0c 78%, #7a2e06 100%); color: #5a1f05; }
.pip-granada { background: radial-gradient(circle at 35% 30%, #a7dcff 0, #3d8fe0 38%, #17509a 78%, #0b2c5c 100%); color: #e9f4ff; }
.pip-flex { background: radial-gradient(circle at 35% 30%, #ffffff 0, #c9cbce 38%, #868a90 78%, #4d5056 100%); color: #3c3f44; }
.frame { position: absolute; border: .35mm solid #e6c16a; border-radius: 2.6mm; box-shadow: 0 0 0 .25mm rgba(0,0,0,.35); pointer-events: none; }
.name { font-family: 'Cinzel', serif; font-weight: 700; text-align: center; letter-spacing: .04em; text-transform: uppercase;
  text-shadow: 0 .3mm .5mm rgba(0,0,0,.6); white-space: nowrap; }
.rule { position: absolute; height: .3mm; background: linear-gradient(90deg, transparent, #e6c16a 12%, #e6c16a 88%, transparent); }
.diamond { position: absolute; width: 1.6mm; height: 1.6mm; background: #e6c16a; transform: rotate(45deg); }
"""


def hand_html(card: dict, p: dict) -> str:
    w, h = MANO
    b = SANGRADO
    art = (ILUS / f"{card['key']}.jpg").as_uri()
    ab = p.get('ability')
    tone = tono(p)
    top_h = 20.5  # alto de la cabecera desde el corte
    foot_y = 69.5  # donde empieza el pie
    if ab:
        foot = f"""<div class="label">{ABILITY_LABEL[ab]}</div><p class="text">{html.escape(card['text'])}</p>"""
    else:
        foot = f"""<div class="label">{CIUDAD[card['city']]}</div><p class="text flavor">{html.escape(card.get('flavor', ''))}</p>"""
    medal = f'<div class="medal">{svg(ICONO[ab], "icon")}</div>' if ab else ''
    css = BASE_CSS + f"""
    :root {{ --w: {w + 2 * b}mm; --h: {h + 2 * b}mm; }}
    .top {{ top: 0; height: {b + top_h}mm; background: linear-gradient(180deg, var(--c1), var(--c2)); opacity: .96;
      box-shadow: 0 .6mm 1.4mm rgba(0,0,0,.45); }}
    .top .rule {{ left: {b + 3}mm; right: {b + 3}mm; bottom: 0; }}
    .top .diamond {{ left: calc(50% - .8mm); bottom: -.65mm; }}
    .slot {{ position: absolute; top: {b + 3.6}mm; width: 9.4mm; height: 9.4mm; }}
    .s0 {{ left: {b + 4.2}mm; }} .s1 {{ left: {b + 14.4}mm; }} .s2 {{ left: {b + 24.6}mm; }}
    .medal {{ position: absolute; top: {b + 3.1}mm; left: {b + w - 4.2 - 10.4}mm; width: 10.4mm; height: 10.4mm; border-radius: 50%;
      background: radial-gradient(circle at 40% 35%, #3a2a1a, #120c06); border: .55mm solid #f0cf78; display: grid; place-items: center;
      color: #f6d98a; box-shadow: 0 .35mm .6mm rgba(0,0,0,.55); }}
    .medal .icon {{ width: 66%; height: 66%; }}
    .name {{ position: absolute; left: {b + 3.5}mm; right: {b + 3.5}mm; top: {b + 14.1}mm; font-size: 3.15mm; line-height: 4.6mm; }}
    .foot {{ top: {b + foot_y}mm; bottom: 0; background: linear-gradient(0deg, #120c06 0, #1d140b 70%, rgba(29,20,11,.94) 100%);
      box-shadow: 0 -.6mm 1.4mm rgba(0,0,0,.45); text-align: center; padding: 1.7mm {b + 4.6}mm 0; }}
    .foot .rule {{ left: {b + 3}mm; right: {b + 3}mm; top: 0; }}
    .foot .diamond {{ left: calc(50% - .8mm); top: -.65mm; }}
    .label {{ font-family: 'Cinzel', serif; font-weight: 700; font-size: 2.05mm; letter-spacing: .16em; color: #f0cf78; text-transform: uppercase; }}
    .text {{ font-size: 2.72mm; line-height: 3.15mm; margin-top: .9mm; color: #f6ecd6; }}
    .flavor {{ font-style: italic; color: #e9dcc0; }}
    .frame {{ left: {b + 2.3}mm; top: {b + 2.3}mm; width: {w - 4.6}mm; height: {h - 4.6}mm; }}
    """
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{font_css()}{css}</style></head><body>
    <div class="card tone-{tone}">
      <div class="art" style="background-image:url('{art}')"></div>
      <div class="band top"><div class="rule"></div><div class="diamond"></div></div>
      {pips_html(p)}
      {medal}
      <div class="name" id="fit">{html.escape(card['name'])}</div>
      <div class="band foot"><div class="rule"></div><div class="diamond"></div>{foot}</div>
      <div class="frame"></div>
    </div>{FIT_JS}</body></html>"""


def back_html() -> str:
    """Reverso de las cartas de mano: el punto gris (boca abajo vale 1 flexible) en el mismo sitio que el primer punto."""
    w, h = MANO
    b = SANGRADO
    art = (ILUS / 'back-art.jpg').as_uri()
    css = BASE_CSS + f"""
    :root {{ --w: {w + 2 * b}mm; --h: {h + 2 * b}mm; }}
    .card {{ background: #120c06; }}
    .art {{ inset: {b + 20.5}mm 0 0 0; background-size: cover; }}
    .top {{ top: 0; height: {b + 20.5}mm; background: linear-gradient(180deg, var(--c1), var(--c2)); box-shadow: 0 .6mm 1.4mm rgba(0,0,0,.45); }}
    .top .rule {{ left: {b + 3}mm; right: {b + 3}mm; bottom: 0; }}
    .top .diamond {{ left: calc(50% - .8mm); bottom: -.65mm; }}
    .slot {{ position: absolute; top: {b + 3.6}mm; width: 9.4mm; height: 9.4mm; }}
    .s0 {{ left: {b + 4.2}mm; }}
    .hint {{ position: absolute; left: {b + 15.5}mm; top: {b + 4.1}mm; font-family: 'Cinzel', serif; font-weight: 700; font-size: 2.2mm; line-height: 2.9mm;
      letter-spacing: .1em; color: #e9dcc0; text-transform: uppercase; }}
    .name {{ position: absolute; left: {b + 3.5}mm; right: {b + 3.5}mm; top: {b + 14.1}mm; font-size: 3.15mm; line-height: 4.6mm; }}
    .frame {{ left: {b + 2.3}mm; top: {b + 2.3}mm; width: {w - 4.6}mm; height: {h - 4.6}mm; }}
    """
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{font_css()}{css}</style></head><body>
    <div class="card tone-flex">
      <div class="art" style="background-image:url('{art}')"></div>
      <div class="band top"><div class="rule"></div><div class="diamond"></div></div>
      <div class="slot s0">{pip('flex')}</div>
      <div class="hint">Boca abajo<br>vale un punto</div>
      <div class="name">Toledo y Granada</div>
      <div class="frame"></div>
    </div></body></html>"""


def corner_marks(w: float, h: float, b: float, inset: float, arm: float) -> str:
    """Marcas de esquina del territorio: ahí se colocan las pilas de cartas de cada jugador."""
    out = []
    for vy in ('top', 'bottom'):
        for vx in ('left', 'right'):
            out.append(f'<div class="corner c{vy[0]} c{vx[0]}" style="{vy}:{b + inset}mm;{vx}:{b + inset}mm"><div class="slotmark"></div></div>')
    return ''.join(out)


def territory_html(t: dict) -> str:
    w, h = TERRITORIO
    b = SANGRADO
    art = (ILUS / f"{t['key']}.jpg").as_uri()
    tone = t['city']
    inset, arm = 3.0, 15.0
    css = BASE_CSS + f"""
    :root {{ --w: {w + 2 * b}mm; --h: {h + 2 * b}mm; }}
    .top {{ top: 0; height: {b + 17}mm; background: linear-gradient(180deg, var(--c1), var(--c2)); opacity: .96; box-shadow: 0 .6mm 1.4mm rgba(0,0,0,.45); }}
    .top .rule {{ left: {b + 3}mm; right: {b + 3}mm; bottom: 0; }}
    .top .diamond {{ left: calc(50% - .8mm); bottom: -.65mm; }}
    .name {{ position: absolute; left: {b + 13.2}mm; right: {b + 13.2}mm; top: {b + 3.6}mm; font-size: 3.9mm; line-height: 5.6mm; letter-spacing: .02em; }}
    .city {{ position: absolute; left: {b + 13.2}mm; right: {b + 13.2}mm; top: {b + 10.4}mm; text-align: center; font-family: 'Cinzel', serif; font-weight: 700;
      font-size: 2mm; letter-spacing: .16em; color: #f0cf78; text-transform: uppercase; white-space: nowrap; }}
    .foot {{ top: {b + h - 18}mm; bottom: 0; background: linear-gradient(0deg, #120c06 0, #1d140b 70%, rgba(29,20,11,.94) 100%);
      box-shadow: 0 -.6mm 1.4mm rgba(0,0,0,.45); text-align: center; padding: 3.4mm {b + 18.5}mm 0; }}
    .foot .rule {{ left: {b + 3}mm; right: {b + 3}mm; top: 0; }}
    .foot .diamond {{ left: calc(50% - .8mm); top: -.65mm; }}
    .blurb {{ font-style: italic; font-size: 2.6mm; line-height: 3.15mm; color: #e9dcc0; }}
    .frame {{ left: {b + 2.3}mm; top: {b + 2.3}mm; width: {w - 4.6}mm; height: {h - 4.6}mm; }}
    /* Esquinas: escuadra dorada y la silueta de una carta, para colocar ahí cada pila. */
    .corner {{ position: absolute; width: {arm}mm; height: {arm}mm; }}
    .corner::before, .corner::after {{ content: ''; position: absolute; background: #f0cf78; box-shadow: 0 0 .5mm rgba(0,0,0,.7); }}
    .corner.ct::before {{ top: 0; height: .7mm; width: 100%; }}
    .corner.cb::before {{ bottom: 0; height: .7mm; width: 100%; }}
    .corner.cl::after {{ left: 0; width: .7mm; height: 100%; }}
    .corner.cr::after {{ right: 0; width: .7mm; height: 100%; }}
    .corner.ct.cl::before, .corner.cb.cl::before {{ left: 0; }}
    .corner.ct.cr::before, .corner.cb.cr::before {{ right: 0; }}
    .corner.ct.cl::after, .corner.ct.cr::after {{ top: 0; }}
    .corner.cb.cl::after, .corner.cb.cr::after {{ bottom: 0; }}
    .slotmark {{ position: absolute; width: 7.2mm; height: 10mm; border: .45mm dashed #f0cf78; border-radius: 1mm; background: rgba(18,12,6,.55); }}
    .corner.ct .slotmark {{ top: 2mm; }} .corner.cb .slotmark {{ bottom: 2mm; }}
    .corner.cl .slotmark {{ left: 2mm; }} .corner.cr .slotmark {{ right: 2mm; }}
    """
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{font_css()}{css}</style></head><body>
    <div class="card tone-{tone}">
      <div class="art" style="background-image:url('{art}')"></div>
      <div class="band top"><div class="rule"></div><div class="diamond"></div></div>
      <div class="name" id="fit">{html.escape(t['name'])}</div>
      <div class="city">{CIUDAD[t['city']]} · Territorio</div>
      <div class="band foot"><div class="rule"></div><div class="diamond"></div><p class="blurb">{html.escape(t['blurb'])}</p></div>
      {corner_marks(w, h, b, inset, arm)}
      <div class="frame"></div>
    </div>{FIT_JS}</body></html>"""


def territory_back_html() -> str:
    w, h = TERRITORIO
    b = SANGRADO
    art = (ILUS / 'territory-back-art.jpg').as_uri()
    css = BASE_CSS + f"""
    :root {{ --w: {w + 2 * b}mm; --h: {h + 2 * b}mm; }}
    .card {{ background: #120c06; }}
    .name {{ position: absolute; left: 0; right: 0; top: {b + h - 14}mm; font-size: 4.4mm; line-height: 6mm; }}
    .frame {{ left: {b + 2.3}mm; top: {b + 2.3}mm; width: {w - 4.6}mm; height: {h - 4.6}mm; }}
    """
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{font_css()}{css}</style></head><body>
    <div class="card">
      <div class="art" style="background-image:url('{art}')"></div>
      <div class="name">Territorio</div>
      <div class="frame"></div>
    </div></body></html>"""


# Encoge el nombre hasta que quepa en su caja (los nombres largos no se salen ni se cortan).
FIT_JS = """<script>
const el = document.getElementById('fit');
function fit() { if (!el) return; el.style.whiteSpace = 'nowrap'; let s = parseFloat(getComputedStyle(el).fontSize); while (el.scrollWidth > el.clientWidth && s > 6) { s -= .25; el.style.fontSize = s + 'px'; } }
document.fonts.ready.then(fit);
</script>"""


def render(html_text: str, size_mm: tuple, out: Path) -> None:
    w, h = (size_mm[0] + 2 * SANGRADO, size_mm[1] + 2 * SANGRADO)
    px_w, px_h = round(w * MM), round(h * MM)
    scale = DPI / 96
    css_w, css_h = int(w / 25.4 * 96) + 2, int(h / 25.4 * 96) + 2
    with tempfile.NamedTemporaryFile('w', suffix='.html', delete=False, encoding='utf-8', dir=RAIZ / 'plantillas') as f:
        f.write(html_text)
        page = Path(f.name)
    shot = out.with_suffix('.tmp.png')
    try:
        subprocess.run([
            CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
            f'--force-device-scale-factor={scale}', f'--window-size={css_w},{css_h}', '--virtual-time-budget=4000',
            f'--screenshot={shot}', page.as_uri(),
        ], check=True, capture_output=True, timeout=120)
        im = Image.open(shot).convert('RGB').crop((0, 0, px_w, px_h))
        im.save(out, dpi=(DPI, DPI))
    finally:
        page.unlink(missing_ok=True)
        shot.unlink(missing_ok=True)


def en_tirada(key: str) -> bool:
    """Las cartas con 0 copias en copias.json se quedan fuera (de la maqueta, el muestrario y la tirada)."""
    copias = json.loads((RAIZ / 'plantillas' / 'copias.json').read_text(encoding='utf-8'))
    return copias.get(key, 1) > 0


def muestrario() -> Path:
    """Todas las cartas de un vistazo: las de mano, los territorios y los dos reversos."""
    datos = json.loads((RAIZ / 'diseno.json').read_text(encoding='utf-8'))
    mano = [c['key'] for c in datos['mano'] if en_tirada(c['key'])]
    filas = [mano[i:i + 10] for i in range(0, len(mano), 10)]
    filas.append([t['key'] for t in datos['territorios']] + ['reverso', 'reverso-territorio'])
    alto, pad = 520, 16
    imgs = [[Image.open(SALIDA / f'{k}.png').convert('RGB') for k in fila] for fila in filas]
    imgs = [[im.resize((round(im.width * alto / im.height), alto), Image.LANCZOS) for im in fila] for fila in imgs]
    ancho = max(sum(im.width for im in fila) + pad * (len(fila) + 1) for fila in imgs)
    hoja = Image.new('RGB', (ancho, len(imgs) * (alto + pad) + pad), (34, 30, 26))
    for r, fila in enumerate(imgs):
        x = (ancho - sum(im.width for im in fila) - pad * (len(fila) - 1)) // 2
        for im in fila:
            hoja.paste(im, (x, pad + r * (alto + pad)))
            x += im.width + pad
    out = RAIZ / 'muestrario.jpg'
    hoja.save(out, quality=88)
    return out


def main(args: list) -> None:
    clasico = '--clasico' in args
    if '--en' in args:
        assert not clasico, 'La plantilla clásica solo está en español.'
        usar_idioma('en')
    keys = [a for a in args if not a.startswith('--')]
    if clasico:
        mano, terr, rev, rev_t = hand_html, territory_html, back_html, territory_back_html
    else:
        import lacre
        mano, terr, rev, rev_t = lacre.hand_html, lacre.territory_html, lacre.back_html, lacre.territory_back_html
    datos = cargar_datos()
    puntos = json.loads((RAIZ / 'plantillas' / 'puntos.json').read_text(encoding='utf-8'))
    SALIDA.mkdir(exist_ok=True)
    trabajos = []
    for c in datos['mano']:
        if en_tirada(c['key']):
            trabajos.append((c['key'], lambda c=c: mano(c, puntos[c['key']]), MANO))
    for t in datos['territorios']:
        trabajos.append((t['key'], lambda t=t: terr(t), TERRITORIO))
    if IDIOMA == 'es':
        trabajos.append(('reverso', rev, MANO))
        trabajos.append(('reverso-territorio', rev_t, TERRITORIO))
    pendientes = []
    for key, build, size in trabajos:
        if keys and key not in keys:
            continue
        art = 'back-art' if key == 'reverso' else 'territory-back-art' if key == 'reverso-territorio' else key
        if not clasico and key.startswith('reverso'):
            art += '-full'  # reversos.py
        if not (ILUS / f'{art}.jpg').exists():
            print(f'-- {key}: falta la ilustración {art}.jpg')
            continue
        pendientes.append((key, build(), size))
    # Cada carta es una ventana de Chrome: de cuatro en cuatro, para no cargar el equipo.
    with ThreadPoolExecutor(4) as hilos:
        for key in hilos.map(lambda t: (render(t[1], t[2], SALIDA / f'{t[0]}.png'), t[0])[1], pendientes):
            print(f'ok {key}')
    print(f'{len(pendientes)} cartas maquetadas en {SALIDA}')
    if not keys and IDIOMA == 'es':
        print('muestrario:', muestrario())


if __name__ == '__main__':
    # Se entra por el módulo importado, que es el que usa lacre.py: así los dos comparten el idioma en curso.
    import render
    render.main(sys.argv[1:])
