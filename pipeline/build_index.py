"""Construit data/index.json à partir des fiches de data/players/.

Applique aussi la table de normalisation des ligues (pipeline/leagues.csv) et la publie
pour l'app en data/leagues.json : {"WHL": [[from, to, famille, nom], ...], ...}.
"""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = ROOT.parent / "data"


def load_leagues():
    table = {}
    with open(ROOT / "leagues.csv", newline="") as f:
        for r in csv.DictReader(f):
            span = [int(r["from"]) if r["from"] else None, int(r["to"]) if r["to"] else None]
            table.setdefault(r["raw"], []).append([*span, r["family"], r["name"]])
    return table


LEAGUES = load_leagues()


def league(raw, season):
    """(famille, nom normalisé) d'un sigle brut ; les sigles ambigus dépendent de l'année de début de saison."""
    year = season // 10000
    for start, end, family, name in LEAGUES.get(raw, []):
        if (start is None or year >= start) and (end is None or year <= end):
            return family, name
    return "other", raw


def entry(p):
    reg = [s for s in p["seasons"] if s["gameType"] == "regular"]
    nhl = [s for s in reg if s["league"] == "NHL"]
    goalie = p["position"] == "G"
    draft = p.get("draft") or {}
    return {
        "id": p["id"],
        "name": f"{p['firstName']} {p['lastName']}",
        "position": p["position"],
        "isActive": p["isActive"],
        "firstSeason": min((s["season"] for s in nhl), default=None),
        "lastSeason": max((s["season"] for s in nhl), default=None),
        "nhlGP": sum(s.get("gamesPlayed", 0) for s in nhl),
        "nhlPoints": None if goalie else sum(s.get("points", 0) for s in nhl),
        "nhlWins": sum(s.get("wins", 0) for s in nhl) if goalie else None,
        "birthCountry": p["birthCountry"],
        "nhlTeams": sorted({s["team"] for s in nhl}),
        "leagues": sorted({league(s["league"], s["season"])[1] for s in reg if s["league"]}),
        "families": sorted({league(s["league"], s["season"])[0] for s in reg if s["league"]}),
        "draftYear": draft.get("year"),
        "draftRound": draft.get("round"),
        "inHHOF": p["inHHOF"],
        "inTop100AllTime": p["inTop100AllTime"],
        "trophies": sum(len(a["seasons"]) for a in p["awards"]),
    }


def main():
    players = [json.loads(f.read_text()) for f in sorted((DATA / "players").glob("*.json"))]
    index = sorted((entry(p) for p in players), key=lambda e: e["name"])
    (DATA / "index.json").write_text(json.dumps(index, ensure_ascii=False))
    (DATA / "leagues.json").write_text(json.dumps(LEAGUES, ensure_ascii=False))
    print(f"{len(index)} joueurs dans l'index")


if __name__ == "__main__":
    main()
