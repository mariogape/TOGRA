"""
Trae una ilustración descargada de Gemini (Descargas/togra-<clave>.png) a imprenta/ilustraciones/<clave>.jpg
y deja una vista previa pequeña en results/tmp/prev-<clave>.jpg.

Uso: python imprenta/plantillas/traer.py <clave> [<clave> ...]
"""
import sys
import time
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parents[2]
DESCARGAS = Path.home() / 'Downloads'
PREVIAS = RAIZ / 'results' / 'tmp'
PREVIAS.mkdir(parents=True, exist_ok=True)

for key in sys.argv[1:]:
    src = DESCARGAS / f'togra-{key}.png'
    for _ in range(30):
        if src.exists() and src.stat().st_size > 0:
            break
        time.sleep(0.5)
    if not src.exists():
        print(f'-- falta {src.name}')
        continue
    time.sleep(0.5)
    im = Image.open(src).convert('RGB')
    dst = RAIZ / 'imprenta' / 'ilustraciones' / f'{key}.jpg'
    im.save(dst, quality=95)
    prev = im.copy()
    prev.thumbnail((420, 760))
    prev.save(PREVIAS / f'prev-{key}.jpg')
    src.unlink()
    print(f'ok {key} {im.size}')
