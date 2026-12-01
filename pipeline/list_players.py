"""Liste tous les joueurs ayant joué au moins 1 match LNH (saison régulière).

Usage : python pipeline/list_players.py
Produit data/player_ids.json : liste d'objets {"id", "name", "position"}.
"""
import json
import time
import urllib.parse
import urllib.request
from pathlib import Path

URL = "https://api.nhle.com/stats/rest/en/{}/summary"
OUT = Path(__file__).resolve().parent.parent / "data" / "player_ids.json"
PAGE = 100  # limite max effective de l'API
DELAY = 0.3
PARAMS = {
    "isAggregate": "true",
    "isGame": "false",
    "limit": PAGE,
    "sort": json.dumps([{"property": "playerId", "direction": "ASC"}]),
    "cayenneExp": "gameTypeId=2 and seasonId>=19171918",  # pas de borne haute : inclut la saison en cours
}


def fetch_all(kind):
    rows, start = [], 0
    while True:
        qs = urllib.parse.urlencode({**PARAMS, "start": start})
        req = urllib.request.Request(f"{URL.format(kind)}?{qs}", headers={"User-Agent": "guess-hockey-player"})
        with urllib.request.urlopen(req, timeout=30) as r:
            page = json.load(r)["data"]
        rows += page
        if len(page) < PAGE:
            return rows
        start += PAGE
        time.sleep(DELAY)


def main():
    players = {}
    for kind, name_key in (("skater", "skaterFullName"), ("goalie", "goalieFullName")):
        rows = fetch_all(kind)
        n = 0
        for r in rows:
            if r["playerId"] not in players:
                # Les gardiens n'ont pas toujours de positionCode
                pos = "G" if kind == "goalie" else r.get("positionCode")
                players[r["playerId"]] = {"id": r["playerId"], "name": r[name_key], "position": pos}
                n += 1
        print(f"{kind}: {len(rows)} lignes, {n} nouveaux joueurs", flush=True)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(sorted(players.values(), key=lambda p: p["id"]), ensure_ascii=False))
    print(f"{len(players)} joueurs au total -> {OUT}")


if __name__ == "__main__":
    main()
