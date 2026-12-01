"""Logos des équipes LNH par saison (logo de l'époque, pas le logo actuel).

Usage : python pipeline/team_logos.py
Produit data/team_logos.json : {"20022003": {"Anaheim Ducks": "https://...svg", ...}, ...}
Source : le classement de fin de saison de chaque saison, qui donne le logo de l'époque.
"""
import json
import time
import urllib.request
from pathlib import Path

API = "https://api-web.nhle.com/v1"
OUT = Path(__file__).resolve().parent.parent / "data" / "team_logos.json"
DELAY = 1.0


def get(path):
    req = urllib.request.Request(f"{API}/{path}", headers={"User-Agent": "guess-hockey-player"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def main():
    logos = {}
    for season in get("standings-season")["seasons"]:
        time.sleep(DELAY)
        teams = get(f"standings/{season['standingsEnd']}")["standings"]
        logos[str(season["id"])] = {t["teamName"]["default"]: t["teamLogo"] for t in teams}
        print(season["id"], len(teams), flush=True)
    OUT.write_text(json.dumps(logos, ensure_ascii=False))
    print(f"{len(logos)} saisons -> {OUT}")


if __name__ == "__main__":
    main()
