# Décisions structurantes

Les décisions en vigueur, une ligne chacune, avec un renvoi vers le détail.
Une décision remplacée est réécrite, pas empilée : l'historique est dans
`git log` et les PR. Une alternative écartée n'est notée que si elle risque
de revenir.

## Projet et outillage

- Un sprint = une branche ; `main` protégée (check `verification`, ni
  force-push ni suppression) ne reçoit que des PR fusionnées par
  l'utilisateur, par merge commit (`CLAUDE.md`). Dépôt public.
- CI GitHub Actions : lint, typecheck, tests, build ; Renovate le lundi,
  sans fusion automatique (`.github/`, `renovate.json`).
- Node 26, pnpm 12, dépendances en versions exactes ; Next.js (App Router),
  imports avec extension `.ts` (`tsconfig.json`, `biome.json`).
- Site entièrement statique (`output: "export"`), tout résolu dans le
  navigateur ; volumes hébergés à part ou avec le site, index fixé au build
  (README, « Mise en ligne »). Un besoin de serveur serait un service à côté.
- Publication sur GitHub Pages à chaque arrivée sur `main`, sous le
  sous-chemin `/latynnaxplorer` ; les volumes, hors Git (7 Mo chacun,
  réécrits à chaque export), sont pris dans la release `volumes`.
- Requêtes et règles des cases en fonctions pures de `lib/`, testées sur la
  fixture (`scripts/fixture.ts`).
- Interface en anglais ; le texte des annuaires n'est jamais traduit.
- Bibliothèques : d'une bibliothèque de référence, on ne prend que les
  modules qui servent (`d3-scale` pour l'axe du temps, pas
  `d3-selection`, qui disputerait le DOM à React) ; `csv-parse` lit les
  CSV de soduco dans les scripts d'export.

## Données et modèle (`docs/MODELE_DONNEES.md`)

- soduco fait foi : export tel quel, validé contre ses JSON Schema, sans
  rattrapage ; un défaut se demande à soduco (`docs/demandes/`).
- Un fichier JSON par volume et un index des volumes ; JSON plutôt que
  Parquet ou YAML (lu nativement, sans dépendance) ; le fichier omet ce qui
  se déduit.
- Un seul type de nœud (rubrique, entrée, élément hors champ), un seul
  ordre de lecture ; un groupe à accolade est un seul nœud.
- Arcs d'un volume jamais stockés : `member_of`, `child_of`, `follows`
  se déduisent des nœuds, et ne seront calculés que pour une vue qui les
  montre.
- Liens entre volumes stockés, car ils ne se déduisent pas : un fichier
  par paire de volumes successifs, les seules paires d'uuid, tirées de
  l'appariement `splink` de soduco en attendant sa jointure ; lignées
  calculées dans le navigateur. Tous les liens sont montrés, sans
  distinction de certitude.
- Géocodage fait par soduco (`soduco locate`) : un fichier de positions par
  volume, à part car seule la carte le lit ; une adresse sans point garde
  la raison de son absence.
- Rien ne suppose qu'une rubrique soit d'un seul tenant tant que soduco ne
  le garantit pas.

## Requête (`docs/SCENARIOS.md`, `lib/query/`)

- La requête vit dans l'URL et s'y réécrit à l'identique ; critères
  `subtree`, `text`, `in`, combinés en conjonction ; un critère absent ne
  filtre rien (modèle standard des facettes) : sans critère, tout le
  volume est sélectionné ; sous-graphe toujours induit strict.
