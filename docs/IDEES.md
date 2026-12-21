# Idées futures

Pistes notées, **non retenues pour l'instant** : rien ici n'est à faire sans
décision explicite. Une idée adoptée passe dans `docs/DECISIONS.md` et sort
d'ici.

## Vitesse de la Liste et des facettes

- Une tranche ajoutée coûte un peu plus à mesure que la Liste s'allonge
  (le style de la page entière, dont les `:has()` de Radix). Si cela gêne :
  la virtualisation, malgré ses défauts (dépendance, rubriques emboîtées,
  intitulés fixés).
- Un clic sur une case rend de nouveau toutes les lignes de Sections, et
  chaque case de Radix pèse plusieurs composants. Si cela gêne : ne rendre
  que les cases qui changent.

- Un pas de la poignée coûte 35 à 40 ms, dont 22 à 25 de recalcul des
  styles : sa variable CSS (`--grip-set`), posée sur `.explorer`, est
  héritée par toute la page. Le rendu React n'en prend que 2 à 3. Si cela
  gêne : poser la variable plus bas (la barre et la vue), hors de Sections.

## Plusieurs volumes

- Le nombre de résultats de chaque volume sur sa carte : il faudrait
  télécharger tous les volumes, alors que seul celui au focus l'est. Si
  c'est utile : un index commun, statique lui aussi (mots → volumes).
- Volumes très gros : Parquet, lu par colonnes, plutôt que JSON.

## Poids de l'arbre des rubriques

- Sections rend l'arbre entier du volume au focus (603 rubriques, branches
  repliées comprises). Si un volume en a beaucoup plus : ne rendre que les
  branches dépliées.

## Recherche tolérante

- La recherche est exacte. Mesuré sur 1807 : la similarité par trigrammes
  ramène trop de bruit (« paix » → Paille, Paillard) et rate encore des
  graphies (« lefevre » / « Lefebvre ») ; un plein texte classique n'a
  aucune tolérance aux graphies et racinise mal le français ancien.
- À reprendre si les variantes de graphie manquent : élargir chaque mot
  cherché à ses variantes proches, sur la liste des mots distincts du
  volume (calculée à l'export ou au chargement).

## Facettes sur écran étroit

- Sous 1 100 px, facettes (29,5 rem), bande et colonne du temps se serrent
  trop : les facettes devraient se replier, et sur un téléphone passer
  par-dessus la vue (tiroir) ; la colonne du temps, se masquer.
- Atteindre une rubrique dans la Liste depuis Sections : en attente, jugé
  coûteux (une commande par intitulé, le clic cochant déjà la case ; la
  Liste à agrandir jusqu'à la rubrique, rendue par tranches).

## Accueil et barre

- Une page d'accueil : ce qu'est le site, d'où viennent les annuaires.
- Les critères actifs résumés dans la barre (rubriques cochées dans une
  branche repliée ou un autre volume), chacun retirable.
- Les menus Export et réglages plus proches d'un menu que d'une bulle,
  si Radix le permet sans CSS sur mesure.

## Mode sombre

- Chaque échelle de couleurs de Radix a sa variante sombre : un mode sombre
  coûterait peu.

## Affichage

- Dans le menu des réglages : choix de densité (serré, normal, aéré).
- Le numéro de la page en cours fixé en haut de la marge de la bande.
- Détacher davantage la bande de la page : ombre portée, frises
  gravées et ombre intérieure essayées sur maquettes, aucune retenue.
- Sélection multiple de quelques entrées et actions groupées : à discuter
  avec l'export.

## Surlignage

- Les correspondances dans la fiche et dans Sections (intitulés).
- Aller d'une correspondance à la suivante ; leur décompte.

## Tests de rendu des composants

- La logique des facettes est testée en fonctions pures ; le rendu ne l'est
  que par des captures. Des tests de rendu (Testing Library, ou Vitest en
  mode navigateur) demanderaient une dépendance.

## Internationalisation de l'interface

- Interface en anglais ; d'autres langues plus tard (bibliothèque ou non,
  langue dans l'URL ou préférence du navigateur). Le texte des annuaires
  n'est jamais traduit.

## Temps et liens

- Certitude des liens, quand la jointure de soduco la donnera : ne montrer
  que les liens sûrs, ou colorer chaque tronçon de la barre selon la sienne
  (un trait par lien, déjà).
- Les périodes sans annuaire d'après la date de fin des volumes
  (`temporal.end` de soduco, à exporter), plutôt qu'à l'année.
- Liens entre rubriques : soduco apparie aussi les rubriques entre volumes
  (cas 1-N).
- Lignées coupées par une année manquante : un appariement qui saute un
  volume serait à demander à soduco.
- Poids : toute visite télécharge tous les volumes et leurs liens (7 Mo
  compressés pour quatre volumes) ; au-delà d'une dizaine de
  volumes, un fichier plus léger (par volume, ses entrées et le texte de
  leurs entrées liées) serait à concevoir.
- Un réglage pour masquer la colonne du temps, si elle gêne la lecture du
  texte.
- Quand la période ne tiendra plus dans la colonne (au-delà d'une
  quinzaine d'années) : défilement ou zoom (`d3-zoom`). Un défilement de
  l'axe, l'année du volume au focus à gauche, a été essayé puis retiré : il
  cachait une partie des lignées et captait les gestes du navigateur
  (page précédente / suivante sous Firefox).
- Glisser une entrée de la Liste dans une collection : sprint à venir
  (`docs/SPRINTS.md`).

## Export

- Les boîtes des ancres, en plus des numéros de page.
- L'adresse de la requête dans le fichier ou son nom, pour citer la
  sélection.
- D'autres formats que CSV (JSON, Parquet).
- Le texte sans les marques d'emphase de soduco (`*…*`).

## Écartées : analyse dans le site

Le site sert à explorer, sélectionner et exporter ; l'analyse revient aux
historiens, à partir de l'export.

- **Mesurer** : effectifs par rubrique, rue ou période.
- **Relier** des individus : associés, renvois « *Voyez* », occupants d'une
  même adresse.
