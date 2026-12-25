"""
Maqueta el reglamento de TOGRA: cuadernillo A6 (105 × 148 mm) grapado, con la línea gráfica de las cartas.
Hay dos ediciones con las mismas páginas: en español y en inglés.

El texto está en contenido.py y contenido_en.py, las figuras en figuras.py y las piezas de maqueta en maqueta.py.
Cada página es HTML; Chrome la pasa a PDF con el texto en vectores.

Uso:
    python imprenta/reglamento/reglamento.py [es | en]    # comprueba la maqueta y genera los PDF y las páginas de la
                                                          # aplicación; sin idioma, las dos ediciones
    python imprenta/reglamento/reglamento.py revisar      # además, una imagen por página en _revision/<idioma>/
    python imprenta/reglamento/reglamento.py medir        # solo comprueba la maqueta; se puede juntar con «revisar»

Salida, en imprenta/reglamento/pdf/ (en inglés, TOGRA-rulebook-print, -screen y -booklet-A4):
    TOGRA-reglamento-imprenta.pdf        páginas sueltas con 3 mm de sangrado, para una imprenta
    TOGRA-reglamento-pantalla.pdf        páginas al tamaño de corte, para leer en pantalla
    TOGRA-reglamento-cuadernillo-A4.pdf  impuesto para imprimir en casa en A4 a doble cara

Salida para la aplicación, que enseña el reglamento página a página (src/ui/Rulebook.tsx):
    public/reglas/<idioma>/NN.webp       una imagen por página
    src/ui/rulebook.json                 el índice y dónde están los enlaces de cada página

Las figuras usan las cartas maquetadas: antes hay que tener imprenta/cartas/ y, para el inglés, imprenta/cartas-en/
(python imprenta/plantillas/render.py --en).

Necesita Chrome o Chromium (variable de entorno TOGRA_CHROME si no está en la ruta habitual) y los paquetes
de imprenta/requirements.txt.
"""
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pymupdf
from playwright.sync_api import sync_playwright

import contenido
import contenido_en
import maqueta as M
from PIL import Image

AQUI = Path(__file__).resolve().parent
SALIDA = AQUI / 'pdf'
REVISION = AQUI / '_revision'
PAGINAS_APP = AQUI.parents[1] / 'public' / 'reglas'
DATOS_APP = AQUI.parents[1] / 'src' / 'ui' / 'rulebook.json'
ANCHO_APP = 900  # píxeles de cada página en la aplicación
K = 72 / 25.4  # puntos por milímetro
PX = 96 / 25.4  # píxeles CSS por milímetro
CUERPO_MINIMO = 8.0  # puntos

# Mide cada página: lo que sobra por abajo, lo que se sale por los lados y el cuerpo de letra más pequeño.
MEDIR = """() => [...document.querySelectorAll('.pagina')].map(s => {
  const c = s.querySelector('.caja');
  if (!c) return {num: +s.dataset.num};
  const rc = c.getBoundingClientRect();
  const abajo = c.querySelector(':scope > .abajo');
  const limite = abajo ? abajo.getBoundingClientRect().top : rc.bottom;
  let fondo = rc.top, izq = rc.left, der = rc.right, cuerpo = 99;
  c.querySelectorAll('*').forEach(e => {
    if (abajo && (e === abajo || abajo.contains(e))) return;
    if (e.parentElement.classList.contains('recorte') || e.closest('svg') !== null && e.tagName !== 'svg') return;
    const r = e.getBoundingClientRect();
    if (!r.width && !r.height) return;
    fondo = Math.max(fondo, r.bottom); izq = Math.min(izq, r.left); der = Math.max(der, r.right);
  });
  const w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const t = w.currentNode;
    if (!t.textContent.trim() || t.parentElement.closest('svg')) continue;
    cuerpo = Math.min(cuerpo, parseFloat(getComputedStyle(t.parentElement).fontSize));
  }
  return {num: +s.dataset.num, libre: limite - fondo, izq: rc.left - izq, der: der - rc.right, cuerpo: cuerpo * .75};
})"""


