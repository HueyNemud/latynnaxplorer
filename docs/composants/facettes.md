# Composant : facettes de structure (volumes et rubriques)

Les cartes des volumes et Sections, à gauche de la vue
(`components/Facets.tsx`), qui déclinent « Facettes » et « Sélection et
focus » de `docs/DESIGN.md`. Règles des cases en fonctions pures :
`lib/facets/selection.ts`. Contrôles de Radix Themes.

## Ce que les données imposent

Relevé sur 1807 :

| Constat | Conséquence |
|---|---|
| Quatre volumes aujourd'hui, des dizaines à terme | cartes en colonne étroite, qui défile |
| Aucune image de volume (IIIF plus tard) | page de titre typographique : l'année, un double filet |
| 603 rubriques, 43 au premier niveau, jusqu'à 149 sous une même rubrique, 7 niveaux | arbre replié par défaut, retrait simple |
| Intitulés : 24 caractères en médiane, 197 au plus ; casse imprimée variable | une ligne, coupée par « … », entier en infobulle ; casse imprimée gardée |
| Décomptes de 0 à 13 311 entrées | chiffres tabulaires, séparateur de milliers, alignés à droite ; 0 affiché, ligne estompée |
| 90 éléments hors champ sous aucune rubrique | aucune case pour eux : on les trouve sans rubrique cochée, réglage coché (racine demandée à soduco) |

## Anatomie

```
┌──────┐     ╭─────────────────────────────────╮
│ 1804 ░     │ Sections                  Clear │
└──────┘     ├─────────────────────────────────┤
┌──────────┐ │ › ☐ LISTES PARTICULIÈRES 13,311 │
│     1807 ▌ │                          ══════ │
└──────────┘ │   ☑ LISTE DE NON-COMM…    3,277 │
┌──────┐     │ ⌄ ☑ ADMINISTRATION GÉN…     234 │
│ 1808 ░     │     ▣ Conseiller d'état…      1 │
└──────┘     ╰─────────────────────────────────╯
```

▌ languette du volume ouvert ; ☑ case cochée ; ▣ case couverte ; ══ jauge.
Les cartes et l'arbre défilent chacun à part ; l'en-tête de Sections reste.

## Carte de volume

Un signet collé au bord gauche de la page, dans l'ordre des dates.

