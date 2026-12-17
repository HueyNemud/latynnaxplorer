# Demande à soduco : la jointure des appariements splink

Prompt destiné à un agent qui travaille dans `../latynnaextract`
(soduco). Rédigé le 2026-12-16 depuis latynnaxplorer.

---

## Contexte

Le projet voisin `../latynnaxplorer` (site d'exploration des annuaires)
reprend les livrables de soduco en lecture seule, sans rien corriger :
soduco fait foi. Sa vue Frise suit une entrée d'annuaire en annuaire par
les appariements entre volumes successifs.

## Constat

Le livrable documenté pour les utilisateurs est la jointure
(`docs/donnees.md`, « La jointure de deux éditions ») :
`annuaires/alignments/<A>__<B>.<méthode>.join.csv`, avec `statut`,
`certitude`, `niveau_incertitude` et les corrections des relecteurs.
Aucune jointure n'est produite aujourd'hui. latynnaxplorer lit donc en
attendant les appariements bruts `<A>__<B>.splink.csv` (colonnes
`left_uuid`, `right_uuid`), sans le patch des corrections manuelles.

Sur les trois paires disponibles (an XII → an XIII, an XIII → 1807,
1807 → 1808), tous les uuid de ces fichiers se retrouvent dans les
livrables JSON des volumes, et chaque entrée a au plus un lien de chaque
côté.

## Demande

1. Produire la jointure des appariements `splink` pour chaque paire de
   volumes successifs : `<A>__<B>.splink.join.csv`, comme le fait
   `soduco join` pour les autres méthodes (`statut`, `certitude`,
   `niveau_incertitude`, `gauche_uuid`, `droite_uuid`…), patch des
   corrections appliqué.
2. Dire si `splink` est la méthode de référence, et si la jointure garde
   la garantie d'un lien au plus par entrée et par côté.
3. Mettre `docs/donnees.md` à jour si la jointure `splink` a des colonnes
   ou des valeurs de `methode` propres (`splink`, `splink-rattrapage`).

latynnaxplorer n'a rien contourné : il ne reprend des appariements que les
paires d'uuid. À réception, il lira la jointure à leur place, en ne
gardant que les paires `apparié`.
