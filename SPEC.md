# SPEC — Guess Hockey Player

## Vision long terme
- Cibles : comptes utilisateurs, daily challenge avec classement, profil (équipes, saisons suivies) qui ajuste la difficulté, historique des parties.
- Chaque choix d'architecture doit laisser la place à un backend plus tard (auth, scores, validation des réponses).

## Concept
- Afficher la carrière d'un joueur (saisons, ligues, équipes, stats) sans son nom.
- Le joueur devine qui c'est.
- Stack : web simple, HTML/JS/React.

## Source de données
- API LNH non officielle (`api-web.nhle.com`, `api.nhle.com/stats/rest`).
- Couverture : seulement les joueurs avec ≥ 1 match LNH (~7 897 patineurs + ~901 gardiens, depuis 1917).
- Les fiches incluent tout le parcours : junior, AHL, NCAA, Europe, KHL, international.
- Limite : seuls les trophées LNH (pas de trophées junior ni de matchs des étoiles).
- Rate limit non publié, mais des 429 ont déjà été observés.

## Pipeline
1. **Liste** : récupérer tous les IDs via `stats/rest/en/{skater,goalie}/summary?isAggregate=true`.
2. **Fiches** : scrape de `/v1/player/{id}/landing` pour chaque ID.
   - Lent : ~1 req/s, max 2-3 en parallèle, attente et nouvel essai sur 429.
   - Reprend là où il s'est arrêté s'il est interrompu.
   - Pas de contournement (rotation d'IP, proxys).
3. **Index** : construit à partir des fiches (voir « Index — champs »).
   - **Normalisation des ligues** : l'API utilise des noms incohérents (ex. `Czechia` / `CzRep` / `Czech-2`, `KHL` / `Rus-KHL`).
   - Table `pipeline/leagues.csv` : sigle brut, années (pour les sigles ambigus : WHL pro avant 1975 / junior après, WCHL…), famille, nom normalisé. ~85 sigles principaux classés ; les autres (~1 300, surtout junior/amateur) → famille `other`, nom brut.
   - `build_index.py` l'applique (champs `leagues` normalisés et `families` de l'index) et la publie en `data/leagues.json` pour l'app.
   - Les fiches gardent le nom brut.
4. **Mise à jour** : quotidienne, toute l'année, via GitHub Action.
   - Re-scrape seulement les joueurs `isActive = true`.

## Automatisation (GitHub Actions)
- `pipeline/update.py` : liste des joueurs → fiches manquantes + joueurs actifs (`--force`) → index.
- `pipeline/team_logos.py` → `data/team_logos.json` (nom du logo de l'époque par saison et par équipe, d'après le classement de fin de saison) + `data/logos/*.svg` (hébergés chez nous, allégés). `update.py` recalcule la saison en cours et télécharge les logos manquants. `pipeline/trophies.py` → `app/public/trophies/` : images des trophées détourées (fond noir retiré), livrées avec l'app (lancé à la main, rarement). Détourage par IA (`rembg`, modèle isnet-general-use) si installé, sinon règles ; à lancer dans un venv avec `rembg[cpu] scipy`. Coupe Stanley : photo Wikimedia Commons déjà transparente (CC BY 3.0, crédit dans le pied de page).
- `.github/workflows/update-data.yml` : tous les jours à 9 h UTC, lance `update.py` et réécrit la branche `data` (un seul commit, force-push).
- `.github/workflows/deploy.yml` : à chaque push sur `main` ou après une mise à jour réussie, build de l'app + copie de `data/` + publication sur GitHub Pages (`404.html` = `index.html` pour les routes).
- **Bootstrap** : la branche `data` est poussée une première fois depuis le scrape complet local.
- **À régler** : sur GitHub Pages sans domaine perso, le site vit sous `/<repo>/` ; l'app utilise des chemins absolus (`/data/...`), donc il faut soit un domaine perso, soit configurer un `base` Vite + `basename` du routeur.

