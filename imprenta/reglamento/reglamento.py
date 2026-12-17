"""
Maqueta el reglamento de TOGRA: cuadernillo A6 (105 × 148 mm) grapado, con la línea gráfica de las cartas.

El texto está en contenido.py y las piezas de maqueta en maqueta.py. Cada página es HTML; Chrome la pasa a
PDF con el texto en vectores.

Uso:
    python imprenta/reglamento/reglamento.py            # comprueba la maqueta y genera los tres PDF
    python imprenta/reglamento/reglamento.py revisar    # además, una imagen por página en _revision/

Salida, en imprenta/reglamento/pdf/:
    TOGRA-reglamento-imprenta.pdf        páginas sueltas con 3 mm de sangrado, para una imprenta
    TOGRA-reglamento-pantalla.pdf        páginas al tamaño de corte, para leer en pantalla
    TOGRA-reglamento-cuadernillo-A4.pdf  impuesto para imprimir en casa en A4 a doble cara

Necesita Chrome o Chromium (variable de entorno TOGRA_CHROME si no está en la ruta habitual) y los paquetes
de imprenta/requirements.txt.
"""
import sys
from pathlib import Path

import pymupdf
from playwright.sync_api import sync_playwright

import contenido
import maqueta as M

AQUI = Path(__file__).resolve().parent
SALIDA = AQUI / 'pdf'
REVISION = AQUI / '_revision'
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


def componer() -> str:
    """El HTML del reglamento entero. La portada es la página 1."""
    numero = {ident: i + 2 for i, (ident, *_resto) in enumerate(contenido.PAGINAS)}
    indice = [(titulo, numero[ident]) for ident, _s, titulo, _f in contenido.PAGINAS if titulo]

    def r(ident: str) -> str:
        return f'<span class="ref">pág.&nbsp;{numero[ident]}</span>'

    paginas = [M.portada()]
    for ident, seccion, _titulo, f in contenido.PAGINAS:
        paginas.append(M.pagina(numero[ident], seccion, f(r, indice)))
    assert len(paginas) % 4 == 0, f'{len(paginas)} páginas: un cuadernillo grapado necesita un múltiplo de 4'
    return M.documento(paginas)


def maquetar(destino: Path) -> list:
    """Pasa el HTML a PDF con sangrado y devuelve las medidas de cada página."""
    M.CACHE.mkdir(exist_ok=True)
    pagina_html = M.CACHE / 'reglamento.html'
    pagina_html.write_text(componer(), encoding='utf-8')
    with sync_playwright() as p:
        chrome = Path(M.R.CHROME)
        nav = p.chromium.launch(executable_path=str(chrome), headless=True) if chrome.exists() else p.chromium.launch(channel='chrome', headless=True)
        pg = nav.new_page()
        pg.goto(pagina_html.as_uri())
        pg.wait_for_load_state('networkidle')
        pg.evaluate('() => document.fonts.ready.then(() => true)')
        medidas = pg.evaluate(MEDIR)
        pg.pdf(path=str(destino), prefer_css_page_size=True, print_background=True)
        nav.close()
    return medidas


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


def datos(doc, titulo: str) -> None:
    doc.set_metadata({'title': titulo, 'author': 'TOGRA', 'subject': 'Reglamento del juego de cartas TOGRA (Toledo y Granada)'})


def para_imprenta(bruto: Path, destino: Path) -> None:
    """Páginas sueltas con sangrado y con la caja de corte marcada en el PDF."""
    doc = pymupdf.open(bruto)
    for pagina in doc:
        pagina.set_trimbox(corte(pagina))
        pagina.set_bleedbox(pagina.rect)
    datos(doc, 'TOGRA · Reglamento (imprenta, con sangrado)')
    doc.save(destino, garbage=4, deflate=True)


def para_pantalla(bruto: Path, destino: Path) -> None:
    """Páginas al tamaño de corte. Se abre a doble página, con la portada sola."""
    src, doc = pymupdf.open(bruto), pymupdf.open()
    for i, pagina in enumerate(src):
        nueva = doc.new_page(width=M.ANCHO * K, height=M.ALTO * K)
        nueva.show_pdf_page(nueva.rect, src, i, clip=corte(pagina))
    datos(doc, 'TOGRA · Reglamento')
    doc.set_pagelayout('TwoPageRight')
    doc.save(destino, garbage=4, deflate=True)


MONTAJE = [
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
]


def cuadernillo(bruto: Path, destino: Path) -> None:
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
    hoja.insert_text((25 * K, y), MONTAJE[0], fontname='hebo', fontsize=15)
    y += 9 * K
    campos = dict(hojas=len(doc) - 1, a0=n - 1, a1=n - 3, a2=n - 5, ultima_a=n // 2, ultima_b=n // 2 + 1)
    for parrafo in MONTAJE[1:]:
        texto = parrafo.format(**campos)
        sobra = hoja.insert_textbox(pymupdf.Rect(25 * K, y, a4w - 25 * K, y + 45 * K), texto, fontname='helv', fontsize=11, lineheight=1.4)
        y += 45 * K - sobra + 4 * K
    datos(doc, 'TOGRA · Reglamento (cuadernillo para imprimir en A4 a doble cara)')
    doc.save(destino, garbage=4, deflate=True)


def revisar(bruto: Path, ppp: int = 200) -> None:
    """Una imagen por página, al corte, y una por doble página tal como se ve el cuadernillo abierto."""
    from PIL import Image
    REVISION.mkdir(exist_ok=True)
    for viejo in REVISION.glob('*.png'):
        viejo.unlink()
    src = pymupdf.open(bruto)
    sueltas = []
    for i, pagina in enumerate(src):
        out = REVISION / f'pagina-{i + 1:02d}.png'
        pagina.get_pixmap(dpi=ppp, clip=corte(pagina)).save(out)
        sueltas.append(out)
    for i in range(1, len(sueltas) - 1, 2):
        izq, der = Image.open(sueltas[i]), Image.open(sueltas[i + 1])
        doble = Image.new('RGB', (izq.width + der.width, izq.height), '#fff')
        doble.paste(izq, (0, 0))
        doble.paste(der, (izq.width, 0))
        doble.save(REVISION / f'doble-{i + 1:02d}-{i + 2:02d}.png')


def main() -> int:
    SALIDA.mkdir(exist_ok=True)
    bruto = M.CACHE / 'reglamento-bruto.pdf'
    medidas = maquetar(bruto)
    print(f'{len(medidas)} páginas')
    bien = comprobar(medidas)
    if 'revisar' in sys.argv[1:]:
        revisar(bruto)
    para_imprenta(bruto, SALIDA / 'TOGRA-reglamento-imprenta.pdf')
    para_pantalla(bruto, SALIDA / 'TOGRA-reglamento-pantalla.pdf')
    cuadernillo(bruto, SALIDA / 'TOGRA-reglamento-cuadernillo-A4.pdf')
    for pdf in sorted(SALIDA.glob('*.pdf')):
        print(f'  {pdf.name}  {pdf.stat().st_size / 1e6:.1f} MB')
    if not bien:
        print('La maqueta tiene fallos: revisa las páginas marcadas.')
    return 0 if bien else 1


if __name__ == '__main__':
    sys.exit(main())
