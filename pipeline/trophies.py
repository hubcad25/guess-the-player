"""Images des trophées LNH, détourées (fond noir retiré) pour se fondre dans la carte.

Usage : python pipeline/trophies.py
Si `rembg` est installé (détourage par IA, modèle isnet-general-use), son masque est combiné (union) avec celui des règles ci-dessous.
Produit app/public/trophies/<slug>.png et app/public/trophies/trophies.json ({"Stanley Cup": "/trophies/stanley-cup.png", ...}).

Les photos d'origine sont sur fond noir. Détourage :
1. Zone de fond = pixels très sombres reliés aux bords (les reflets sombres à l'intérieur du trophée restent opaques).
2. Sur une bande étroite autour du fond, transparence progressive selon la luminosité, puis on retire
   le noir mélangé (couleur / alpha) : bord net, sans liseré sombre.
3. Les petits fragments isolés (poussières, reflets du socle) sont retirés.
4. L'argent poli reflète le fond noir du studio : on éclaircit les tons sombres des zones peu saturées
   (métal), sans toucher au bois ni aux couleurs.
"""
import io
import json
import re
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

try:
    from rembg import new_session, remove
except ImportError:
    remove = None

URL = "https://records.nhl.com/site/api/trophy"
OUT = Path(__file__).resolve().parent.parent / "app" / "public" / "trophies"
HEIGHT = 160  # px, assez pour un affichage net à 40 px en écran haute densité
DARK = 22  # canal le plus clair <= DARK et relié aux bords : fond
FLOOR = 10  # sur la bande de bord : sous ce seuil, transparent
CEIL = 60  # sur la bande de bord : au-dessus, opaque ; entre les deux, progressif
BAND = 2  # largeur de la bande de bord adoucie (px)
SILVER_BLACK = 85  # le noir pur du métal devient ce gris (0-255) : l'argent ne reflète plus le studio noir
SILVER_GAMMA = 0.8  # < 1 : éclaircit aussi un peu les tons moyens
SILVER_CHROMA = 20  # écart max entre canaux (0-255) pour qu'un pixel soit traité comme du métal gris
# Images déjà transparentes et sous licence libre, utilisées à la place de la photo LNH (crédit affiché sur le site).
OVERRIDES = {
    "Stanley Cup": "https://upload.wikimedia.org/wikipedia/commons/3/3f/Stanley_Cup_no_background.png",
}
MIN_PART = 0.0002  # fragment opaque plus petit que 0,02 % de l'image (poussière) : retiré


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "guess-hockey-player"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def lift_metal(rgb):
    """L'argent poli reflète le fond noir du studio : éclaircit les tons sombres des pixels gris."""
    hi, lo = rgb.max(axis=2), rgb.min(axis=2)
    # Écart absolu entre canaux : la saturation relative est trop bruitée dans les tons très sombres.
    metal = np.clip((SILVER_CHROMA - (hi - lo)) / SILVER_CHROMA, 0, 1)[..., None]
    lifted = SILVER_BLACK + (255 - SILVER_BLACK) * (rgb / 255) ** SILVER_GAMMA
    return rgb * (1 - metal) + lifted * metal


def finish(rgb, alpha):
    out = Image.fromarray(np.dstack([lift_metal(rgb), alpha * 255]).astype(np.uint8), "RGBA")
    out = out.crop(out.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
    out.thumbnail((HEIGHT * 2, HEIGHT), Image.LANCZOS)
    return out


_session = None


def alpha_ai(img):
    global _session
    _session = _session or new_session("isnet-general-use")
    return np.asarray(remove(img, session=_session)).astype(np.float32)[..., 3] / 255


def cutout(data):
    """Union des deux détourages : l'IA récupère le verre et les zones sombres, les règles récupèrent
    ce que l'IA efface parfois (ex. socle du Norris). Le fond noir est retiré par les deux."""
    img = Image.open(io.BytesIO(data)).convert("RGB")
    rgb, alpha = cutout_rules(img)
    if remove:
        ai = alpha_ai(img)
        # Là où l'IA garde plus que les règles, couleur d'origine (la correction de bord des règles n'y vaut rien)
        rgb = np.where((ai > alpha)[..., None], np.asarray(img).astype(np.float32), rgb)
        alpha = np.maximum(alpha, ai)
    return finish(rgb, alpha)


def cutout_rules(img):
    rgb = np.asarray(img).astype(np.float32)
    peak = rgb.max(axis=2)

    # 1. Zone de fond : très sombre et reliée aux bords
    labels, _ = ndimage.label(peak <= DARK)
    edge = np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))
    bg = np.isin(labels, edge[edge > 0])

    # 2. Bande de bord : transparence progressive + retrait du noir mélangé
    band = ndimage.binary_dilation(bg, iterations=BAND) & (peak < CEIL)
    alpha = np.where(bg, 0.0, 1.0)
    alpha[band] = np.clip((peak[band] - FLOOR) / (CEIL - FLOOR), 0, 1)
    rgb = np.where(band[..., None], np.clip(rgb / np.maximum(alpha, 1e-3)[..., None], 0, 255), rgb)

    # 3. Retrait des petits fragments isolés (on garde aussi le bord semi-transparent des parties gardées)
    parts, n = ndimage.label(alpha > 0.5)
    sizes = ndimage.sum_labels(np.ones_like(alpha), parts, range(1, n + 1))
    keep = np.isin(parts, 1 + np.flatnonzero(sizes >= MIN_PART * alpha.size))
    alpha = np.where(ndimage.binary_dilation(keep, iterations=2), alpha, 0)

    return rgb, alpha


def resize_only(data):
    out = Image.open(io.BytesIO(data)).convert("RGBA")
    out = out.crop(out.getchannel("A").getbbox())
    out.thumbnail((HEIGHT * 2, HEIGHT), Image.LANCZOS)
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
        image = resize_only(get(OVERRIDES[name])) if name in OVERRIDES else cutout(get(url))
        image.save(OUT / file, optimize=True)
        trophies[name] = f"/trophies/{file}"
        print(name, flush=True)
    (OUT / "trophies.json").write_text(json.dumps(trophies, ensure_ascii=False))
    print(f"{len(trophies)} trophées -> {OUT}")


if __name__ == "__main__":
    main()
