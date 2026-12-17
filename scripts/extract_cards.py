"""Extrae las 72 cartas originales (33 ilustraciones unicas) del PDF de TOGRA.

Uso:  python -I scripts/extract_cards.py "<ruta al PDF>" public/cards
"""
import io
import sys

import pymupdf
from PIL import Image

# xref del PDF -> nombre de archivo (clave de carta)
XREFS = {
    427: "t-toledo-cathedral", 430: "t-sacromonte", 433: "t-puente-san-martin",
    436: "t-la-juderia", 439: "t-catedral-granada", 442: "t-cahorros-monachil",
    445: "t-alhambra", 448: "t-toledo-alcazar", 451: "t-albaycin", 454: "t-vega-del-tajo",
    457: "tagus-lookout", 466: "sacromonte-guide", 475: "royal-interpreter",
    484: "mirador-lookout", 496: "alhambra-gatekeeper", 503: "alcazar-sentinel",
    517: "albayzin-shadow", 522: "toledo-cutpurse", 531: "toledo-emissary",
    541: "silk-guild", 550: "cartographer", 559: "damascene-forge",
    568: "road-alliance", 580: "capitulations", 585: "courts-of-the-tagus",
    592: "toledo-steelmaster", 597: "warden-of-the-alhambra",
    602: "back", 326: "box-front", 325: "box-art",
}


def main() -> None:
    pdf, out = sys.argv[1], sys.argv[2]
    doc = pymupdf.open(pdf)
    for xref, name in XREFS.items():
        data = doc.extract_image(xref)
        img = Image.open(io.BytesIO(data["image"])).convert("RGB")
        img.save(f"{out}/{name}.webp", "WEBP", quality=93, method=6)
        print(f"{name}.webp {img.size}")


if __name__ == "__main__":
    main()
