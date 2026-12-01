"""Scrape les fiches joueurs de l'API LNH vers data/players/{id}.json.

Usage : python pipeline/scrape.py IDS.json [--force]
IDS.json : liste d'IDs ou d'objets {"id": ...}.
Reprend là où il s'est arrêté : les fiches déjà présentes sont sautées (sauf --force).
"""
import json
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

URL = "https://api-web.nhle.com/v1/player/{}/landing"
OUT = Path(__file__).resolve().parent.parent / "data" / "players"
DELAY = 1.0  # secondes entre requêtes
MAX_RETRIES = 6

SKATER_STATS = ["gamesPlayed", "goals", "assists", "points", "plusMinus", "pim"]
GOALIE_STATS = [
    "gamesPlayed", "wins", "losses", "otLosses", "ties", "goalsAgainstAvg", "savePctg", "shutouts",
    "goalsAgainst", "shotsAgainst", "timeOnIce",  # pour recalculer moyenne et % d'arrêts sur plusieurs équipes
]


def fetch(pid):
    req = urllib.request.Request(URL.format(pid), headers={"User-Agent": "guess-hockey-player"})
    for attempt in range(MAX_RETRIES):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            if e.code != 429 and e.code < 500:
                raise
            wait = int(e.headers.get("Retry-After") or 0) or 2 ** (attempt + 2)
            print(f"  {pid}: HTTP {e.code}, attente {wait}s", flush=True)
            time.sleep(wait)
        except urllib.error.URLError as e:
            wait = 2 ** (attempt + 2)
            print(f"  {pid}: {e.reason}, attente {wait}s", flush=True)
            time.sleep(wait)
    raise RuntimeError(f"{pid}: échec après {MAX_RETRIES} essais")


def txt(field):
    return field.get("default") if isinstance(field, dict) else field


def trim(d):
    goalie = d.get("position") == "G"
    stats = GOALIE_STATS if goalie else SKATER_STATS
    return {
        "id": d["playerId"],
        "firstName": txt(d.get("firstName")),
        "lastName": txt(d.get("lastName")),
        "sweaterNumber": d.get("sweaterNumber"),
        "position": d.get("position"),
        "shootsCatches": d.get("shootsCatches"),
        "birthDate": d.get("birthDate"),
        "birthCity": txt(d.get("birthCity")),
        "birthStateProvince": txt(d.get("birthStateProvince")),
        "birthCountry": d.get("birthCountry"),
        "heightCm": d.get("heightInCentimeters"),
        "heightIn": d.get("heightInInches"),
        "weightKg": d.get("weightInKilograms"),
        "weightLb": d.get("weightInPounds"),
        "draft": d.get("draftDetails"),
        "isActive": bool(d.get("isActive")),
        "inHHOF": bool(d.get("inHHOF")),
        "inTop100AllTime": bool(d.get("inTop100AllTime")),
        "headshot": d.get("headshot"),
        "awards": [
            {"trophy": txt(a["trophy"]), "seasons": [s["seasonId"] for s in a.get("seasons", [])]}
            for a in d.get("awards", [])
        ],
        "seasons": [
            {
                "season": s["season"],
                "gameType": "regular" if s.get("gameTypeId") == 2 else "playoffs",
                "league": s.get("leagueAbbrev"),
                "team": txt(s.get("teamName")),
                **{k: s[k] for k in stats if k in s},
            }
            for s in sorted(d.get("seasonTotals", []), key=lambda s: (s["season"], s.get("sequence", 0)))
        ],
    }


def main():
    args = sys.argv[1:]
    force = "--force" in args
    ids = [x["id"] if isinstance(x, dict) else x for x in json.load(open(args[0]))]
    OUT.mkdir(parents=True, exist_ok=True)
    for i, pid in enumerate(ids, 1):
        path = OUT / f"{pid}.json"
        if path.exists() and not force:
            continue
        d = fetch(pid)
        if d is None:
            print(f"[{i}/{len(ids)}] {pid}: introuvable", flush=True)
        else:
            p = trim(d)
            path.write_text(json.dumps(p, ensure_ascii=False))
            print(f"[{i}/{len(ids)}] {pid} {p['firstName']} {p['lastName']}", flush=True)
        time.sleep(DELAY)


if __name__ == "__main__":
    main()