# Enlaces de cada página (las filas del índice y las referencias «pág. N») en fracciones de la página al corte.
ENLACES = """([ancho, alto, sangrado]) => [...document.querySelectorAll('[data-a]')].map(e => {
  const s = e.closest('.pagina'), p = s.getBoundingClientRect(), r = e.getBoundingClientRect();
  const f = v => Math.round(v * 10000) / 10000;
  return {page: +s.dataset.num, to: +e.dataset.a,
          box: [f((r.left - p.left - sangrado) / ancho), f((r.top - p.top - sangrado) / alto), f(r.width / ancho), f(r.height / alto)]};
})"""

EDICIONES = {
    'es': {
        'contenido': contenido, 'ref': 'pág.&nbsp;{}',
        'pdf': {'imprenta': 'TOGRA-reglamento-imprenta', 'pantalla': 'TOGRA-reglamento-pantalla', 'cuadernillo': 'TOGRA-reglamento-cuadernillo-A4'},
        'titulo': {'imprenta': 'TOGRA · Reglamento (imprenta, con sangrado)', 'pantalla': 'TOGRA · Reglamento',
                   'cuadernillo': 'TOGRA · Reglamento (cuadernillo para imprimir en A4 a doble cara)'},
        'asunto': 'Reglamento del juego de cartas TOGRA (Toledo y Granada)',
        'montaje': [
            'Cómo montar el reglamento',
            '1. Imprime las hojas del reglamento (las páginas 1 a {hojas} de este PDF) en A4, a doble cara, a tamaño real (100 %, sin '
            '«ajustar a la página») y volteando por el borde largo. Si tu impresora no imprime a doble cara, imprime primero las páginas '
            'impares (1, 3, 5…), vuelve a meter las hojas e imprime las pares (2, 4, 6…). Esta hoja de instrucciones no hace falta imprimirla.',
            '2. Corta cada hoja por la mitad, por las marcas de los lados: de cada A4 salen dos medias hojas apaisadas.',
            '3. Cada media hoja lleva cuatro páginas del reglamento. Pon sobre la mesa la media hoja de la portada, con la portada boca '
            'abajo: quedan a la vista las páginas 2 y {a0}. Coloca encima la media hoja que deja a la vista las páginas 4 y {a1}; encima, '
            'la de las páginas 6 y {a2}, y así hasta la última, que deja a la vista las páginas {ultima_a} y {ultima_b}.',
            '4. Dobla el taco por la mitad, con la portada por fuera, y comprueba que las páginas van seguidas.',
            '5. Grapa en el lomo, con dos grapas.',
            'Las impresoras de casa dejan un margen blanco de unos milímetros en el borde del papel: es normal y no corta ningún texto.',
        ],
    },
    'en': {
        'contenido': contenido_en, 'ref': 'p.&nbsp;{}',
        'pdf': {'imprenta': 'TOGRA-rulebook-print', 'pantalla': 'TOGRA-rulebook-screen', 'cuadernillo': 'TOGRA-rulebook-booklet-A4'},
        'titulo': {'imprenta': 'TOGRA · Rulebook (for print, with bleed)', 'pantalla': 'TOGRA · Rulebook',
                   'cuadernillo': 'TOGRA · Rulebook (booklet to print double-sided on A4)'},
        'asunto': 'Rulebook of the TOGRA card game (Toledo and Granada)',
        'montaje': [
            'How to put the rulebook together',
            '1. Print the rulebook sheets (pages 1 to {hojas} of this PDF) on A4 paper, double-sided, at actual size (100%, not "fit to '
            'page"), flipping on the long edge. If your printer can\'t print double-sided, print the odd pages first (1, 3, 5...), put the '
            'sheets back in and print the even ones (2, 4, 6...). You don\'t need to print this page of instructions.',
            '2. Cut each sheet in half along the marks at the sides: each A4 sheet gives you two landscape half sheets.',
            '3. Each half sheet holds four pages of the rulebook. Put the half sheet with the cover on the table, cover face down: you can '
            'see pages 2 and {a0}. On top of it, place the half sheet that shows pages 4 and {a1}; on top of that, the one that shows '
            'pages 6 and {a2}, and so on until the last one, which shows pages {ultima_a} and {ultima_b}.',
            '4. Fold the stack in half, with the cover on the outside, and check that the pages follow in order.',
            '5. Staple it along the fold, with two staples.',
            'Home printers leave a white margin of a few millimeters around the paper: this is normal and does not cut off any text.',
        ],
    },
}


