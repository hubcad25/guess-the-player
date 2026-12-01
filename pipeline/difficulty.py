"""Score de difficulté 0-100 de chaque joueur (100 = très difficile), ajouté à data/index.json.

Usage : python pipeline/difficulty.py   (après build_index.py et notoriety.py)

Les vues Wikipédia servent de critère « connu du public » :
1. On prédit log(1 + vues) à partir de la carrière : production (rang dans la position), matchs LNH,
   trophées, Temple, Top 100, et l'oubli log(1 + années depuis la dernière saison LNH) × log(1 + matchs) :
   l'oubli pèse selon la taille de la carrière, pour qu'un joueur actif de 5 matchs ne soit pas jugé connu
   simplement parce qu'il est récent.
2. Notoriété = mélange des vues réelles et des vues prédites, qui stabilisent les cas bruités.
   Poids des vues : VIEWS_WEIGHT, ou HOMONYM_WEIGHT si l'article a un titre d'homonyme
   (ex. « Matt_Murray_(ice_hockey,_born_1998) ») : ses vues sont gonflées par les gens qui cherchent l'autre.
   Sans article : prédiction seule.
3. Oubli des fans : au-delà de FORGET_AFTER ans sans jouer, la notoriété baisse encore de
   FORGET × (log(1 + années) − log(1 + FORGET_AFTER)). Les membres du Temple et du Top 100 en sont exemptés.
   Les vues Wikipédia sous-estiment cet oubli (ex. bons joueurs des années 80 comme Al Secord).
4. Difficulté = 100 × (1 − r^SKEW), r = rang centile de la notoriété (1 = le plus connu).
   SKEW > 1 pousse la majorité vers 100 : seuls les joueurs vraiment connus ont un score bas.
"""
import datetime
import json
from pathlib import Path

import numpy as np

DATA = Path(__file__).resolve().parent.parent / "data"
VIEWS_WEIGHT = 0.5
HOMONYM_WEIGHT = 0.15
SKEW = 2.5
FORGET = 1.5
FORGET_AFTER = 15


def rank_pct(values):
    order = values.argsort(kind="stable")
    ranks = np.empty(len(values))
    ranks[order] = np.arange(len(values))
    return ranks / (len(values) - 1)


def main():
    index = json.loads((DATA / "index.json").read_text())
    views = json.loads((DATA / "notoriety.json").read_text())
    year = datetime.date.today().year

    group = np.array(["G" if p["position"] == "G" else "D" if p["position"] == "D" else "F" for p in index])
    prod = np.array([(p["nhlWins"] if p["position"] == "G" else p["nhlPoints"]) or 0 for p in index], float)
    prod_pct = np.zeros(len(index))
    for g in ("F", "D", "G"):
        mask = group == g
        prod_pct[mask] = rank_pct(prod[mask])
    last = np.array([(p["lastSeason"] or 0) // 10000 for p in index])
    years = np.where([p["isActive"] for p in index], 0, np.clip(year - last, 0, None))
    features = np.column_stack([
        np.ones(len(index)),
        prod_pct,
        np.log1p([p["nhlGP"] for p in index]),
        np.log1p([p["trophies"] for p in index]),
        [p["inHHOF"] for p in index],
        [p["inTop100AllTime"] for p in index],
        np.log1p(years) * np.log1p([p["nhlGP"] for p in index]),
    ]).astype(float)

    has_article = np.array([str(p["id"]) in views for p in index])
    log_views = np.array([np.log1p(views.get(str(p["id"]), {}).get("views", 0)) for p in index])
    coef, *_ = np.linalg.lstsq(features[has_article], log_views[has_article], rcond=None)
    predicted = features @ coef

    homonym = np.array(["_(" in views.get(str(p["id"]), {}).get("article", "") for p in index])
    weight = np.where(homonym, HOMONYM_WEIGHT, VIEWS_WEIGHT) * has_article
    notoriety = weight * log_views + (1 - weight) * predicted
    legend = np.array([p["inHHOF"] or p["inTop100AllTime"] for p in index])
    notoriety -= FORGET * np.clip(np.log1p(years) - np.log1p(FORGET_AFTER), 0, None) * ~legend
    difficulty = np.round(100 * (1 - rank_pct(notoriety) ** SKEW)).astype(int)

    for p, d in zip(index, difficulty):
        p["difficulty"] = int(d)
    (DATA / "index.json").write_text(json.dumps(index, ensure_ascii=False))
    r2 = 1 - ((log_views - predicted)[has_article] ** 2).sum() / ((log_views[has_article] - log_views[has_article].mean()) ** 2).sum()
    print(f"{len(index)} joueurs ; R² de la prédiction des vues : {r2:.2f}")


if __name__ == "__main__":
    main()
