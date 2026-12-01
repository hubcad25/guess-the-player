"""Calendrier du Daily : un joueur par jour, le même pour tout le monde.

Usage : python pipeline/daily.py
Produit data/daily.json : {"2026-12-01": 8470171, ...}
- Les dates déjà publiées ne changent jamais ; on ajoute seulement les jours manquants jusqu'à J+60.
- Difficulté croissante dans la semaine : lundi facile → dimanche difficile (tranches de `difficulty` de l'index).
- Un joueur ne revient pas dans les 3 dernières années de calendrier.
- Tirage déterministe (graine = date) : relancer le script donne le même calendrier.
"""
import datetime
import json
import random
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"
OUT = DATA / "daily.json"
AHEAD = 60  # jours générés à l'avance
NO_REPEAT = 3 * 365
# Tranche de difficulté (0-100) par jour de la semaine, lundi = 0
BANDS = [(0, 20), (20, 40), (40, 55), (55, 70), (70, 82), (82, 92), (92, 99)]


def difficulty(index):
    """Score de l'index s'il existe ; sinon repli provisoire : rang inverse des matchs LNH."""
    if all("difficulty" in p for p in index):
        return {p["id"]: p["difficulty"] for p in index}
    ranked = sorted(index, key=lambda p: -p["nhlGP"])
    return {p["id"]: 100 * i / len(ranked) for i, p in enumerate(ranked)}


def main():
    index = json.loads((DATA / "index.json").read_text())
    score = difficulty(index)
    calendar = json.loads(OUT.read_text()) if OUT.exists() else {}
    today = datetime.date.today()
    recent = list(calendar.values())[-NO_REPEAT:]
    added = 0
    for offset in range(AHEAD + 1):
        day = today + datetime.timedelta(days=offset)
        key = day.isoformat()
        if key in calendar:
            continue
        lo, hi = BANDS[day.weekday()]
        pool = sorted(pid for pid, d in score.items() if lo <= d < hi and pid not in recent)
        pid = random.Random(key).choice(pool)
        calendar[key] = pid
        recent.append(pid)
        added += 1
    OUT.write_text(json.dumps(dict(sorted(calendar.items()))))
    print(f"{added} jours ajoutés, {len(calendar)} au total -> {OUT}")


if __name__ == "__main__":
    main()
