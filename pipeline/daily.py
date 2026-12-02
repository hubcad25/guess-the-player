"""Calendrier du Daily : 4 joueurs par jour (un par niveau), les mêmes pour tout le monde.

Usage : python pipeline/daily.py
Produit data/daily.json : {"2026-12-01": {"easy": 8470171, "medium": ..., "hard": ..., "impossible": ...}, ...}
- Les jours passés et aujourd'hui ne changent jamais ; les jours futurs (pas encore visibles) sont refaits à chaque
  passage, pour suivre le modèle de difficulté et les seuils actuels. Calendrier généré jusqu'à J+60.
- Niveaux = tranches du score `difficulty` de l'index (mêmes seuils que l'app, app/src/levels.js).
- Un joueur ne revient pas dans les 3 dernières années de calendrier.
- Tirage déterministe (graine = SEED + date + niveau) : relancer le script donne le même calendrier.
"""
import datetime
import json
import random
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"
OUT = DATA / "daily.json"
AHEAD = 60  # jours générés à l'avance
NO_REPEAT = 3 * 365 * 4
SEED = 2  # à changer pour refaire tout le calendrier (ex. joueurs dévoilés)
LEVELS = {"easy": (0, 17), "medium": (17, 50), "hard": (50, 84), "impossible": (84, 101)}


def main():
    index = json.loads((DATA / "index.json").read_text())
    today = datetime.date.today()
    calendar = json.loads(OUT.read_text()) if OUT.exists() else {}
    calendar = {day: picks for day, picks in calendar.items() if day <= today.isoformat()}
    recent = [pid for day in sorted(calendar) for pid in calendar[day].values()][-NO_REPEAT:]
    added = 0
    for offset in range(AHEAD + 1):
        key = (today + datetime.timedelta(days=offset)).isoformat()
        if key in calendar:
            continue
        calendar[key] = {}
        for level, (lo, hi) in LEVELS.items():
            pool = sorted(p["id"] for p in index if lo <= p["difficulty"] < hi and p["id"] not in recent)
            pid = random.Random(f"{SEED}:{key}:{level}").choice(pool)
            calendar[key][level] = pid
            recent.append(pid)
        added += 1
    OUT.write_text(json.dumps(dict(sorted(calendar.items()))))
    print(f"{added} jours ajoutés, {len(calendar)} au total -> {OUT}")


if __name__ == "__main__":
    main()