## Stockage
- Branche git `data` séparée, réécrite à chaque mise à jour, sans historique.
- Fichiers JSON statiques : `index.json` + un fichier par joueur.
- Aucun appel à l'API depuis l'app : l'app lit seulement ces JSON.

## Fiche joueur — champs
- **Identité** : ID, prénom, nom, numéro, position, tir/attrape.
- **Naissance** : date, ville, province/état, pays.
- **Physique** : taille (cm, po), poids (kg, lb).
- **Carrière** : repêchage (année, équipe, ronde, rang), trophées (par saison), `inHHOF`, `inTop100AllTime`, `isActive`.
- **Saisons** (régulière + séries) : saison, ligue, équipe, MJ, B, A, PTS, +/-, PUN.
  - Gardiens : leurs stats propres.
- **Photo** : URL `headshot`, affichée seulement à la révélation.

## Index — champs
- Sert à : filtrer pour les modes de jeu, autocomplétion des réponses, recherche pour les challenges.
- Chargé au démarrage de l'app (~2 Mo brut, ~400 Ko gzip).
- **Pour deviner** : ID, nom complet.
- **Filtres de carrière** : position, `isActive`, première/dernière saison, MJ LNH, points LNH (victoires pour les gardiens).
- **Filtres de parcours** : pays de naissance, équipes LNH, ligues jouées, année/ronde de repêchage.
- **Filtres de prestige** : HOF, Top 100, nombre de trophées.

## Design UI
- Principe : tableau dense une ligne par saison (esprit hockeydb) sur un endos de carte O-Pee-Chee. Pas une copie de hockeydb.
- **Couleurs** : fond carton crème, encre bleu marine, un seul accent rouge brique. Pas de liens bleus ni d'en-têtes gris.
- **Typo** : condensée pour les titres (ex. Barlow Condensed), monospace pour les stats (ex. IBM Plex Mono).
- **Mise en page** : cadre de carte, bloc bio en haut (taille, poids, tir, repêchage, naissance). Saisons LNH en gras, autres ligues en encre plus pâle.
- **Révélation** : la carte se retourne et montre la photo, le nom et les trophées.
- À éviter : dégradés, emojis, cartes arrondies avec ombre, Inter partout.
- **Langue** : toute l'interface est en anglais (trophées inclus).
- **Panneau de réponse** toujours accessible : colonne fixe à droite sur grand écran, barre fixée en bas sur mobile.
- **Téléphone** : pas de débordement de page ; bio sur 2 colonnes ; tableau complet en plus petit (12 px), défilement horizontal dans la carte, saison courte (« 05-06 »). Noms d'équipe LNH jamais coupés ; barre de réponse fixée en bas.
- **Tournois internationaux** (Mondiaux, JO, Mondial junior, etc.) retirés du tableau : ils révèlent le pays.

## Publicité (Google AdSense)
- Petites pubs, placées hors de la carte pour ne pas gêner le jeu.
- Exige un domaine à soi (un sous-domaine `github.io` est généralement refusé).
- Exige une page de politique de confidentialité et une bannière de consentement aux cookies (Loi 25 au Québec, Google exige un CMP certifié pour les visiteurs UE/UK).
- AdSense peut refuser un site avec peu de contenu textuel.
- **Risque** : les données et photos viennent de la LNH ; les monétiser peut poser un problème de droits.

