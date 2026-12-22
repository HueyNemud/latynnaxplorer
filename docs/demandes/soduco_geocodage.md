# Demande à soduco : géocoder les trois autres volumes

Prompt destiné à un agent qui travaille dans `../latynnaextract`
(soduco). Rédigé le 2026-12-22 depuis latynnaxplorer.

---

## Contexte

Le projet voisin `../latynnaxplorer` (site d'exploration des annuaires)
prépare une vue Carte. Il lit `<volume>.locations.geojson`, sortie de
`soduco locate`, en lecture seule. 1807 est géocodé : ses 20 156 adresses
se retrouvent toutes, au même texte, dans le volume exporté par le site.

## Demande

1. Géocoder les trois autres volumes publiés :
   `1803-1804_BNF-bpt6k124554j-LaTynnaAnXII`,
   `1804-1805_BNF-bpt6k62915570-LaTynnaAnXIII` et `1808_AD75-PER292`.
2. Pour l'an XII et l'an XIII, établir la valeur de `--date` d'après
   l'annuaire lui-même (numérotation des maisons d'avant ou d'après 1805),
   et dire sur quoi elle s'appuie.
3. Donner la part des adresses placées de chaque volume, et de chaque
   échelle (`building`, `vicinity`, `street`, `area`), pour savoir ce que
   la carte pourra montrer avant la numérotation de 1805.
