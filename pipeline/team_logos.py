"""Logos des équipes LNH par saison (logo de l'époque, pas le logo actuel), hébergés chez nous.

Usage : python pipeline/team_logos.py [--refresh]
Produit :
- data/team_logos.json : {"20022003": {"Anaheim Ducks": "ANA_19961997-20052006_light", ...}, ...}
- data/logos/<nom>.svg : chaque logo, allégé.
Source : le classement de fin de saison de chaque saison, qui donne le logo de l'époque.
Sans --refresh (et si la table existe), seule la saison en cours est recalculée (2 appels) ;
seuls les SVG manquants sont téléchargés.
"""
import json
import re
import sys
import time
import urllib.request
from pathlib import Path

API = "https://api-web.nhle.com/v1"
SVG = "https://assets.nhle.com/logos/nhl/svg/{}.svg"
DATA = Path(__file__).resolve().parent.parent / "data"
OUT = DATA / "team_logos.json"
LOGOS = DATA / "logos"
DELAY = 1.0


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "guess-hockey-player"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def logo_name(url):
    return url.rsplit("/", 1)[-1].removesuffix(".svg")


def build_table(table, seasons):
    for season in seasons:
        time.sleep(DELAY)
        teams = json.loads(get(f"{API}/standings/{season['standingsEnd']}"))["standings"]
        table[str(season["id"])] = {t["teamName"]["default"]: logo_name(t["teamLogo"]) for t in teams}
        print(season["id"], len(teams), flush=True)
    OUT.write_text(json.dumps(table, ensure_ascii=False))


def minify(svg):
    svg = re.sub(r"<\?xml.*?\?>|<!--.*?-->|<metadata.*?</metadata>", "", svg, flags=re.S)
    return re.sub(r">\s+<", "><", svg).strip()


def main():
    seasons = json.loads(get(f"{API}/standings-season"))["seasons"]
    if "--refresh" in sys.argv or not OUT.exists():
        table = {}
    else:
        table = json.loads(OUT.read_text())
        seasons = seasons[-1:]
    build_table(table, seasons)
    LOGOS.mkdir(parents=True, exist_ok=True)
    names = sorted({n for teams in table.values() for n in teams.values()})
    new = 0
    for name in names:
        path = LOGOS / f"{name}.svg"
        if path.exists():
            continue
        path.write_text(minify(get(SVG.format(name)).decode()))
        new += 1
        time.sleep(0.2)
    print(f"{len(table)} saisons, {len(names)} logos ({new} téléchargés) -> {LOGOS}")


if __name__ == "__main__":
    main()