def componer(ed: dict) -> tuple:
    """El HTML de una edición entera y su índice. La portada es la página 1."""
    entradas = ed['contenido'].PAGINAS
    assert [e[0] for e in entradas] == [e[0] for e in contenido.PAGINAS], 'las dos ediciones llevan las mismas páginas, en el mismo orden'
    numero = {ident: i + 2 for i, (ident, *_resto) in enumerate(entradas)}
    indice = [(titulo, numero[ident]) for ident, _s, titulo, _f in entradas if titulo]

    def r(ident: str) -> str:
        return f'<span class="ref" data-a="{numero[ident]}">{ed["ref"].format(numero[ident])}</span>'

    paginas = [M.portada()]
    for ident, seccion, _titulo, f in entradas:
        paginas.append(M.pagina(numero[ident], seccion, f(r, indice)))
    assert len(paginas) % 4 == 0, f'{len(paginas)} páginas: un cuadernillo grapado necesita un múltiplo de 4'
    return M.documento(paginas), indice


def maquetar(codigo: str, idioma: str, destino: Path) -> tuple:
    """Pasa el HTML a PDF con sangrado y devuelve las medidas de cada página y sus enlaces."""
    pagina_html = M.CACHE / f'reglamento-{idioma}.html'
    pagina_html.write_text(codigo, encoding='utf-8')
    with sync_playwright() as p:
        chrome = Path(M.R.CHROME)
        nav = p.chromium.launch(executable_path=str(chrome), headless=True) if chrome.exists() else p.chromium.launch(channel='chrome', headless=True)
        pg = nav.new_page()
        pg.goto(pagina_html.as_uri())
        pg.wait_for_load_state('networkidle')
        pg.evaluate('() => document.fonts.ready.then(() => true)')
        medidas = pg.evaluate(MEDIR)
        enlaces = pg.evaluate(ENLACES, [M.ANCHO * PX, M.ALTO * PX, M.S * PX])
        pg.pdf(path=str(destino), prefer_css_page_size=True, print_background=True)
        nav.close()
    return medidas, enlaces


def comprobar(medidas: list) -> bool:
    """Ninguna página puede desbordar su caja ni usar letra menor de 8 puntos."""
    bien = True
    for m in medidas:
        if 'libre' not in m:
            continue
        fallos = []
        if m['libre'] < -.5:
            fallos.append(f'desborda {-m["libre"] / PX:.1f} mm por abajo')
        if m['izq'] > .5 or m['der'] > .5:
            fallos.append(f'se sale {max(m["izq"], m["der"]) / PX:.1f} mm por un lado')
        if m['cuerpo'] < CUERPO_MINIMO - .01:
            fallos.append(f'letra de {m["cuerpo"]:.1f} pt')
        bien = bien and not fallos
        print(f'  pág. {m["num"]:>2}  libre {m["libre"] / PX:5.1f} mm  letra mínima {m["cuerpo"]:.1f} pt' + ('   ← ' + '; '.join(fallos) if fallos else ''))
    return bien


def corte(pagina) -> pymupdf.Rect:
    """La página sin el sangrado."""
    r, s = pagina.rect, M.S * K
    return pymupdf.Rect(r.x0 + s, r.y0 + s, r.x1 - s, r.y1 - s)