- **Volume ouvert** (au focus : `volume` dans l'URL, sinon le premier) : sa
  carte sort de la pile, languette jaune. Son nom (`volumeName`)
  est le titre de l'onglet.
- **Clic sur une autre carte** : ouvre ce volume, sans rubrique cochée,
  donc entier (nouvelle entrée d'historique) ; recherche et zones gardées. Il est téléchargé s'il
  ne l'est pas : Sections attend (Spinner).
- **Clic sur la carte du volume ouvert** : sans effet.
- **Survol** : la carte avance un peu.

## Sections

Les rubriques du volume ouvert. Une rubrique qui a des sous-rubriques est un
`<details>` dont la ligne est le `<summary>`.

- **Ligne** : chevron (s'il y a des sous-rubriques), case, intitulé,
  décompte ; c'est la ligne de la Liste (`.row`). Retrait de 1,25 rem par
  niveau, sans guides.
- **Décompte** : entrées du sous-arbre qui contiennent le texte cherché
  (pas des cases cochées : il dit ce que donnerait la case). Dessous, une
  **jauge** : sa part du plus grand décompte, en racine carrée pour que les
  petits restent visibles.
- **Clic** : sur la case, coche sans déplier ; ailleurs, déplie sans
  cocher.
- **Cocher** une rubrique prend tout son sous-arbre : les cases de ses
  descendantes sont **couvertes** (cochées en pâle) ; la décocher les
  libère.
- **Cliquer une case couverte** ne garde qu'elle : la rubrique qui la
  couvre est décochée, les autres cases ne changent pas. Infobulle « Keep
  only this section (included in: A) ».
- **Cochée en partie** : une rubrique dont une descendante est cochée
  porte un tiret, même branche repliée ; un clic la coche entière.
- **En cours de lecture** : la rubrique du texte au tiers de la vue a un
  fond gris ; si elle est dans une branche repliée, la rubrique repliée la
  plus haute.
- **Clear**, au bout du titre, décoche toutes les rubriques ; la recherche
  reste. Il n'est là que si une rubrique est cochée : il dit aussi qu'un
  filtre est actif, même dans une branche repliée.
- **À l'arrivée**, le chemin des rubriques cochées est déplié.

| État | Rendu |
|---|---|
| Repos | Checkbox de Radix (taille 1), intitulé `--gray-12` |
| Survol | fond `--gray-2` sur la ligne |
| Cochée | Checkbox cochée, jaune |
| Couverte | Checkbox cochée en pâle (`soft`), cliquable |
| Cochée en partie | tiret (`indeterminate`, « mixed » pour les lecteurs d'écran) |
| En cours de lecture | fond `--gray-a4` |
| Sans résultat | ligne estompée |
| Focus clavier | anneau de Radix sur la case, `--focus-8` sur la ligne |

## Application

- **Rien de coché** ne filtre rien : tout le volume est sélectionné.
- **Application** : chaque case s'applique aussitôt ; l'URL est remplacée
  (sans nouvelle entrée d'historique) 100 ms après le dernier clic, pour
  que des clics rapides ne donnent qu'un calcul ; la vue est estompée dès
  le clic, jusqu'à la nouvelle sélection.
- **Formulaire** : les cases appartiennent au formulaire de la recherche
  (attribut `form`), avec le volume (champ caché).
- Un nœud désigné qui n'est pas une rubrique ne coche rien.

## Implémentation : ce qui est inévitable

- **État** : les cases cochées sont l'état du composant, lu une fois depuis
  l'URL ; l'URL les suit, aucune synchronisation.
- **Case dans un `<summary>`** : cliquer la case ne déplie pas la rubrique.
- **Rendu seulement quand il change** : les facettes (`memo`) ignorent les
  rubriques de la requête, lues une seule fois.
- **Rubrique en cours** écrite dans le DOM (`data-here`,
  `components/Explorer.tsx`), sans état : Sections ne se redessine pas
  pendant le défilement ; la rubrique repliée qui la contient est marquée
  en CSS.

## Accessibilité

- Une `<section>` « Selection » contient les cartes et la `<section>`
  Sections, nommée par son titre.
- **Carte** : bouton nommé par son volume, `aria-current` pour celui qui est
  ouvert.
- **Arbre** : listes emboîtées et `<details>` natifs ; chaque case nommée
  par l'intitulé, chaque `summary` par l'intitulé seul
  (`aria-labelledby`).
- La sélection ne repose pas sur la couleur seule : coche dessinée, carte
  sortie de la pile.

## À faire / à éviter

| À faire | À éviter |
|---|---|
| un seul formulaire pour toute la requête | un bouton ou une URL par facette |
| composants de Radix, case couverte en pâle, tiret pour une partie | contrôles dessinés à la main |
| montrer toutes les rubriques, même à 0 | masquer les rubriques sans résultat |
| intitulés tels qu'imprimés | capitales forcées, intitulés corrigés |
| le jaune pour ce qui est sélectionné, et rien d'autre | une couleur par composant |

## Essais écartés

- Panneaux repliables, carrousel de volumes ; arbre de tous les volumes à la
  fois.
- Rubrique cochée = ses seuls nœuds propres, ou « A sauf B ».
- Case à cocher sur la carte d'un volume, boutons All ou Apply ; recliquer
  la carte ouverte pour tout décocher (rien ne l'annonce).
- Volume ouvert = toutes ses cases cochées, et aucune case = sélection
  vide : contraire au standard des facettes, où rien de coché ne filtre
  rien.
- Sélection sur plusieurs volumes à la fois (un volume pas encore chargé
  n'a pas de rubriques à cocher). Une entrée d'historique par case.
- Sections en verre sombre (illisible) ou à liseré de couleur.

## Questions ouvertes

- **Lecteur d'écran réel** : case dans un `summary` ; case couverte, qui
  reste cochée quand on la clique.
- Atteindre la place d'une rubrique dans la vue depuis Sections ; écran
  étroit ; poids de l'arbre : `docs/IDEES.md`.
