"""Calendrier du Daily : 4 joueurs par jour (un par niveau), les mêmes pour tout le monde.

Usage : python pipeline/daily.py
Produit data/daily.json : {"2026-12-01": {"easy": 8470171, "medium": ..., "hard": ..., "impossible": ...}, ...}
- Les dates déjà publiées ne changent jamais ; on ajoute seulement les jours manquants jusqu'à J+60.
- Niveaux = tranches du score `difficulty` de l'index (mêmes seuils que l'app, app/src/levels.js).
- Un joueur ne revient pas dans les 3 dernières années de calendrier.
- Tirage déterministe (graine = date + niveau) : relancer le script donne le même calendrier.
"""
import datetime
import json
import random
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"
OUT = DATA / "daily.json"
AHEAD = 60  # jours générés à l'avance
NO_REPEAT = 3 * 365 * 4
LEVELS = {"easy": (0, 25), "medium": (25, 55), "hard": (55, 85), "impossible": (85, 101)}


def main():
    index = json.loads((DATA / "index.json").read_text())
    calendar = json.loads(OUT.read_text()) if OUT.exists() else {}
    recent = [pid for day in calendar.values() for pid in day.values()][-NO_REPEAT:]
    today = datetime.date.today()
    added = 0
    for offset in range(AHEAD + 1):
        key = (today + datetime.timedelta(days=offset)).isoformat()
        if key in calendar:
            continue
        calendar[key] = {}
        for level, (lo, hi) in LEVELS.items():
            pool = sorted(p["id"] for p in index if lo <= p["difficulty"] < hi and p["id"] not in recent)
            pid = random.Random(f"{key}:{level}").choice(pool)
            calendar[key][level] = pid
            recent.append(pid)
        added += 1
    OUT.write_text(json.dumps(dict(sorted(calendar.items()))))
    print(f"{added} jours ajoutés, {len(calendar)} au total -> {OUT}")


if __name__ == "__main__":
    main()
