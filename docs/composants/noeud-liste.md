# Composant : nœud dans la vue Liste

La vue Liste (`components/NodeList.tsx`) et la représentation d'un nœud
qu'elle compose (`components/ListNode.tsx`) : sa ligne et sa fiche
(`docs/DESIGN.md`, « Représentation d'un nœud »). Jetons et fiche de Radix
Themes. Sa colonne du temps (axe, pistes, lignées) est décrite dans
`docs/DESIGN.md`, « Liste et temps ».

## Principe

- **À plat**, comme une page imprimée : le texte sur la **bande** de papier,
  ni cadre, ni retrait, ni guide ; on suit les niveaux grâce aux
  **intitulés** centrés, fixés en haut de la Liste.
- **Un seul élément** pour tout nœud : une ligne (chevron, texte | piste)
  qui déplie sa fiche juste dessous (`<details>` natif) ; deux états,
  survol et ouvert ; les types ne se distinguent que par leur texte.
- **Par tranches** de 200 nœuds, avec leur contexte : la suivante s'ajoute
  quand la fin de la Liste approche ; une autre sélection repart de la
  première. L'URL ne change pas ; Ctrl+F ne trouve que les lignes
  montrées (la recherche couvre le reste).
- **Vue vide** : un message à la place de la bande, « No match » quand les critères ne
  trouvent rien (sans critère, tout est montré).

## Ce que les données imposent

Relevé sur 1807 (22 158 nœuds) :

| Constat | Conséquence |
|---|---|
| Emphase `*…*` dans 4 525 nœuds | rendue en italique, astérisques retirés |
| 24 empans coupent une emphase | texte découpé aux bornes des empans, de l'emphase et des correspondances (`lib/text/segments.ts`) ; un empan reste un seul élément, son fond continu |
| Empans en points de code, astérisques compris | positions lues dans le texte brut, avant de retirer l'emphase |
| 58 groupes à accolade, sur plusieurs lignes | retours à la ligne gardés ; plusieurs empans de même libellé |
| Entrées de 39 caractères en moyenne, 729 au plus | une ligne le plus souvent ; une entrée longue passe à la ligne, en retrait suspendu |
| Hors champ : jusqu'à 1 405 caractères | une ligne, coupée par « … » ; texte entier dans la fiche |
| Intitulés : 29 sur 603 au-delà de 90 caractères ; casse variable | toujours entiers, sur plusieurs lignes s'il le faut, en capitales |
| 7 niveaux ; plus gros sous-arbre : 13 737 nœuds | pas de retrait ; intitulés fixés et empilés |
| Une page en général, deux pour 2 nœuds, aucune pour quelques-uns | numéro dans la marge de la bande à chaque changement de page ; dans la fiche : « p. 60 », « pp. 60–61 » ou « unknown page » |

## Anatomie

```
│            bande (papier)                │   ┊   colonne du temps (encre)
│                                          │   ┊ 1803 1804 1805 1806 1807 1808
│      MAIRIES DU CANTON DE PARIS.         │   ┊                      ▒      ← intitulé fixé
│      ────                                │   ┊                      ▒
│      III.E MAIRIE, COMPOSÉE DES          │   ┊                      ▒      ← intitulé empilé
│         DIVISIONS…                       │   ┊                      ▒
│ 60   M. Rousseau, maire, rue des …       │───┊──━━━━━━━━━━·······━━━━━     ← page, entrée, lignée
│    ⌄ M. Véron fils, rue …, 34.           │───┊───────━━━━━·······━━━━━     ← entrée liée ouverte :
│        1804  M. Véron, rue …, 34.        │   ┊                      ▒        sa lignée, chaque
│        1807  M. Véron fils, rue …, 34.   │   ┊                      ▒        entrée dépliant sa fiche
```

- **Colonnes** : texte, puis piste, les mêmes pour l'en-tête et toutes les
  lignes. L'en-tête porte l'axe des années et reste en haut ; les intitulés
  fixés s'empilent dessous.
- **Marge gauche de la bande** : le numéro de page, en gras et gris, à
  chaque changement de page (pas sur un intitulé, qui est fixé) ; le
  chevron, au survol ou ouvert.
- **Poignée** entre la bande et la colonne du temps (`docs/DESIGN.md`,
  « Habillage ») : 10 rem au moins pour la colonne, 28 pour le
  texte ; bornes en CSS (`clamp`), le script ne retient que la place de la
  poignée.

## Rubrique

- Une rubrique, contexte compris : son intitulé, puis, dans l'ordre de
  lecture, ses nœuds et ses sous-rubriques.
- **Intitulé** : centré, en capitales espacées, un trait court dessous ;
  au premier niveau, lettres plus espacées, trait plus long et plus noir.
- **Fixé** tant que la rubrique est visible, sous ceux de ses parentes. Sa
  fiche, si elle est ouverte, défile avec le reste ; elle vient sous lui à
  l'ouverture.
- **Contexte** : les rubriques ancêtres hors de la sélection sont montrées
  comme les autres, et ne contiennent que la sélection. Résultats d'une
  recherche : chacun sous toutes ses rubriques, chaque rubrique une fois.

## Nœud

| Type | Texte de la ligne |
|---|---|
| Rubrique | intitulé, voir ci-dessus |
| Entrée | texte imprimé, empans par la typographie ; passe à la ligne si long |
| Élément hors champ | texte gris (`--gray-11`), une ligne, « … » |

| Libellé | Typographie | Couleur à la demande |
|---|---|---|
| SUBJ | petites capitales grasses | iris `--iris-a4` |
| DESC | italique | jade `--jade-a4` |
| ADDR | gris `--gray-11` | tomate `--tomato-a4` |

La couleur d'un empan ne paraît que sur la ligne survolée, sur la ligne
ouverte et sa fiche, ou dans toute la Liste quand le bouton de sa zone est
survolé ou au focus. Le fond déborde de 0,08 em de chaque côté (coins
arrondis, texte non décalé).

**Correspondances** du texte cherché (`lib/text/matches.ts`) : les mêmes
que celles qui sélectionnent, texte plié et zones fouillées, ramenées aux
positions du texte brut ; dans toute ligne, contexte compris. Chacune est
un `<mark>` sur le jaune de la sélection (`--yellow-9`) : opaque, il recouvre le fond de l'empan et se lit pareil sur
tous ; texte `--gray-12`, même hors champ.

**Chevron** : dans la marge de toute ligne survolée ou ouverte (tout nœud
se déplie), tourné vers le bas quand le nœud est ouvert.

**Fiche** (`components/NodeDetail.tsx`) : DataList de Radix en trois
listes aux valeurs alignées : Text ; un empan par ligne (valeur
`normalized`) ; Type, Source, Identifier, plus petits. Puis le chemin, en
texte (pas de liens), sur une ligne, intitulés séparés par « › », chacun
borné à 16 rem et coupé par « … », sauf celui de la rubrique la plus
proche. Un peu d'air dessous, aucun au-dessus (la ligne cliquée ne bouge
pas). Rendue au premier dépliage, puis gardée ; une sélection d'un seul
nœud la montre dépliée d'emblée. Une entrée liée déplie sa lignée à la
place (`docs/DESIGN.md`, « Liste et temps »).

