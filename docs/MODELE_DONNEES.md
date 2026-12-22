# Modèle de données

Les volumes sont servis en fichiers, hébergés en ligne, et interrogés dans
le navigateur (`lib/query/`). Décisions : `docs/DECISIONS.md` ; requêtes :
`docs/SCENARIOS.md`.

Principes :
- **soduco fait foi** : l'export reprend ses fichiers tels quels, sans
  rattrapage. Les défauts de données se corrigent dans soduco.
- **Un seul type de nœud** : rubriques, entrées et éléments hors champ sont
  des nœuds, traités de la même manière.
- **Le fichier ne porte que l'information** : ce qui se déduit est
  recalculé au chargement.

## 1. Les données sources

`data/<volume>/` (hors Git) : `<volume>.document.json` et
`<volume>.structure.json`, livrable soduco (format de référence :
`../latynnaextract/docs/format_export.md`, `numrev-document/1`,
`numrev-structure/2`), et `volume.json`, métadonnées Dublin Core écrites à
la main. Fichiers de 1807 : 10,8 + 18,1 Mo.

| Fichier | Objet | 1807 | Repris |
|---|---|---|---|
| `structure.json` | titre (rubrique) | 603 | `id`, `parent`, `heading` ; position |
| | entrée | 20 709 | `id`, `parent`, `text`, `spans` ; position |
| | élément hors champ (titre courant, numéro de page, note, texte libre) | 846 | `id`, `parent`, `text` ; position |
| | empan | 45 673 (SUBJ 20 863, ADDR 19 980, DESC 4 830) | `label`, `start`, `end`, `normalized` |
| `document.json` | page | 250 objets (248 pages du PDF) | numéro de page (via les lignes) |
| | ligne | 22 625 (dont 219 `SUPPRIMÉE`) | `bbox_estimate` (union par page) ; ordre des lignes = ordre de lecture |
| `volume.json` | métadonnées Dublin Core | 1 | `identifier`, `title`, `temporal` |

Non repris : plages, blocs, mots et confiances OCR, `level` des titres,
`kind` et `members` des entrées (groupes à accolade), `quality`, `id` et
`pieces` des empans, provenance.