- La requête porte sur le seul volume au focus (`volume`, sinon le premier
  de l'index) : vue, recherche, export. En changer garde la recherche et
  ses zones, retire les rubriques cochées.
- Requête mal formée, volume inconnu, uuid hors du volume : un message à la
  place de la vue.
- Recherche exacte, sans accents ni casse (`lib/query/fold.ts`) ; écartée
  après mesure : la similarité par trigrammes (`docs/IDEES.md`, « Recherche
  tolérante »).
- Zones de la recherche : aucune ou toutes = tout le texte, comme sans
  rubrique cochée = tout le volume.
- Le volume au focus est téléchargé d'abord ; puis tous les autres,
  entiers, et leurs liens, pour la colonne du temps. Un volume chargé reste
  en mémoire. Une
  requête parcourt tout le volume, sans index.
- Le contexte n'est jamais compté dans la sélection.
- Export de la sélection en CSV, fabriqué dans le navigateur : une ligne
  par nœud, une colonne par niveau de rubrique et par libellé d'empan
  (`docs/DESIGN.md`, « Export »).
- API publique : les fichiers des volumes ; pas d'API JSON pour l'instant.
  Si elle vient, ses réponses suivront une pratique standard (OpenAPI ou
  plus récent).

## Interface (`docs/DESIGN.md`)

- Explorer, sélectionner, exporter ; mesurer et relier reviennent aux
  historiens, à partir de l'export (`docs/IDEES.md`).
- Sélection (dans l'URL) et focus (hors de l'URL) distingués partout, sauf
  le volume au focus : la sélection ne porte que sur lui, il est dans
  l'URL.
- Réglages de l'application hors de l'URL, mémorisés dans le navigateur
  (`localStorage`, une clé par réglage) : un seul menu, une section
  générale puis une par vue.
- Éléments hors champ écartés de la sélection (vue, recherche, export) ;
  un réglage les rétablit. Un lien partagé peut donc donner une autre
  sélection selon ce réglage.
- Une barre de la sélection (critères, export) commune à toutes les vues,
  puis les réglages (`docs/DESIGN.md`, « Barre de la sélection et
  réglages »).
- Radix Themes pour toute l'interface (iris sur gris sable), feuille
  importée entière, et ses icônes (`@radix-ui/react-icons`) ;
  `app/globals.css` ne garde que ce que Radix n'a pas. Écartés sur maquette : Primer React, shadcn/ui (Tailwind obligatoire).
- Habillage (`docs/DESIGN.md`, « Habillage ») : style clair, page de lin,
  un seul papier, crème ; une seule couleur, le vermillon, dit
  « sélectionné » (pâli pour le survol, la rubrique cochée et le texte
  cherché). Choisi sur maquette parmi une douzaine de gammes, sombres et
  claires (dont l'encre et l'or, et une proposition de Gemini) ; Sections et la bande forment une fenêtre sous la barre,
  dont le volume ouvert est l'onglet ; la bande de la Liste est l'objet
  central, la colonne du temps une marge (un tiers par défaut, poignée).
- Superfamille Alegreya (serif pour le texte imprimé de la bande,
  sans-serif pour tout le reste), servie par `next/font`.
- Barre de papier, avec les composants de Radix sans style propre ;
  l'état d'un bouton dit par sa variante (zone
  enfoncée : `soft` ; relâchée : `outline`). La loupe est le bouton Search,
  soudée au début du champ ; les zones sont dans le champ.
- Onglets des vues au bord droit ; Page désactivé jusqu'à son sprint. La vue
  est dans l'URL (`view=map` ; la Liste, par défaut, n'y est pas écrite),
  mais pas dans la requête : en changer garde la sélection.
- Une seule navigation : seules les facettes et la recherche changent la
  sélection. Pas de `nuqs`.
- Script assumé : sans lui, rien ne s'affiche.
- Sélection et décomptes calculés une fois, communs à toutes les vues
  (`lib/query/explore.ts`) ; chaque vue n'en montre qu'une part, et aucune
  ne crée un élément par nœud sélectionné.

## Vue Liste (`docs/composants/noeud-liste.md`)

- Liste à plat : intitulés centrés et fixés, sans retrait ni guide.
- Empans distingués par la typographie ; leurs couleurs à la demande
  seulement (survol, ouvert, bouton de zone).
