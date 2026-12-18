"""
Archivos para pedir la baraja en Wanapix (cartas de juego de 63 × 88 mm).

Wanapix pide cada carta a 67 × 92 mm: el corte más 2 mm de sangrado por lado. Las cartas de mano salen de
imprenta/cartas/ (que llevan 3 mm) recortando 1 mm por lado. Los territorios, que en la tirada propia son de
70 × 120 mm, se maquetan aquí al tamaño de las cartas de mano, con la misma plantilla.

Uso:     python imprenta/plantillas/wanapix.py        (después de render.py)
Salida:  imprenta/para-wanapix/  — un JPG por carta distinta, los dos reversos y lista.txt con las copias
"""
import json
import sys
import tempfile
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import lacre  # noqa: E402
import render as R  # noqa: E402

DESTINO = R.RAIZ / 'para-wanapix'
SANGRADO_WANAPIX = 2.0  # mm por lado


def recortar(png: Path, out: Path) -> None:
    """De 3 mm de sangrado a 2 mm, y a JPG de 300 ppp."""
    im = Image.open(png).convert('RGB')
    q = round((R.SANGRADO - SANGRADO_WANAPIX) * R.MM)
    im = im.crop((q, q, im.width - q, im.height - q))
    im.save(out, 'JPEG', quality=93, dpi=(R.DPI, R.DPI), subsampling=0)


def main() -> None:
    datos = json.loads((R.RAIZ / 'diseno.json').read_text(encoding='utf-8'))
    copias = json.loads((R.RAIZ / 'plantillas' / 'copias.json').read_text(encoding='utf-8'))
    DESTINO.mkdir(exist_ok=True)
    for old in DESTINO.glob('*.jpg'):
        old.unlink()
    lista = []
    n = 0
    for c in datos['mano']:
        k = copias.get(c['key'], 0)
        if not k:
            continue
        n += 1
        nombre = f"{n:02d}-{c['key']}.jpg"
        recortar(R.SALIDA / f"{c['key']}.png", DESTINO / nombre)
        lista.append((nombre, k, 'reverso-mano.jpg', c['name']))
    # Territorios al tamaño de las cartas de mano: la plantilla toma la medida de R.TERRITORIO.
    R.TERRITORIO = R.MANO
    with tempfile.TemporaryDirectory() as tmp:
        for t in datos['territorios']:
            n += 1
            nombre = f"{n:02d}-{t['key']}.jpg"
            png = Path(tmp) / f"{t['key']}.png"
            R.render(lacre.territory_html(t), R.MANO, png)
            recortar(png, DESTINO / nombre)
            lista.append((nombre, 2, 'reverso-territorio.jpg', t['name']))
            print('ok', t['key'])
        png = Path(tmp) / 'reverso-territorio.png'
        R.render(lacre.territory_back_html(), R.MANO, png)
        recortar(png, DESTINO / 'reverso-territorio.jpg')
    recortar(R.SALIDA / 'reverso.png', DESTINO / 'reverso-mano.jpg')
    total = sum(k for _, k, _, _ in lista)
    texto = [f'{nombre}\t{k} copias\tdorso {dorso}\t{nombre_carta}' for nombre, k, dorso, nombre_carta in lista]
    texto.append(f'\n{len(lista)} cartas distintas, {total} cartas en total.')
    (DESTINO / 'lista.txt').write_text('\n'.join(texto) + '\n', encoding='utf-8')
    print(f'{len(lista)} cartas distintas, {total} en total, en {DESTINO}')


if __name__ == '__main__':
    main()