## États

| État | Rendu |
|---|---|
| Survol | la ligne prend le fond `--gray-3`, sa marge s'éclaircit, ses cases passent au vélin |
| Ouvert | ligne et fiche forment une seule bande, fond `--gray-2`, jusque dans la colonne du temps ; les cases restent au papier, celle de l'entrée survolée ou au focus dans la lignée passe au vélin |

Un clic dans le vide d'une fiche ouverte (entre les champs, dans la colonne
du temps) la replie, sauf en fin de sélection de texte.

Focus clavier : contour sur la ligne. Ni la sélection ni l'URL ne changent
au survol ou au dépliage. Pas de transition.

## Implémentation : ce qui est inévitable

- **Ligne fixée dans un `<details>`** : un élément fixé ne sort pas de son
  parent ; le `<details>` est donc sans boîte (`display: contents`) et la
  ligne se fixe par rapport à la rubrique. Le nœud ouvert se dessine alors
  en deux morceaux jointifs, la ligne et la fiche, de même fond.
- **Un fond en deux parts** : un dégradé net, sous le texte (`--text-bg`)
  et dans la marge (`--margin-bg`) ; chaque état ne change que ces deux
  couleurs. Un intitulé fixé a en plus l'encre sous sa marge : rien ne
  transparaît de ce qui défile dessous.
- **Volume au focus** : une seule bande claire (`.list::after`) sur toute
  la hauteur de la Liste, par-dessus la colonne du temps.
- **Hauteur de la pile mesurée** : un intitulé long revient à la ligne ; un
  `ResizeObserver` donne à chaque rubrique la place de son intitulé
  (`--top`) et son bas (`--stuck`). `--depth` n'ordonne que la pile.