- Un seul élément pour tout nœud, deux états (survol, ouvert) ; les types
  ne se distinguent que par leur texte.
- Fiche rendue au premier dépliage.
- Correspondances surlignées là où elles sélectionnent (texte plié, zones
  fouillées), contexte compris, sur le vermillon pâli, opaque ; un empan reste un seul élément.
- Sélection montrée par tranches de 200 nœuds ; écartées : la pagination
  (lecture coupée) et la virtualisation (dépendance, mal accordée aux
  rubriques emboîtées et aux intitulés fixés).

## Liste et temps (`docs/DESIGN.md`, « Liste et temps »)

- 1803 et 1804 s'écrivent An XII et An XIII à l'écran (`yearLabel`,
  `lib/query/volume.ts`) ; l'export garde les données telles quelles.
- Pas de vue Frise à part : la Liste porte une colonne du temps, à la
  place de celle des pages (un numéro dans la marge de la bande à chaque
  changement de page, et la fiche). Écartées : une
  vue Frise à côté de la Liste, choisie par des onglets (deux fois la même
  liste), et un réglage pour masquer la colonne (`docs/IDEES.md`).
- La lignée, une suite de cases d'une année (pleine : une entrée ; en
  pointillés : aucune), plutôt qu'une barre et des pastilles, dont les
  bouts ne tombaient pas aux mêmes endroits ; une entrée liée
  déplie sa lignée, dont chaque entrée déplie sa fiche (entrée → lignée →
  fiche, plutôt qu'entrée → fiche → lignée).
- Dessinée en React et CSS, sur Radix ; l'échelle du temps et ses
  graduations par `d3-scale`.
- Toute la période tient dans la colonne, sans défilement : essayé (axe
  qui défile, l'année du volume au focus à gauche), il cachait une partie
  des lignées et captait les gestes du navigateur, pour 6 ans qui tiennent
  déjà (`docs/IDEES.md`).

## Vue Carte (`components/MapView.tsx`)

- MapLibre GL JS (BSD-3), téléchargé à la première ouverture de la carte,
  plutôt que Leaflet : dessin par la carte graphique, tuiles vectorielles
  lues sans extension (un serveur Martin viendra).
- Pas de fond de plan jusqu'au serveur Martin. Écartés en attendant : les
  plans anciens de l'Apur, aux tuiles en Lambert-93, que MapLibre ne lit
  pas, et au service de reprojection peu fiable.
- Un cercle par endroit, d'aire proportionnelle à son nombre d'entrées ;
  plein à la maison ou à ses abords, un anneau au milieu d'une rue ou d'une
  zone. Une seule échelle, quels que soient la sélection et le zoom : la
  légende est fixe et les cartes se comparent. Pas de regroupement
  automatique, qui inventerait des zones.
- Un clic sur un cercle ouvre un panneau de ses entrées, avec l'élément de
  la Liste ; le cercle au focus est cerné de noir. Les entrées sans point
  sont toujours comptées, et listées par raison dans le même panneau.
- Cadrage d'arrivée fixe, tout Paris, quelle que soit la sélection : deux
  cartes se comparent. Il n'est pas dans l'URL.

## Facettes (`docs/composants/facettes.md`)

- Pile des volumes et Sections toujours ouvertes, sans panneau
  repliable (repli de Sections essayé, abandonné pour la fenêtre).
- Pile pensée pour 120 à 130 volumes : signets bas, carrousel, décennies ;
  décennies et flèches seulement quand elles servent.
- Une rubrique cochée prend tout son sous-arbre ; « A sauf B » ne
  s'exprime pas en union de sous-arbres.
- Chaque case s'applique aussitôt ; l'URL suit les cases ; un retour
  arrière les y relit.
- Cliquer le signet d'un volume l'ouvre, sans rien cocher ; un bouton
  Clear décoche tout. Pas de bouton All : tout cocher revient à ne rien
  cocher.
