"""Subset the fonts and cut the photos for the before site, the after site and the case page.

Photos come from Wikimedia Commons, all CC0 (see photo-sources.json).
Run from the repo root: python3 tools/prep_assets.py
"""
import json
import subprocess
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "tools" / "_photos_raw"
GF = Path("/usr/share/fonts/truetype/sand-box/google")

FONTS = {
    # case page
    "Newsreader.woff2": "Newsreader/Newsreader-VariableFont_opsz,wght.ttf",
    "Newsreader-Italic.woff2": "Newsreader/Newsreader-Italic-VariableFont_opsz,wght.ttf",
    "HankenGrotesk.woff2": "Hanken Grotesk/HankenGrotesk-VariableFont_wght.ttf",
    "DMMono.woff2": "DM Mono/DMMono-Regular.ttf",
    "DMMono-Medium.woff2": "DM Mono/DMMono-Medium.ttf",
    # after site
    "CormorantGaramond.woff2": "Cormorant Garamond/CormorantGaramond-VariableFont_wght.ttf",
    "CormorantGaramond-Italic.woff2": "Cormorant Garamond/CormorantGaramond-Italic-VariableFont_wght.ttf",
    "InstrumentSans.woff2": "Instrument Sans/InstrumentSans-VariableFont_wdth,wght.ttf",
    # before site (three families on purpose)
    "DancingScript.woff2": "Dancing Script/DancingScript-VariableFont_wght.ttf",
    "PlayfairDisplay.woff2": "Playfair Display/PlayfairDisplay-VariableFont_wght.ttf",
    "Raleway.woff2": "Raleway/Raleway-VariableFont_wght.ttf",
}

UNICODES = "U+0020-007E,U+00A0-00FF,U+2013-2014,U+2018-201D,U+2022,U+2026,U+2032-2033,U+2190-2193,U+2192,U+2197,U+2212,U+00D7,U+2713,U+2715,U+00B7"


def fonts():
    out = ROOT / "assets" / "fonts"
    out.mkdir(parents=True, exist_ok=True)
    for name, src in FONTS.items():
        subprocess.run([
            "pyftsubset", str(GF / src), f"--unicodes={UNICODES}",
            "--layout-features=kern,liga,calt,onum,lnum,tnum,ss01",
            "--flavor=woff2", f"--output-file={out / name}",
        ], check=True)
        print("font", name, (out / name).stat().st_size)


def cut(src, size, dest, quality=80, centering=(0.5, 0.5), fmt="WEBP"):
    im = ImageOps.exif_transpose(Image.open(RAW / src)).convert("RGB")
    im = ImageOps.fit(im, size, Image.LANCZOS, centering=centering)
    dest.parent.mkdir(parents=True, exist_ok=True)
    if fmt == "WEBP":
        im.save(dest, "WEBP", quality=quality, method=6)
    else:
        im.save(dest, "JPEG", quality=quality, optimize=True, progressive=True)
    print("img", dest.relative_to(ROOT), size, dest.stat().st_size)


def photos():
    a = ROOT / "after" / "img"
    # after site: each photo at two widths
    jobs = [
        ("p05.jpg", (1200, 1500), "hero", (0.5, 0.45)),
        ("p06.jpg", (1200, 900), "weekly", (0.5, 0.5)),
        ("p08.jpg", (1200, 900), "subscription", (0.55, 0.45)),
        ("p00.jpg", (1200, 900), "seasonal", (0.5, 0.4)),
        ("p07.jpg", (1200, 1500), "weddings", (1.0, 0.5)),
        ("p09.jpg", (900, 1125), "dried", (0.5, 0.5)),
    ]
    for src, (w, h), name, c in jobs:
        cut(src, (w, h), a / f"{name}-{w}.webp", 78, c)
        cut(src, (w // 2, h // 2), a / f"{name}-{w // 2}.webp", 78, c)
    # before site: jpgs straight off the phone, awkward crops
    b = ROOT / "before" / "img"
    cut("p03.jpg", (1600, 900), b / "IMG_4471.jpg", 72, (0.5, 0.2), "JPEG")
    cut("p02.jpg", (900, 900), b / "IMG_4502.jpg", 72, (0.9, 0.1), "JPEG")
    cut("p06.jpg", (900, 900), b / "IMG_4519.jpg", 72, (0.0, 1.0), "JPEG")
    cut("p01.jpg", (900, 900), b / "IMG_4533.jpg", 72, (0.5, 0.0), "JPEG")


if __name__ == "__main__":
    fonts()
    photos()
