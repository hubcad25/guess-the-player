"""Notoriété des joueurs : vues de leur article Wikipédia (anglais) sur les 12 derniers mois.

Usage : python pipeline/notoriety.py
Produit data/notoriety.json : {"8470171": {"article": "Maxime_Talbot", "views": 21593}, ...}
1. Wikidata (une requête SPARQL) : ID LNH (propriété P3522) → article Wikipédia anglais.
2. API des vues Wikimedia, un appel par article (~8 800 appels, ~10 par seconde).
"""
import datetime
import json
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"
OUT = DATA / "notoriety.json"
UA = {"User-Agent": "guess-the-player/0.1 (https://github.com/hubcad25/guess-the-player)"}
SPARQL = """SELECT ?id ?article WHERE {
  ?p wdt:P3522 ?id .
  ?article schema:about ?p ; schema:isPartOf <https://en.wikipedia.org/> .
}"""
VIEWS = "https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/{}/monthly/{}/{}"
DELAY = 0.1


def get_json(url):
    req = urllib.request.Request(url, headers={**UA, "Accept": "application/json"})
    for attempt in range(5):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            if e.code != 429 and e.code < 500:
                raise
            time.sleep(2 ** (attempt + 1))
    raise RuntimeError(f"échec : {url}")


def articles():
    url = "https://query.wikidata.org/sparql?" + urllib.parse.urlencode({"query": SPARQL})
    rows = get_json(url)["results"]["bindings"]
    return {
        int(r["id"]["value"]): urllib.parse.unquote(r["article"]["value"].rsplit("/", 1)[-1])
        for r in rows
        if r["id"]["value"].isdigit()
    }


def main():
    ours = [p["id"] for p in json.loads((DATA / "player_ids.json").read_text())]
    links = articles()
    # 12 mois complets se terminant le mois dernier
    first_of_month = datetime.date.today().replace(day=1)
    end = first_of_month - datetime.timedelta(days=1)
    start = (end.replace(day=1) - datetime.timedelta(days=334)).replace(day=1)
    span = (start.strftime("%Y%m%d"), end.strftime("%Y%m%d"))

    result = {}
    for i, pid in enumerate(ours, 1):
        article = links.get(pid)
        if not article:
            continue
        d = get_json(VIEWS.format(urllib.parse.quote(article, safe=""), *span))
        result[str(pid)] = {"article": article, "views": sum(x["views"] for x in d["items"]) if d else 0}
        if i % 500 == 0:
            print(f"[{i}/{len(ours)}]", flush=True)
        time.sleep(DELAY)
    OUT.write_text(json.dumps(result, ensure_ascii=False))
    print(f"{len(result)} joueurs avec article ({span[0]}–{span[1]}) -> {OUT}")


if __name__ == "__main__":
    main()
