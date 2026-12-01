"""Images des trophées LNH, détourées (fond noir retiré) pour se fondre dans la carte.

Usage : python pipeline/trophies.py
Produit app/public/trophies/<slug>.png et app/public/trophies/trophies.json ({"Stanley Cup": "/trophies/stanley-cup.png", ...}).
Les photos d'origine sont sur fond noir : on retire le noir relié aux bords (remplissage depuis les bords),
pour ne pas trouer les reflets sombres à l'intérieur du trophée.
"""
import io
import json
import re
import urllib.request
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

URL = "https://records.nhl.com/site/api/trophy"
OUT = Path(__file__).resolve().parent.parent / "app" / "public" / "trophies"
HEIGHT = 160  # px, assez pour un affichage net à 40 px en écran haute densité
DARK = 22  # luminosité max considérée comme fond


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "guess-hockey-player"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def background_mask(gray):
    """Pixels sombres reliés aux bords de l'image."""
    h, w = gray.shape
    dark = gray <= DARK
    bg = np.zeros_like(dark)
    q = deque()
    for y in range(h):
        for x in (0, w - 1):
            if dark[y, x] and not bg[y, x]:
                bg[y, x] = True
                q.append((y, x))
    for x in range(w):
        for y in (0, h - 1):
            if dark[y, x] and not bg[y, x]:
                bg[y, x] = True
                q.append((y, x))
    while q:
        y, x = q.popleft()
        for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= ny < h and 0 <= nx < w and dark[ny, nx] and not bg[ny, nx]:
                bg[ny, nx] = True
                q.append((ny, nx))
    return bg


def cutout(data):
    img = Image.open(io.BytesIO(data)).convert("RGB")
    gray = np.asarray(img.convert("L"))
    alpha = Image.fromarray(np.where(background_mask(gray), 0, 255).astype(np.uint8))
    alpha = alpha.filter(ImageFilter.GaussianBlur(1))  # bord adouci
    out = img.convert("RGBA")
    out.putalpha(alpha)
    out = out.crop(alpha.getbbox())
    out.thumbnail((HEIGHT * 2, HEIGHT))
    return out


def slug(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    trophies = {}
    for t in json.loads(get(URL))["data"]:
        name, url = t["name"].strip(), (t.get("imageUrl") or "").strip()
        if not url:
            continue
        file = f"{slug(name)}.png"
        cutout(get(url)).save(OUT / file, optimize=True)
        trophies[name] = f"/trophies/{file}"
        print(name, flush=True)
    (OUT / "trophies.json").write_text(json.dumps(trophies, ensure_ascii=False))
    print(f"{len(trophies)} trophées -> {OUT}")


if __name__ == "__main__":
    main()