def guardar(doc, ed: dict, tipo: str) -> None:
    """Guarda uno de los tres PDF de una edición: imprenta, pantalla o cuadernillo."""
    doc.set_metadata({'title': ed['titulo'][tipo], 'author': 'TOGRA', 'subject': ed['asunto']})
    destino = SALIDA / f'{ed["pdf"][tipo]}.pdf'
    doc.save(destino, garbage=4, deflate=True)
    print(f'  {destino.name}  {destino.stat().st_size / 1e6:.1f} MB')


def para_imprenta(bruto: Path, ed: dict) -> None:
    """Páginas sueltas con sangrado y con la caja de corte marcada en el PDF."""
    doc = pymupdf.open(bruto)
    for pagina in doc:
        pagina.set_trimbox(corte(pagina))
        pagina.set_bleedbox(pagina.rect)
    guardar(doc, ed, 'imprenta')


def para_pantalla(bruto: Path, ed: dict) -> None:
    """Páginas al tamaño de corte. Se abre a doble página, con la portada sola."""
    src, doc = pymupdf.open(bruto), pymupdf.open()
    for i, pagina in enumerate(src):
        nueva = doc.new_page(width=M.ANCHO * K, height=M.ALTO * K)
        nueva.show_pdf_page(nueva.rect, src, i, clip=corte(pagina))
    doc.set_pagelayout('TwoPageRight')
    guardar(doc, ed, 'pantalla')


