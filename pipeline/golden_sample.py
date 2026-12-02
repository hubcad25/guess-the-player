"""Échantillon du golden dataset : ~500 joueurs à étiqueter à la main (Easy / Medium / Hard / Impossible).

Usage : python pipeline/golden_sample.py   (après difficulty.py)
        python pipeline/golden_sample.py review   (lot de révision : 50 nouveaux joueurs, prédiction du modèle figée)
Produit validation/golden.json : {"players": [ids], "labels": {id: niveau}}.
- Tranches de score plus fines près de 0, là où passent les seuils des niveaux (app/src/levels.js).
- Tirage déterministe ; les étiquettes déjà faites sont gardées, on n'ajoute que les joueurs manquants.
- Étiquetage : page /label de l'app en dev (npm run dev), qui écrit les réponses dans ce fichier.
- Révision (/label?set=review) : 50 joueurs jamais vus, ~autant par niveau prédit ; on confirme ou corrige la
  prédiction (`review_pred`), réponses dans `review`. Mesure honnête du modèle actuel.
"""
import json
import random
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "validation" / "golden.json"
BINS = [(0, 3), (3, 6), (6, 10), (10, 15), (15, 25), (25, 40), (40, 60), (60, 85), (85, 101)]
PER_BIN = [50, 60, 60, 60, 60, 60, 50, 50, 50]
REVIEW = 50
LEVELS = {"easy": (0, 17), "medium": (17, 50), "hard": (50, 84), "impossible": (84, 101)}  # = app/src/levels.js


def review(index, golden):
    seen = set(golden["players"]) | set(golden.get("review_players", []))
    rng = random.Random(f"review:{len(seen)}")
    picked, pred = [], {}
    for k, (level, (lo, hi)) in enumerate(LEVELS.items()):
        pool = sorted(p["id"] for p in index if lo <= p["difficulty"] < hi and p["id"] not in seen)
        for pid in rng.sample(pool, REVIEW // len(LEVELS) + (k < REVIEW % len(LEVELS))):
            picked.append(pid)
            pred[str(pid)] = level
    golden["review_players"] = rng.sample(picked, len(picked))
    golden["review_pred"] = pred
    golden["review"] = {}


def main():
    index = json.loads((ROOT / "data" / "index.json").read_text())
    golden = json.loads(OUT.read_text()) if OUT.exists() else {"players": [], "labels": {}}
    if sys.argv[1:] == ["review"]:
        review(index, golden)
        OUT.write_text(json.dumps(golden, indent=1))
        print(f"{len(golden['review_players'])} joueurs à réviser -> /label?set=review")
        return
    taken = set(golden["players"])
    for (lo, hi), n in zip(BINS, PER_BIN):
        pool = sorted(p["id"] for p in index if lo <= p["difficulty"] < hi)
        have = sum(1 for p in index if p["id"] in taken and lo <= p["difficulty"] < hi)
        rest = [pid for pid in pool if pid not in taken]
        golden["players"] += random.Random(f"golden:{lo}").sample(rest, max(0, n - have))
    golden["players"] = random.Random("order").sample(golden["players"], len(golden["players"]))
    OUT.write_text(json.dumps(golden, indent=1))
    print(f"{len(golden['players'])} joueurs, {len(golden['labels'])} étiquetés -> {OUT}")


if __name__ == "__main__":
    main()
