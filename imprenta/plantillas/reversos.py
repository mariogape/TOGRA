"""
Prepara las ilustraciones de los reversos para ir a sangre con el medallón centrado.

Las ilustraciones originales no tienen la proporción de la carta: la de mano es cuadrada y la de
territorio tiene el medallón arriba y una franja lisa abajo (estaban pensadas para llevar texto). La
celosía del fondo es periódica, así que se prolonga copiando motivos enteros: cada píxel nuevo se toma
de un punto equivalente de la celosía (desplazado un número entero de periodos) que no toque el
medallón. Las costuras se funden en unas pocas decenas de píxeles.

Uso:    python imprenta/plantillas/reversos.py
Salida: imprenta/ilustraciones/back-art-full.jpg y territory-back-art-full.jpg
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from skimage.feature import match_template, peak_local_max

sys.path.insert(0, str(Path(__file__).resolve().parent))
import render as R  # noqa: E402

# Medida a mano sobre cada ilustración: centro y semiejes del medallón (con los remates), filas útiles
# de la fuente y un trozo de celosía limpia para medir el periodo.
REVERSOS = {
    'back-art': dict(tam=R.MANO, centro=(1024, 1016), semiejes=(935, 935), filas=(0, 2048), muestra=(40, 40)),
    'territory-back-art': dict(tam=R.TERRITORIO, centro=(765, 1181), semiejes=(745, 990), filas=(0, 2195), muestra=(30, 30)),
}
FUNDIDO = 28  # px de transición en cada costura


def base_celosia(gris: np.ndarray, limpio: np.ndarray, x: int, y: int, s: int = 130) -> list:
    """Vectores de traslación de la celosía: dónde vuelve a aparecer un trozo de muestra."""
    ncc = match_template(gris, gris[y:y + s, x:x + s])
    picos = peak_local_max(ncc, min_distance=50, threshold_abs=.55, exclude_border=False)
    vecs = [(int(py - y), int(px - x)) for py, px in picos if (py, px) != (y, x) and limpio[py + s // 2, px + s // 2]]
    vecs.sort(key=lambda v: v[0] ** 2 + v[1] ** 2)
    v1 = vecs[0]
    v2 = next(v for v in vecs[1:] if abs(v1[0] * v[1] - v1[1] * v[0]) > .5 * np.hypot(*v1) * np.hypot(*v))
    return [v1, v2]


def prolongar(clave: str, cfg: dict) -> Path:
    fuente = np.asarray(Image.open(R.ILUS / f'{clave}.jpg').convert('RGB'))
    h, w = fuente.shape[:2]
    gris = fuente.mean(2)
    yy, xx = np.mgrid[0:h, 0:w]
    (cx, cy), (rx, ry) = cfg['centro'], cfg['semiejes']
    f0, f1 = cfg['filas']
    limpio = (((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 > 1) & (yy >= f0) & (yy < f1 - 4)
    v1, v2 = base_celosia(gris, limpio, *cfg['muestra'])
    desplazamientos = sorted({(m * v1[0] + k * v2[0], m * v1[1] + k * v2[1]) for m in range(-9, 10) for k in range(-9, 10)} - {(0, 0)},
                             key=lambda d: d[0] ** 2 + d[1] ** 2)

    # Lienzo con la proporción de la carta (con sangrado) y el medallón en el centro.
    tw, th = cfg['tam'][0] + 2 * R.SANGRADO, cfg['tam'][1] + 2 * R.SANGRADO
    H = round(w * th / tw)
    dy = round(H / 2 - cy)
    Y, X = np.mgrid[0:H, 0:w]
    ys = Y - dy  # fila equivalente en la fuente
    dentro = (ys >= f0) & (ys < f1)
    # Celosía sintética para todo el lienzo (se usa fuera de la fuente y en las franjas de fundido).
    sint = np.zeros((H, w, 3), np.uint8)
    falta = np.ones((H, w), bool)
    for ddy, ddx in desplazamientos:
        sy, sx = ys + ddy, X + ddx
        ok = falta & (sy >= 0) & (sy < h) & (sx >= 0) & (sx < w)
        ok[ok] = limpio[sy[ok], sx[ok]]
        sint[ok] = fuente[sy[ok], sx[ok]]
        falta &= ~ok
        if not falta.any():
            break
    assert not falta.any(), f'{clave}: quedan {falta.sum()} px sin celosía'

    # Mezcla: la fuente manda dentro; en el borde se funde con la celosía sintética.
    dist = np.minimum(ys - f0, f1 - 1 - ys).astype(float)
    alfa = np.clip(dist / FUNDIDO, 0, 1) * dentro
    orig = np.zeros_like(sint)
    orig[dentro] = fuente[ys[dentro], X[dentro]]
    out = (orig * alfa[..., None] + sint * (1 - alfa[..., None])).round().astype(np.uint8)
    destino = R.ILUS / f'{clave}-full.jpg'
    Image.fromarray(out).save(destino, quality=95)
    print(f'{destino.name}: {w}x{H}, medallón desplazado {dy:+d} px, celosía {v1} {v2}')
    return destino


if __name__ == '__main__':
    for clave, cfg in REVERSOS.items():
        prolongar(clave, cfg)
