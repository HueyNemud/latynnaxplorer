# latynnaxplorer

Exploration visuelle des annuaires commerciaux parisiens traités par la
chaîne soduco (`../latynnaextract`). Un site statique : chaque
annuaire est un fichier, téléchargé quand on en a besoin, et interrogé dans
le navigateur (`lib/query/`). La sélection s'affiche dans la vue Liste, sous
la barre de la sélection, avec à gauche les facettes de structure (volumes et
rubriques à cocher) ; interface en composants et jetons de
[Radix Themes](https://www.radix-ui.com/themes).

## Lancement

Prérequis : Node 26, pnpm 12, et un volume dans `data/<volume>/` (voir
[Données](#données)).

```bash
pnpm install
pnpm volume:export data/1807   # public/volumes/<volume>.json et index.json
pnpm links:export ../latynnaextract/annuaires/alignments/<A>__<B>.splink.csv
pnpm dev                       # site sur http://localhost:3000
```

L'export se refait seulement quand le volume ou l'appariement change
(nouvel export soduco) ou pour en ajouter un ; les liens d'une paire
s'exportent après ses deux volumes. `public/volumes/` n'est pas versionné.

Pour essayer le site tel qu'il sera mis en ligne, plus rapide que
`pnpm dev` :

```bash
pnpm build                            # site statique dans out/
python3 -m http.server -d out 3000    # http://localhost:3000
```

La requête est dans l'URL (`docs/SCENARIOS.md`) :

- `?volume=<id>` choisit le volume interrogé, sinon le premier de l'index ;
  les autres critères ne portent que sur lui ;
- `?subtree=<uuid>` sélectionne un nœud et tout son sous-arbre ; répété,
  l'union des sous-arbres (les rubriques cochées dans les facettes) ;
- `?text=<texte>` garde les nœuds qui contiennent le texte, sans tenir
  compte des accents ni de la casse ; `&in=subj` (répétable : `subj`,
  `desc`, `addr`, `other`) le cherche seulement dans ces zones ;
- `&view=map` montre la sélection sur la carte plutôt qu'en liste ;
- les critères se combinent ; sans critère, tout le volume est
  sélectionné.

## Commandes

| Commande | Effet |
|---|---|
| `pnpm dev` | site en développement (Next.js) |
| `pnpm build` | site statique dans `out/` |
| `pnpm volume:export data/<volume> [dossier]` | valide un volume et l'exporte, l'ajoute à l'index (`public/volumes` par défaut) |
| `pnpm links:export <A>__<B>.splink.csv [dossier]` | vérifie l'appariement de deux volumes exportés, exporte leurs liens, les ajoute à l'index |
| `pnpm locations:export <volume>.locations.geojson [dossier]` | vérifie les adresses géocodées d'un volume exporté, exporte leurs positions, les ajoute à l'index |
| `pnpm lint` / `pnpm format` | Biome : vérifier / corriger |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm test` | Vitest, sur une petite fixture (`scripts/fixture.ts`) |

## Données

`data/` n'est pas versionné. Un volume occupe un dossier `data/<volume>/` :

- `<volume>.document.json` et `<volume>.structure.json` : livrable soduco
  (`soduco export`), copié de `annuaires/<volume>/` du projet soduco ;
- `volume.json` : métadonnées Dublin Core écrites à la main, dont
  l'intervalle `temporal` (`start`, `end` en AAAA-MM-JJ).

Les liens entre deux volumes successifs viennent de l'appariement soduco
`<A>__<B>.splink.csv` (`annuaires/alignments/` du projet soduco), lu sur
place.

Les positions des adresses viennent du géocodage de soduco,
`<volume>.locations.geojson` (`soduco locate`, `annuaires/<volume>/` du
projet soduco), lu sur place.

L'export refuse un fichier non conforme à son schéma (`scripts/schemas/`),
et un appariement dont un uuid n'est pas une entrée de son volume exporté.
Format des fichiers exportés : `docs/MODELE_DONNEES.md`.

## Mise en ligne

Le site est publié sur GitHub Pages,
<https://hueynemud.github.io/latynnaxplorer/>, à chaque arrivée sur `main`
(`.github/workflows/deploy.yml`, relançable à la main depuis l'onglet
Actions). Les volumes n'étant pas dans Git, le workflow les prend dans la
release `volumes` du dépôt. Après un export, y envoyer les fichiers, puis
relancer la publication :

```bash
pnpm volume:export data/1807
pnpm links:export ../latynnaextract/annuaires/alignments/<A>__<B>.splink.csv
pnpm locations:export ../latynnaextract/annuaires/<volume>/<volume>.locations.geojson
gh release upload volumes public/volumes/* --clobber
gh workflow run deploy.yml
```

Ailleurs, `out/` se sert tel quel par n'importe quel hébergement statique ;
un sous-chemin se fixe au build (`NEXT_PUBLIC_BASE_PATH=/latynnaxplorer`).
Les volumes peuvent accompagner le site (`public/volumes/`, copié dans
`out/`) ou être hébergés à part : l'adresse de l'index se fixe au build,

```bash
NEXT_PUBLIC_VOLUMES_INDEX=https://exemple.org/annuaires/index.json pnpm build
```

L'index et les volumes doivent alors être servis avec l'en-tête CORS
(`Access-Control-Allow-Origin`), et de préférence compressés (gzip : 1,3 Mo
au lieu de 7,2 pour 1807).

## Documentation

- [`docs/DESIGN.md`](docs/DESIGN.md) : vocabulaire et concept de design (domaines, sélection et vues)
- [`docs/composants/`](docs/composants/) : fiches de composant
- [`docs/MODELE_DONNEES.md`](docs/MODELE_DONNEES.md) : sources, modèle, fichiers, requête
- [`docs/SCENARIOS.md`](docs/SCENARIOS.md) : scénarios de requête et leurs critères
- [`docs/SPRINTS.md`](docs/SPRINTS.md) : sprint en cours et suivants
- [`docs/DECISIONS.md`](docs/DECISIONS.md) : décisions structurantes
- [`docs/JOURNAL.md`](docs/JOURNAL.md) : journal de développement