Observations remontées à soduco (l'application ne les corrige pas) : 51
entrées, 3 rubriques et 89 éléments hors champ sans ligne boîtée (pas
d'ancre) ; 19 entrées simples à plusieurs SUBJ ; 197 renvois « voyez » non
structurés ; nature des éléments hors champ non exportée.

## 2. Le modèle

Un volume est une liste de **nœuds** dans l'ordre de lecture. Un nœud
(`SubgraphNode`, `lib/query/types.ts`) porte :

- `id` (uuid soduco), `kind` (`section` pour une rubrique, `entry`,
  `out_of_scope`), `parentId` (sa rubrique, `null` sous la racine soduco),
  `text` (l'intitulé d'une rubrique) ;
- `documentReadingOrder` : son rang dans le volume, tous types confondus,
  celui de sa première ligne dans `document.json` ;
- `spans` : les empans d'une entrée (SUBJ, DESC, ADDR), positions en points
  de code du texte brut, dans l'ordre du texte ;
- `anchors` : par page touchée, l'union des boîtes de ses lignes (repère
  soduco 0–1000) ; aucune ligne boîtée sur la page, pas d'ancre.

**Arcs** : ceux d'un volume se déduisent de ses nœuds et ne sont jamais
stockés ; ils ne sont calculés que lorsqu'une vue en a besoin. Seuls les
**liens**, entre volumes, sont stockés : ils ne se déduisent pas, ils
viennent de l'appariement de soduco. La Liste montre les rubriques par
`parentId` et la contiguïté par l'ordre de lecture, et les liens
sur sa colonne du temps.

| Arc | Entre | Tiré de |
|---|---|---|
| `member_of` | entrée ou élément hors champ → rubrique | `parentId` |
| `child_of` | rubrique → rubrique | `parentId` |
| `follows` | entrée → entrée suivante dans l'ordre de lecture, à travers les rubriques | l'ordre de lecture |
| lien (`Link`) | entrée → la même personne ou maison dans le volume suivant | l'appariement de soduco (fichier de liens) |

**Liens et lignées.** soduco n'apparie que des volumes successifs, entrée à
entrée, un pour un : une entrée a au plus un lien vers le volume précédent
et un vers le suivant. La **lignée** d'une entrée (`Lineage`) est la chaîne
des entrées reliées de proche en proche, au plus une par volume ; elle
s'arrête au premier volume où le lien manque. Elle se calcule dans le
navigateur (`lib/`), jamais stockée. Un lien qui bifurquerait (une entrée
liée à deux) arrête l'export.

soduco donne un seul arbre : tout objet a pour parent une rubrique (ou la
racine). Un élément hors champ est rangé sous la rubrique ouverte à cet
endroit, au sens de l'ordre de lecture. **Ordre de lecture et succession
sont distincts** : l'ordre est un attribut de tous les nœuds, `follows` une
relation entre entrées seulement.

Choix à garder en tête :
- les éléments hors champ sont `member_of` comme les entrées : « toute la
  rubrique » les inclut ;
- pas de page ni de taille d'image : un numéro de page du PDF suffit, la
  taille viendra du serveur IIIF ;
- un empan n'a pas d'identifiant : il se désigne par son nœud et son rang
  dans le texte (point d'accroche des adresses géocodées).

## 3. Les fichiers

`scripts/export-volume.ts data/<volume> [dossier]` valide les trois
fichiers (`scripts/validate.ts`, contre les JSON Schema de soduco copiés
dans `scripts/schemas/` et `volume.schema.json` ; un fichier non conforme
arrête l'export), écrit `<volume>.json` et l'ajoute à `index.json`. Une
boucle dans les parents arrête l'export. Format : `lib/query/volume.ts`.

`scripts/export-links.ts <A>__<B>.splink.csv [dossier]` lit un appariement
de soduco (`../latynnaextract/annuaires/alignments/`), vérifie que ses deux
volumes sont exportés et que chaque uuid y est une entrée, écrit
`<A>__<B>.links.json` et l'ajoute à `index.json`. Source temporaire :
l'appariement `splink` brut, sans les corrections des relecteurs, en
attendant sa jointure (`<A>__<B>.splink.join.csv`, demandée à soduco :
`docs/demandes/soduco_jointure_splink.md`) ; seuls les uuid sont repris,
présents dans les deux.

`scripts/export-locations.ts <volume>.locations.geojson [dossier]` lit les
adresses géocodées par soduco (`soduco locate`,
`../latynnaextract/annuaires/<volume>/`), les valide contre leur schéma,
vérifie que chacune est, au même texte, une adresse du volume exporté,
écrit `<volume>.locations.json` et l'ajoute à `index.json`.

**L'index** liste les volumes dans l'ordre des dates, puis les fichiers de
liens et de positions (un volume non géocodé n'en a pas) ; `url` est relative à l'index ou absolue :

```json
{ "volumes": [
    { "id": "1807_AD75-PER292", "title": null, "temporalStart": "1807-01-01",
      "url": "1807_AD75-PER292.json" } ],
  "links": [
    { "left": "1807_AD75-PER292", "right": "1808_AD75-PER292",
      "url": "1807_AD75-PER292__1808_AD75-PER292.links.json" } ],
  "locations": [
    { "volume": "1807_AD75-PER292",
      "url": "1807_AD75-PER292.locations.json" } ] }
```

**Le fichier de liens** d'une paire de volumes donne ses liens, uuid de
gauche puis de droite, dans l'ordre de lecture du volume de gauche :

```json
{ "left": "1807_AD75-PER292", "right": "1808_AD75-PER292",
  "links": [ [ "94314853-0eff-5081-a0ed-da8768ec40b2",
               "6f27e297-15ef-5ea4-a370-b183e9e8d256" ] ] }
```

**Le fichier de positions** d'un volume donne ses adresses lues par le
géocodeur, dans l'ordre du document. Une adresse est désignée par son
entrée (`entry`) et le rang de son empan parmi ceux de l'entrée, à partir
de 0 (`span`) ; un empan peut en contenir plusieurs. Elle a un point
(longitude, latitude, WGS84) et la taille de l'endroit (`scale` :
`building`, `vicinity`, `street`, `area`), ou la raison de son absence
(`unplaced` : `ambiguous`, `unknown`, `outside`, `no_address`) :

```json
{ "volume": "1807_AD75-PER292",
  "locations": [
    { "entry": "94314853-0eff-5081-a0ed-da8768ec40b2", "span": 1,
      "point": [ 2.325715, 48.868429 ], "scale": "vicinity" } ] }
```

1807 : 20 156 adresses, dont 18 040 placées ; 17 879 entrées sur 20 709
ont au moins un point. 2,1 Mo, 0,6 Mo compressés en gzip.

**Le fichier d'un volume** donne ses métadonnées et ses nœuds dans l'ordre
de lecture ; il omet ce qui se déduit : l'ordre de lecture (le rang dans la
liste), les empans et ancres absents, et `normalized` quand il est le texte
de l'empan tel quel (90 % des empans).

```json
{ "volume": { "id": "1807_AD75-PER292", "title": null, "temporalStart": "1807-01-01" },
  "nodes": [
    { "id": "94314853-0eff-5081-a0ed-da8768ec40b2", "kind": "entry",
      "parentId": "891b0a79-2544-5b16-ae74-3a8975449af0",
      "text": "ARCHÉDÉACON (Edmont) fils aîné, rue Duphot, 4.",
      "spans": [ { "label": "SUBJ", "charStart": 0, "charEnd": 30 },
                 { "label": "ADDR", "charStart": 32, "charEnd": 46 } ],
      "anchors": [ { "page": 7, "x0": 55, "y0": 271, "x1": 437, "y1": 307 } ] } ] }
```

1807 : 22 158 nœuds, 7,2 Mo, 1,3 Mo compressés en gzip. Chargé,
`indexVolume` rétablit ce qui est omis, et calcule l'index des nœuds et
leur texte plié pour la recherche, en entier et par zone.

## 4. Requête → sous-graphe induit

`lib/query/`, fonctions pures sur un volume chargé :

- `selection` : les nœuds que désigne la requête (conjonction de ses
  critères ; sous-arbre : le nœud et tous ses descendants, reconnus par
  leurs ancêtres, `ancestors`), dans l'ordre de lecture ;
- `withContext` : des nœuds et les rubriques au-dessus d'eux, dans
  l'ordre de lecture ;
- `sections` (`facets.ts`) : les rubriques et le nombre d'entrées de leur
  sous-arbre qui contiennent le texte cherché ;
- `explore.ts` : ce que la requête donne sur son volume, sélection et
  rubriques.

Une requête parcourt tout le volume, sans index. Le coût d'une grosse
sélection est son rendu : la Liste la montre par tranches
(`docs/composants/noeud-liste.md`).

## Plus tard

- **Espace** : critère par secteur de la carte.
- **Liens** : leur certitude, quand la jointure de soduco la donnera ;
  liens entre rubriques (`docs/IDEES.md`).