- **Tranches** : la Liste reçoit toute la sélection et n'en rend que le
  début, avec son contexte (`withContext`) ; une fin vide, observée à un
  écran près (`IntersectionObserver`), ajoute la tranche suivante. Une
  ligne rendue ne l'est plus (`memo`) ; aucun `:has()` dans les règles de
  la Liste, qui ferait recalculer le style de toute la page à chaque
  tranche.
- **Rubriques hors de l'écran** : `content-visibility: auto`, hauteur
  estimée (20 rem) tant qu'elles n'ont pas été montrées ; la barre de
  défilement est donc approchée.
- **Fiches au dépliage** : chaque ligne rend sa fiche au premier `toggle`
  de son `<details>`, puis la garde.

## Jetons

Ceux du thème Radix (accent iris, gris mauve) ; `app/globals.css` ne
définit que ce que Radix n'a pas. Texte et texte atténué ≥ 4,5:1
sur le papier, sur `--gray-2` et sur les fonds des empans.

| Jeton | Valeur | Usage |
|---|---|---|
| `--heading-height` | `2.4rem` | hauteur de l'en-tête, et au moins d'un intitulé |
| `--strip` / `--track` / `--gutter` | 2/3, 1/3 de la place / `3rem` | bande, colonne du temps, écart entre elles |
| `--strip-pad` | `2.75rem` | marge intérieure de la bande |
| `--line-pad` / `--line-pad-y` | `0.375rem` / `0.125rem` | marges intérieures d'une ligne (Liste et Sections) |
| `--icon` | `15px` | icônes (`@radix-ui/react-icons`, à leur taille) |

Superfamille **Alegreya** : la serif pour le texte imprimé (vraies petites
capitales, chiffres elzéviriens), Alegreya Sans pour l'interface ; chargées
par `next/font` et servies avec le site.

## Accessibilité

- Chaque rubrique est une `<section>` nommée par sa ligne
  (`aria-labelledby`) ; on navigue par régions, un `summary` ne pouvant
  contenir de vrai titre. Les chevrons sont décoratifs.
- `<details>` / `<summary>` natifs : rôle, état, clavier, Ctrl+F qui ouvre
  le nœud trouvé ; `display: contents` ne masque ni le `summary` ni son
  état. Le `summary` est nommé par son texte seul ; la piste est décorative
  (la lignée se lit dans la fiche).
- Un élément hors champ est précédé de « Out of scope », masqué à l'écran.
- Typographie et couleurs des empans ne sont qu'une aide à l'œil : les
  libellés sont écrits dans la fiche.
- La poignée est un `separator` au clavier (flèches), qui dit sa largeur.

## À faire / à éviter

| À faire | À éviter |
|---|---|
| garder le texte de soduco tel quel | corriger, réordonner ou compléter le texte |
| marquer les empans par la typographie, leur couleur à la demande | fonds colorés permanents, souligner, encadrer |
| structurer par les intitulés centrés et fixés | cadres, guides, filets de séparation, zébrage, bandeaux |
| même élément et mêmes règles pour tous les types | variante ou cas particulier par type |
| éléments natifs (`<details>`) | script là où le navigateur suffit |
| épaisseurs en pixels entiers | épaisseurs fractionnaires |

## Essais écartés

- Cartes de rubrique emboîtées ; guides de niveau (filet, coude, boule) et
  retrait par niveau.
- Bande teintée, bords ornés (grecque, torsade, Art nouveau), ombre portée
  ou intérieure sur ses bords ; bande centrée sur la fenêtre (la poignée
  déplaçait son bord gauche).
- Filets de séparation, zébrage, bandeaux ; écart entre les lignes (gêne
  la sélection du texte) ; relief au survol.
- Lien « Open » sur chaque ligne et chemin cliquable : une seconde
  navigation qui doublait les facettes.
- Empans soulignés ; fonds colorés en permanence (« patchwork »), avec un
  réglage pour les masquer ; table Subject / Description / Address.
- Correspondances en gras (peu lisible, invisible sur les intitulés), en
  texte iris (trop discret), sur un iris transparent (sa teinte change
  avec l'empan : kaki sur le jaune).
- Intitulés en petites capitales ; Didone (illisible au corps du texte),
  Fira Sans, Noto Sans, Source Sans 3, IBM Plex Sans, EB Garamond.
- Fiche en page à part ; fiche rendue d'avance pour chaque ligne.

## Questions ouvertes

- **Lecteur d'écran réel** : certains épellent les mots courts en
  capitales (intitulés).
