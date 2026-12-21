# Composant : facettes de structure (volumes et rubriques)

Les décennies, la pile des volumes (`components/VolumePile.tsx`) et
Sections, à gauche de la vue (`components/Facets.tsx`), qui déclinent « Facettes » et « Sélection et
focus » de `docs/DESIGN.md`. Règles des cases en fonctions pures :
`lib/facets/selection.ts`. Contrôles de Radix Themes.

## Ce que les données imposent

Relevé sur 1807 :

| Constat | Conséquence |
|---|---|
| Quatre volumes aujourd'hui, 120 à 130 à terme | signets bas, en colonne étroite qui défile ; décennies pour s'y rendre |
| Aucune image de volume (IIIF plus tard) | l'année seule sur le signet |
| 603 rubriques, 43 au premier niveau, jusqu'à 149 sous une même rubrique, 7 niveaux | arbre replié par défaut, retrait simple |
| Intitulés : 24 caractères en médiane, 197 au plus ; casse imprimée variable | une ligne, coupée par « … », entier en infobulle ; casse imprimée gardée |
| Décomptes de 0 à 13 311 entrées | chiffres tabulaires, séparateur de milliers, alignés à droite ; 0 affiché, ligne estompée |
| 90 éléments hors champ sous aucune rubrique | aucune case pour eux : on les trouve sans rubrique cochée, réglage coché (racine demandée à soduco) |

## Anatomie

```
       ⌃
1800  ╭────────╮ ┃ Sections                  Clear
 ┃    │▌An XII  ╲┃─────────────────────────────────
1810  │ Vol.1/4  ┃ › ☐ LISTES PARTICULIÈRES 13,311
 │    ╰────────╯ ┃                          ══════
1820   ╭──────── ┃   ☑ LISTE DE NON-COMM…    3,277
       │▏An XIII ┃ ⌄ ☑ ADMINISTRATION GÉN…     234
       ╰──────── ┃     ▣ Conseiller d'état…      1
       ⌄
```

▌ volume ouvert, plein de vermillon ; ┃ liseré vermillon de Sections ; ☑ case cochée ; ▣ case couverte ; ══ jauge. La pile et
l'arbre défilent chacun à part ; l'en-tête de Sections reste.

## Pile des volumes

Un signet par volume, dans l'ordre des dates ; leur droite passe sous le
liseré vermillon de Sections. Chacun est sur le papier, détaché du lin par
un filet et une ombre légère.

- **Volume ouvert** (au focus : `volume` dans l'URL, sinon le premier) :
  son signet sort de la pile et devient l'onglet de Sections, plein de
  vermillon, avec son rang (« Vol. 1 / 4 »). Son nom (`volumeName`) est le
  titre de l'onglet du navigateur.
- **Clic sur un autre signet** : ouvre ce volume, sans rubrique cochée,
  donc entier (nouvelle entrée d'historique) ; recherche et zones gardées.
  Il est téléchargé s'il ne l'est pas : Sections attend (Spinner).
- **Clic sur le signet du volume ouvert** : sans effet.
- **Survol** : le signet s'avance vers la gauche, curseur en main (sauf celui
  du volume ouvert, sans effet au clic).
- **Carrousel** : la pile s'estompe en haut et en bas ; deux flèches la
  font défiler d'un écran, seulement quand elle déborde.
- **Décennies** : à gauche, un rail ; un clic fait défiler la pile jusqu'à
  la décennie, dont le curseur suit le haut de la pile. Montrées à partir
  de deux décennies.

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
| Cochée | Checkbox cochée (vermillon) et ligne sur le vermillon pâli |
| Couverte | Checkbox cochée en pâle (`soft`), cliquable |
| Cochée en partie | tiret (`indeterminate`, « mixed » pour les lecteurs d'écran) |
| En cours de lecture | fond `--gray-a4` |
| Sans résultat | ligne estompée |
| Focus clavier | anneau de Radix sur la case, `--focus-8` sur la ligne |

## Application

- **Rien de coché** ne filtre rien : tout le volume est sélectionné.
- **Application** : chaque case s'applique aussitôt ; l'URL est remplacée
  (sans nouvelle entrée d'historique) 100 ms après le dernier clic, pour
  que des clics rapides ne donnent qu'un calcul ; la bande passe
  sous un verre dépoli dès le clic, jusqu'à la nouvelle sélection ; de même
  pendant le chargement d'un autre volume.
- **Formulaire** : les cases appartiennent au formulaire de la recherche
  (attribut `form`), avec le volume (champ caché).
- Un nœud désigné qui n'est pas une rubrique ne coche rien.

## Implémentation : ce qui est inévitable

- **État** : les cases cochées sont l'état du composant, et l'URL les suit ;
  quand l'URL change sans elles (retour arrière), elles y sont relues, sauf
  si un clic attend encore d'être appliqué.
- **Case dans un `<summary>`** : cliquer la case ne déplie pas la rubrique.
- **Rendu seulement quand il change** : les facettes (`memo`) ne sont
  rendues de nouveau que si le volume, les rubriques cochées, la recherche
  ou les décomptes changent.
- **Rubrique en cours** écrite dans le DOM (`data-here`,
  `components/Explorer.tsx`), sans état : Sections ne se redessine pas
  pendant le défilement ; la rubrique repliée qui la contient est marquée
  en CSS.

## Accessibilité

- Une `<section>` « Selection » contient les décennies (`<nav>`
  « Decades »), la pile et la `<section>` Sections, nommée par son titre.
- **Signet** : bouton nommé par son volume, `aria-current` pour celui qui
  est ouvert ; flèches nommées (« Previous volumes », « Next volumes »),
  cachées aussi pour les lecteurs d'écran quand la pile tient.
- **Arbre** : listes emboîtées et `<details>` natifs ; chaque case nommée
  par l'intitulé, chaque `summary` par l'intitulé seul
  (`aria-labelledby`).
- La sélection ne repose pas sur la couleur seule : coche dessinée, signet
  sorti de la pile.

## À faire / à éviter

| À faire | À éviter |
|---|---|
| un seul formulaire pour toute la requête | un bouton ou une URL par facette |
| composants de Radix, case couverte en pâle, tiret pour une partie | contrôles dessinés à la main |
| montrer toutes les rubriques, même à 0 | masquer les rubriques sans résultat |
| intitulés tels qu'imprimés | capitales forcées, intitulés corrigés |
| le vermillon pour ce qui est sélectionné, et rien d'autre | une couleur par composant |

## Questions ouvertes

- **Lecteur d'écran réel** : case dans un `summary` ; case couverte, qui
  reste cochée quand on la clique.
- Atteindre la place d'une rubrique dans la vue depuis Sections ; écran
  étroit ; poids de l'arbre : `docs/IDEES.md`.