## Navigation
- Barre en haut, sections avec leur URL (React Router) :
  - `/` : Daily (page d'accueil).
  - `/challenge` : chercher un joueur et créer un lien.
  - `/profile` : profil (V1.5).
  - `/play` (joueur au hasard) : retiré de la V1.
- `/c/<code>` : jouer un challenge reçu.
- **Recherche** dans l'en-tête (clavier ↑ ↓ Entrée) → `/player/<id>` : fiche complète avec le nom, et bouton « Challenge a friend with this player » (`/challenge?player=<id>`).
- **Hébergement** : site statique avec routes côté client → prévoir un fallback vers `index.html` (ex. `404.html` sur GitHub Pages).

## Portée des versions
- **V1** : Daily (page d'accueil) + Challenge a friend. Pas de mode « Play » au hasard.
- **V1.5** : Profil (difficulté personnalisée).
- **Plus tard, selon le trafic** : séries de joueurs avec score, classements, comptes.

## Difficulté
- **Score continu 0-100 par joueur** (100 = très difficile), calculé dans le pipeline et stocké dans l'index. Pas de paliers arbitraires.
- **Couche commune : notoriété** (`pipeline/difficulty.py`, ajoute `difficulty` à l'index) :
  - Critère « connu du public » : vues Wikipédia anglaises sur 12 mois (`pipeline/notoriety.py`, lien via Wikidata P3522 ; 8 784 / 8 823 joueurs). Rafraîchies chaque semaine.
  - Prédiction de log(1 + vues) par régression : production (rang dans la position F/D/G), log matchs LNH, log trophées, Temple, Top 100, oubli log(1 + années) × log(1 + matchs) (l'oubli pèse selon la taille de la carrière). R² ≈ 0,66.
  - Notoriété = 0,5 × vues réelles + 0,5 × vues prédites ; 0,15 / 0,85 si l'article est un homonyme (titre « Nom_(ice_hockey,_born_…) », vues gonflées par l'autre) ; prédiction seule sans article. Difficulté = 100 × (1 − r^2,5), r = rang centile de la notoriété parmi les 8 823 joueurs : la majorité est poussée vers 100, seuls les joueurs vraiment connus ont un score bas (actif de 5 matchs ≈ 68).
  - Pourquoi pas une FA : 2 facteurs (volume : vues/matchs/production ; prestige : trophées/Temple/Top 100), et un seul facteur dégénère (cas de Heywood sur la production, r = 0,95 avec les matchs).
  - Récence : log(1 + années) choisi (R² 0,602, racine 0,608, linéaire 0,565).
  - Oubli des fans en plus : notoriété − 0,15 × log(1 + années)² (continu, sans seuil ; plus un joueur est ancien, plus il est difficile), sauf Temple / Top 100. Réglé à l'œil : joueur moyen (300-700 PJ) fini vers 1985 ≈ 85, 1995 ≈ 77, 2005 ≈ 68, 2015 ≈ 47.
- **UI** : on n'affiche pas le score, seulement le niveau : Easy (0-25), Medium (25-50), Hard (50-85), Impossible (85-100), précédé de « Difficulty ». Seuils dans `app/src/levels.js` et `pipeline/daily.py`. Affiché sur la page Challenge et la page joueur.
- **Couche perso : familiarité (V1.5, profil)** : un joueur passé par une équipe suivie pendant des saisons suivies devient plus facile, pondéré par les matchs joués avec cette équipe à ces années-là.
- **Usage** :
  - Daily : 4 joueurs par jour, un par niveau, choisis sur la notoriété seule (scores comparables entre joueurs).
  - Challenge a friend : affiche la difficulté du joueur choisi (ex. « 72/100 »).

## App (hors pipeline)
- **Challenge entre amis** : flux principal = on pense à un joueur (« ah oui, lui ! »), on le cherche par son nom, puis on l'envoie à un ami.
  1. Page/mode « Create a challenge » : recherche par nom dans l'index (homonymes distingués par position et années).
  2. Choix des champs à cacher : tuiles cliquables montrant la vraie valeur (Position : Center…), tuile en pointillé « Hidden » quand cachée ; « Show all » / « Hide all ». Tout est visible par défaut.
  3. Copie du lien `/c/<code>` : code court encodé (ID + champs masqués + somme de contrôle). Un lien modifié à la main est refusé. Pas une vraie sécurité : le nom reste lisible dans le navigateur.
  - Fait : page `/challenge` complète.
- **Bio masquée par défaut** : position, tir, taille, poids, naissance, repêchage. Chaque champ se débloque pendant la partie ; le nombre de déblocages s'affiche au score.
- **Révélation** : la carte garde la carrière et ajoute en haut la photo, le nom, le numéro et les trophées.
- **Échanges en cours de saison** : saison écrite une seule fois pour les équipes de la même saison et ligue, puis une ligne discrète « N teams total ».
  - Gardiens : la moyenne et le % d'arrêts du total exigent buts accordés, tirs reçus et temps de jeu par équipe (`goalsAgainst`, `shotsAgainst`, `timeOnIce`), maintenant gardés par `scrape.py`. **À faire après le scrape complet : re-scraper les ~900 gardiens** (`--force`, ~15 min).
- **Hockey mineur retiré** : saisons où le joueur avait moins de 16 ans au 15 septembre (bantam, peewee, midget…), filtre par âge plutôt que par ligue. Jamais affiché.
- **Coupe Memorial** : pas une ligne à part ; ligne « Memorial Cup » (séries seulement) sous la saison junior de la même équipe.
- **Familles de ligues** (pastille pleine, sans légende ; libellé au survol) : NHL (marine) > Major pro WHA/KHL + anciennes majeures (bordeaux) > AHL (vert) > pro européennes, toutes divisions (bleu-vert) > junior majeur canadien CHL (orange brûlé) = NCAA (prune) > le reste (contour pâle, pas mis de l'avant). Source : `pipeline/leagues.csv`.
- Logo de l'équipe à l'époque devant chaque saison LNH. Trophées (images) sur la ligne de la saison où ils ont été gagnés, visibles pendant la partie ; aussi dans l'en-tête après la révélation.

## Profil joueur (à venir)
- Le joueur décrit ce qu'il connaît : équipes préférées, saisons suivies et à quel point (ex. 2005-2015 « beaucoup »), ligues suivies (junior, NCAA, Europe).
- Sert à ajuster la difficulté : un joueur obscur d'une équipe suivie = plus facile qu'un joueur obscur d'ailleurs.
- **Stockage** : localStorage au début (aucun compte). Lié à un compte seulement si le backend du daily challenge existe.
- **Impact sur l'index** : il faut savoir quand un joueur était avec chaque équipe, donc ajouter les paires équipe LNH + saisons (ex. `[{"team": "PIT", "from": 2005, "to": 2011}]`) au lieu de la simple liste `nhlTeams`.

## Daily challenge
- Même joueur pour tout le monde chaque jour, et classement contre les autres joueurs du jour.
- **Choix des joueurs du jour** : `pipeline/daily.py` → `data/daily.json` ({date: {easy, medium, hard, impossible}}), jours ajoutés jusqu'à J+60, dates publiées jamais modifiées, tirage déterministe, pas de répétition sur 3 ans.
- **Fait (V1, sans backend)** : page d'accueil `/`, « Daily · Tuesday, December 1, 2026 » (pas de numéro), onglets Easy / Medium / Hard / Impossible (ouvre le premier pas encore joué, résultat affiché dans l'onglet), date en heure de l'Est, chaque partie gardée dans le navigateur, une partie par niveau et par jour, « New players in X h » quand les 4 sont faits.
- **Classement** : exige un backend (le reste du site est statique). Options gratuites : Supabase, Firebase ou Cloudflare Workers + D1.
- Identité : pseudo anonyme sans compte, au moins au début.
- **Anti-triche** : la fiche du joueur contient son nom, donc visible dans le navigateur. Pour un classement crédible, il faut valider la réponse côté serveur et ne pas envoyer le nom au client avant la fin.

## Ordre de réalisation
1. **Scrape échantillon** : ~50 joueurs variés (vedette, obscur, gardien, ancien, actif) pour valider le format des fiches et de l'index.
2. **UI de base** : afficher une fiche à deviner + la révélation, sur l'échantillon.
3. **Scrape complet** : ~2 h 30, tourne en arrière-plan pendant le travail sur l'UI.
4. **Modes de jeu et difficulté** : réglés sur les vraies données.
5. **Mise à jour quotidienne et branche `data`** : en dernier, quand le reste est stable.

## Questions ouvertes
- Pubs : nom de domaine, et vérifier les conditions d'utilisation de la LNH (données et photos) avant de monétiser.
- Valider le score de difficulté avec des étiquettes « je connais / je connais pas » (plus tard).