def cuadernillo(bruto: Path, ed: dict) -> None:
    """Imposición para grapar: cada A4 lleva, por cara, dos medias hojas apaisadas con dos páginas A6 cada una."""
    src, doc = pymupdf.open(bruto), pymupdf.open()
    n = len(src)
    # Media hoja h (0 = la de fuera): anverso (izquierda, derecha) y reverso (izquierda, derecha), en índices de página.
    medias = [((n - 1 - 2 * h, 2 * h), (2 * h + 1, n - 2 - 2 * h)) for h in range(n // 4)]
    a4w, a4h = 210 * K, 297 * K
    gris = (.45, .45, .45)
    for i in range(0, len(medias), 2):
        for cara in (0, 1):
            hoja = doc.new_page(width=a4w, height=a4h)
            for fila in (0, 1):
                if i + fila >= len(medias):
                    continue
                y0 = fila * a4h / 2 + (a4h / 2 - M.ALTO * K) / 2
                for col, idx in enumerate(medias[i + fila][cara]):
                    rect = pymupdf.Rect(col * M.ANCHO * K, y0, (col + 1) * M.ANCHO * K, y0 + M.ALTO * K)
                    hoja.show_pdf_page(rect, src, idx, clip=corte(src[idx]))
            # Marcas de corte en los lados, por donde se parte la hoja en dos.
            for x0, x1 in ((0, 7 * K), (a4w - 7 * K, a4w)):
                hoja.draw_line((x0, a4h / 2), (x1, a4h / 2), color=gris, width=.4)
    # Última hoja, suelta: cómo se monta.
    hoja = doc.new_page(width=a4w, height=a4h)
    y = 30 * K
    hoja.insert_text((25 * K, y), ed['montaje'][0], fontname='hebo', fontsize=15)
    y += 9 * K
    campos = dict(hojas=len(doc) - 1, a0=n - 1, a1=n - 3, a2=n - 5, ultima_a=n // 2, ultima_b=n // 2 + 1)
    for parrafo in ed['montaje'][1:]:
        texto = parrafo.format(**campos)
        sobra = hoja.insert_textbox(pymupdf.Rect(25 * K, y, a4w - 25 * K, y + 45 * K), texto, fontname='helv', fontsize=11, lineheight=1.4)
        y += 45 * K - sobra + 4 * K
    guardar(doc, ed, 'cuadernillo')


def para_la_app(bruto: Path, idioma: str, indice: list, enlaces: list) -> None:
    """Una imagen por página y los datos del visor de la aplicación."""
    carpeta = PAGINAS_APP / idioma
    carpeta.mkdir(parents=True, exist_ok=True)
    for viejo in carpeta.glob('*.webp'):
        viejo.unlink()
    src = pymupdf.open(bruto)
    z = 2 * ANCHO_APP / (M.ANCHO * K)  # al doble y reducida: el texto pequeño queda más limpio

    def guardar_pagina(i: int, im: Image.Image) -> None:
        im.resize((ANCHO_APP, round(ANCHO_APP * M.ALTO / M.ANCHO)), Image.LANCZOS).save(carpeta / f'{i + 1:02d}.webp', quality=80, method=4)

    with ThreadPoolExecutor(4) as hilos:
        tareas = []
        for i, pagina in enumerate(src):
            pix = pagina.get_pixmap(matrix=pymupdf.Matrix(z, z), clip=corte(pagina))
            tareas.append(hilos.submit(guardar_pagina, i, Image.frombytes('RGB', (pix.width, pix.height), pix.samples)))
        for t in tareas:
            t.result()
    todo = json.loads(DATOS_APP.read_text(encoding='utf-8')) if DATOS_APP.exists() else {}
    todo[idioma] = {'pages': len(src), 'index': [{'title': t, 'page': n} for t, n in indice], 'links': enlaces}
    lineas = lambda xs: '[\n' + ',\n'.join('      ' + json.dumps(x, ensure_ascii=False) for x in xs) + '\n    ]'  # noqa: E731
    DATOS_APP.write_text('{\n' + ',\n'.join(
        f'  "{k}": {{\n    "pages": {v["pages"]},\n    "index": {lineas(v["index"])},\n    "links": {lineas(v["links"])}\n  }}' for k, v in sorted(todo.items(), reverse=True)
    ) + '\n}\n', encoding='utf-8', newline='\n')
    print(f'  public/reglas/{idioma}/  {sum(f.stat().st_size for f in carpeta.glob("*.webp")) / 1e6:.1f} MB')


def revisar(bruto: Path, idioma: str, ppp: int = 200) -> None:
    """Una imagen por página, al corte, y una por doble página tal como se ve el cuadernillo abierto."""
    carpeta = REVISION / idioma
    carpeta.mkdir(parents=True, exist_ok=True)
    for viejo in carpeta.glob('*.png'):
        viejo.unlink()
    src = pymupdf.open(bruto)
    sueltas = []
    for i, pagina in enumerate(src):
        out = carpeta / f'pagina-{i + 1:02d}.png'
        pagina.get_pixmap(dpi=ppp, clip=corte(pagina)).save(out)
        sueltas.append(out)
    for i in range(1, len(sueltas) - 1, 2):
        izq, der = Image.open(sueltas[i]), Image.open(sueltas[i + 1])
        doble = Image.new('RGB', (izq.width + der.width, izq.height), '#fff')
        doble.paste(izq, (0, 0))
        doble.paste(der, (izq.width, 0))
        doble.save(carpeta / f'doble-{i + 1:02d}-{i + 2:02d}.png')


def main() -> int:
    SALIDA.mkdir(exist_ok=True)
    M.CACHE.mkdir(exist_ok=True)
    bien = True
    for idioma in [i for i in EDICIONES if i in sys.argv[1:]] or list(EDICIONES):
        ed = EDICIONES[idioma]
        M.R.usar_idioma(idioma)
        bruto = M.CACHE / f'reglamento-bruto-{idioma}.pdf'
        codigo, indice = componer(ed)
        medidas, enlaces = maquetar(codigo, idioma, bruto)
        print(f'Edición «{idioma}»: {len(medidas)} páginas')
        bien = comprobar(medidas) and bien
        if 'revisar' in sys.argv[1:]:
            revisar(bruto, idioma)
        if 'medir' in sys.argv[1:]:
            continue
        para_imprenta(bruto, ed)
        para_pantalla(bruto, ed)
        cuadernillo(bruto, ed)
        para_la_app(bruto, idioma, indice, enlaces)
    if not bien:
        print('La maqueta tiene fallos: revisa las páginas marcadas.')
    return 0 if bien else 1


if __name__ == '__main__':
    sys.exit(main())
