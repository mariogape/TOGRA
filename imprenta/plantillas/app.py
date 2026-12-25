"""
Lleva las cartas impresas a la aplicación: las mismas que salen de render.py, sin el sangrado y en WebP.

Las cartas de mano, los territorios y el reverso salen de imprenta/cartas/<clave>.png. Las que no entran en
la tirada (0 copias en copias.json, como el Trujamán del Rey) se maquetan aquí con la misma plantilla, porque
la aplicación las sigue usando en otras variantes de reglas. La imagen de la pantalla de inicio es el reverso,
en grande.

Uso:     python imprenta/plantillas/app.py        (después de render.py y de render.py --en)
Salida:  public/cards/<clave>.webp, back.webp y box-front.webp; en inglés, public/cards/en/<clave>.webp
"""
import json
import sys
import tempfile
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import lacre  # noqa: E402
import render as R  # noqa: E402

DESTINO = R.RAIZ.parent / 'public' / 'cards'
ANCHO = 440          # píxeles de ancho en la app (cartas de mano y territorios)
ANCHO_INICIO = 640   # el reverso de la pantalla de inicio
CALIDAD = 84


def sin_sangrado(im: Image.Image) -> Image.Image:
    b = round(R.SANGRADO * R.MM)
    return im.crop((b, b, im.width - b, im.height - b))


def guardar(im: Image.Image, ancho: int, out: Path) -> None:
    im = sin_sangrado(im.convert('RGB'))
    im = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)
    im.save(out, 'WEBP', quality=CALIDAD, method=6)


def cartas(idioma: str, destino: Path) -> None:
    """Las cartas con texto (de mano y territorios) en un idioma."""
    R.usar_idioma(idioma)
    datos = R.cargar_datos()
    puntos = json.loads((R.RAIZ / 'plantillas' / 'puntos.json').read_text(encoding='utf-8'))
    destino.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for c in datos['mano']:
            png = R.SALIDA / f"{c['key']}.png"
            if not png.exists():
                # Fuera de la tirada: se maqueta solo para la aplicación.
                png = Path(tmp) / f"{c['key']}.png"
                R.render(lacre.hand_html(c, puntos[c['key']]), R.MANO, png)
            guardar(Image.open(png), ANCHO, destino / f"{c['key']}.webp")
            print('ok', idioma, c['key'])
    for t in datos['territorios']:
        guardar(Image.open(R.SALIDA / f"{t['key']}.png"), ANCHO, destino / f"{t['key']}.webp")
        print('ok', idioma, t['key'])


def main() -> None:
    cartas('es', DESTINO)
    cartas('en', DESTINO / 'en')
    reverso = Image.open(R.png_de('reverso'))
    guardar(reverso, ANCHO, DESTINO / 'back.webp')
    guardar(reverso, ANCHO_INICIO, DESTINO / 'box-front.webp')
    print('ok back, box-front')


if __name__ == '__main__':
    main()
