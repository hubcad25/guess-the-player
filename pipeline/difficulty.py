"""Score de difficulté 0-100 de chaque joueur (100 = très difficile), ajouté à data/index.json.

Usage : python pipeline/difficulty.py   (après build_index.py et notoriety.py)

Régression logistique ordinale (Easy < Medium < Hard < Impossible) entraînée sur le golden dataset
(validation/golden.json : `labels` de l'utilisateur + `claude_grid`), avec la grille rôle × époque de SPEC.md.
- Variables : vues Wikipédia, époque (milieu de carrière, années depuis la fin), trophées individuels majeurs,
  Coupes, Temple, Top 100, matchs, saisons complètes, séries, production / meilleure saison / points par match
  (rang centile dans la position F/D/G), minutes de pénalité, ronde de repêchage.
- Pourquoi ce modèle : en validation croisée sur les étiquettes de l'utilisateur, 77 % de niveaux exacts et 99 % à un
  niveau près, corrélation de rang 0,88 (ancien score : 0,82). Le boosting ordinal fait 79 % exact mais classe moins
  bien (0,86) ; les interactions (vues × actif, trophées × époque…) n'apportent rien. Les étapes : SPEC.md.
- Score = 100 × niveau attendu / 3 (somme des probabilités des niveaux) : seuils des niveaux à 17 / 50 / 84
  (app/src/levels.js, pipeline/daily.py).
"""
import json
from pathlib import Path

import numpy as np
from scipy.optimize import minimize

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
GOLDEN = ROOT / "validation" / "golden.json"
LEVELS = ["easy", "medium", "hard", "impossible"]
L2 = 1.0
MAJOR = {
    "Hart Memorial Trophy", "Ted Lindsay Award", "Art Ross Trophy", "Maurice “Rocket” Richard Trophy",
    "James Norris Memorial Trophy", "Vezina Trophy", "Frank J. Selke Trophy", "Calder Memorial Trophy",
    "Conn Smythe Trophy",
}
POSITION_RANKED = ("prod", "ppg", "peak")


def rank_pct(values):
    order = values.argsort(kind="stable")
    ranks = np.empty(len(values))
    ranks[order] = np.arange(len(values))
    return ranks / (len(values) - 1)


def player_features(p, card, views, year):
    nhl = [s for s in card["seasons"] if s["league"] == "NHL"]
    regular = [s for s in nhl if s["gameType"] == "regular"]
    goalie = p["position"] == "G"
    prod = (p["nhlWins"] if goalie else p["nhlPoints"]) or 0
    gp = p["nhlGP"] or 0
    last = (p["lastSeason"] or 0) // 10000
    article = views.get(str(p["id"]), {})
    return {
        "views": np.log1p(article.get("views", 0)),
        "homonym": int("_(" in article.get("article", "")),
        "mid_career": ((p["firstSeason"] or 0) // 10000 + last) / 2,
        "years": 0 if p["isActive"] else np.log1p(max(year - last, 0)),
        "active": int(p["isActive"]),
        "major": np.log1p(sum(len(a["seasons"]) for a in card["awards"] if a["trophy"] in MAJOR)),
        "cups": sum(len(a["seasons"]) for a in card["awards"] if a["trophy"] == "Stanley Cup"),
        "hof": int(p["inHHOF"]),
        "top100": int(p["inTop100AllTime"]),
        "gp": np.log1p(gp),
        "full_seasons": sum(1 for s in regular if s["gamesPlayed"] >= 60),
        "playoff_gp": np.log1p(sum(s["gamesPlayed"] for s in nhl if s["gameType"] == "playoffs")),
        "pim": np.log1p(sum(s.get("pim") or 0 for s in regular)),
        "draft_round": p["draftRound"] or 12,
        "goalie": int(goalie),
        "defense": int(p["position"] == "D"),
        "prod": prod,
        "ppg": prod / gp if gp else 0,
        "peak": max([(s.get("wins") if goalie else s.get("points")) or 0 for s in regular] or [0]),
    }


def feature_matrix(index, views, year):
    rows = [player_features(p, json.loads((DATA / "players" / f"{p['id']}.json").read_text()), views, year) for p in index]
    names = list(rows[0])
    X = np.array([[r[k] for k in names] for r in rows], float)
    group = np.array(["G" if p["position"] == "G" else "D" if p["position"] == "D" else "F" for p in index])
    for k in POSITION_RANKED:
        col = names.index(k)
        for g in ("F", "D", "G"):
            mask = group == g
            X[mask, col] = rank_pct(X[mask, col])
    return X, names


def fit_ordinal(X, y, l2=L2):
    """Logit ordinal : P(niveau ≤ k) = σ(seuil_k − X·β), variables standardisées, pénalité L2 sur β."""
    mu, sd = X.mean(0), X.std(0) + 1e-9
    Z = (X - mu) / sd
    k = Z.shape[1]

    def unpack(w):
        return w[:k], np.concatenate([[w[k]], w[k] + np.cumsum(np.exp(w[k + 1:]))])

    def probs(Zn, beta, cuts):
        cdf = 1 / (1 + np.exp(-(cuts[None, :] - (Zn @ beta)[:, None])))
        return np.diff(np.column_stack([np.zeros(len(Zn)), cdf, np.ones(len(Zn))]), axis=1)

    def nll(w):
        beta, cuts = unpack(w)
        return -np.log(np.clip(probs(Z, beta, cuts)[np.arange(len(y)), y], 1e-12, None)).sum() + l2 * (beta ** 2).sum()

    beta, cuts = unpack(minimize(nll, np.zeros(k + len(LEVELS) - 1), method="L-BFGS-B").x)
    return lambda Xn: probs((Xn - mu) / sd, beta, cuts), beta


def main():
    import datetime

    index = json.loads((DATA / "index.json").read_text())
    views = json.loads((DATA / "notoriety.json").read_text())
    golden = json.loads(GOLDEN.read_text())
    X, names = feature_matrix(index, views, datetime.date.today().year)

    pos = {p["id"]: i for i, p in enumerate(index)}
    labels = {**golden["claude_grid"], **golden["labels"]}
    train = [(pos[int(i)], LEVELS.index(l)) for i, l in labels.items() if int(i) in pos]
    predict, beta = fit_ordinal(X[[i for i, _ in train]], np.array([l for _, l in train]))
    expected = predict(X) @ np.arange(len(LEVELS))
    difficulty = np.round(100 * expected / (len(LEVELS) - 1)).astype(int)

    for p, d in zip(index, difficulty):
        p["difficulty"] = int(d)
    (DATA / "index.json").write_text(json.dumps(index, ensure_ascii=False))
    print(f"{len(index)} joueurs ; modèle entraîné sur {len(train)} étiquettes")
    print("poids (+ = plus difficile) : " + ", ".join(f"{n} {b:+.2f}" for n, b in sorted(zip(names, beta), key=lambda x: -abs(x[1]))[:6]))


if __name__ == "__main__":
    main()
