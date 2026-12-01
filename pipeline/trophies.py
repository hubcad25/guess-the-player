"""Images des trophées LNH.

Usage : python pipeline/trophies.py
Produit data/trophies.json : {"Stanley Cup": "https://...jpg", ...}
"""
import json
import urllib.request
from pathlib import Path

URL = "https://records.nhl.com/site/api/trophy"
OUT = Path(__file__).resolve().parent.parent / "data" / "trophies.json"


def main():
    req = urllib.request.Request(URL, headers={"User-Agent": "guess-hockey-player"})
    with urllib.request.urlopen(req, timeout=30) as r:
        data = json.load(r)["data"]
    trophies = {t["name"].strip(): t["imageUrl"].strip() for t in data if t.get("imageUrl")}
    OUT.write_text(json.dumps(trophies, ensure_ascii=False))
    print(f"{len(trophies)} trophées -> {OUT}")


if __name__ == "__main__":
    main()
