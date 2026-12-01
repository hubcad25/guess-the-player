"""Mise à jour quotidienne des données.

1. Rafraîchit la liste des joueurs (attrape les nouveaux joueurs LNH).
2. Scrape les fiches manquantes et re-scrape les joueurs actifs.
3. Reconstruit l'index, la notoriété (chaque semaine) et le score de difficulté.
4. Logos de la saison en cours, calendrier Daily.

Usage : python pipeline/update.py [--dry-run]
"""
import json
import subprocess
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = ROOT.parent / "data"


def run(script, *args):
    subprocess.run([sys.executable, str(ROOT / script), *args], check=True)


def to_update():
    ids = [p["id"] for p in json.loads((DATA / "player_ids.json").read_text())]
    missing, active = [], []
    for pid in ids:
        path = DATA / "players" / f"{pid}.json"
        if not path.exists():
            missing.append(pid)
        elif json.loads(path.read_text())["isActive"]:
            # Inclut ceux qui prennent leur retraite : la fiche passe à isActive=false et sort de la liste.
            active.append(pid)
    return missing, active


def main():
    dry = "--dry-run" in sys.argv
    run("list_players.py")
    missing, active = to_update()
    print(f"{len(missing)} fiches manquantes, {len(active)} joueurs actifs à rafraîchir", flush=True)
    if dry:
        return
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump(missing + active, f)
    run("scrape.py", f.name, "--force")
    run("build_index.py")
    # Vues Wikipédia : rafraîchies chaque semaine (~15 min), puis score de difficulté ajouté à l'index
    notoriety = DATA / "notoriety.json"
    if not notoriety.exists() or time.time() - notoriety.stat().st_mtime > 7 * 24 * 3600:
        run("notoriety.py")
    run("difficulty.py")
    run("team_logos.py")  # saison en cours + logos manquants
    run("daily.py")  # ajoute les jours manquants du calendrier Daily (les jours publiés ne changent pas)


if __name__ == "__main__":
    main()
