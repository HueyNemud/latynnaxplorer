# Sprints

Feuille de route courte, revue à la fin de chaque sprint : on ne planifie que
les prochaines étapes. Chaque sprint est petit, se fait sur sa propre branche
et arrive dans `main` par une PR relue et fusionnée par l'utilisateur. Son
contenu exact est proposé puis validé avant d'écrire du code (périmètre,
dépendances, choix discutables).

## Faits

| Sprint | PR | Résultat |
|---|---|---|
| Modèle de données | #1 | schéma, validation et import d'un volume soduco |
| 1, intégration continue | #2 | CI, `main` protégée, Renovate |
| 2, requête → sous-graphe | #10 | `?subtree=`, sous-graphe induit, base de test |
| Entretien | #7, #8, #11, #26, #27 | `postgres` v4, TypeScript 7, hooks sur tout ce que Biome vérifie |
| 3, concept de design | #12, #13 | `docs/DESIGN.md`, dépendances de Next.js |
| 4, fiche d'un nœud | #14 | Next.js, fiche en clés / valeurs |
| 5 et 6, vue Liste | #15, #16 | liste à plat, guides de niveau, intitulés fixés |
| 7, sélectionner par le contenu | #17 | recherche par texte, champ de recherche |
| 8, facettes de structure | #18 | panneaux Volumes et Contents, `subtree` répétable |
| 9, nettoyage du code | #19 | code et feuille de style remis au propre |
| 10, facettes et Liste d'accord | #20 | sélection vide sans entrée par défaut |
| 11, passage à Radix Themes | #21 | interface Radix, fiche au dépliage, application à chaque case |
| 12, données en local | #22, #23 | site statique, un fichier par volume, volumes à la demande |
| 13, audit du code | #24 | code mort retiré, une sélection par volume, commentaires et CSS resserrés |
| Barre de la vue fixée | #25 | recherche toujours visible, la liste défile dessous |
| Recherche par zone | #28 | `in` (sujet, description, adresse, reste), boutons des zones, bouton Search |
| 14, sélection et vues | #29 | sélection commune aux vues, Liste par tranches, facettes rendues seulement si elles changent, guides d'un seul gris |
| Vocabulaire et docs | #30 | un terme par objet, une ligne par décision, fiches resserrées |
| Mise en ligne | #31 | GitHub Pages, volumes dans une release |
| 15, export | #32 | CSV de la sélection, une colonne par niveau de rubrique et par libellé d'empan |
| 16, surlignage | #33 | correspondances sur fond iris opaque, là où elles sélectionnent ; un empan = un élément |
| 17, réglages | #34 | bouton « ⚙ », fonds des empans montrés ou cachés, mémorisé dans le navigateur |
| 18, requête vide | #35 | un critère absent ne filtre rien, requête vide = tous les volumes, bouton All retiré |
| 19, barre de la sélection | #36 | barre de la sélection commune aux vues, outils de la vue après un trait |
| 20, nettoyage | #37 | docs d'accord avec le code, brief initial retiré, calcul des arcs retiré, fiche par `onToggle`, barre en `Flex` de Radix |
| 21, barre et retours | #39 | barre qui passe à la ligne, menu Export, zone qui relance la recherche, icônes Radix |
| 22, hors champ | #40 | hors champ écartés par défaut, menu des réglages de l'application (General, List) |
| 24, volume au focus | #42 | sélection limitée au volume au focus, `volume` dans l'URL, seul ce volume téléchargé ; case ronde sur la vignette au focus |

## En cours : sprint 25, Frise (`feat/frise`)

Suivre une entrée d'annuaire en annuaire par les liens de soduco
(`docs/DESIGN.md`, « Frise »).

1. Docs : modèle, concept, décisions ; demande de la jointure `splink` à
   soduco.
2. Export des liens depuis les appariements `splink` (`csv-parse`),
   fixture complétée.
3. Lignées dans `lib/`, testées sur la fixture.
4. Chargement de plusieurs volumes.
5. Choix de la vue, dans l'URL.
6. Vue Frise (`d3-scale`) : maquettes sur captures, puis code.

## Ensuite

- Sprint 26, collection : des entrées retenues à la main, de tous les
  volumes, dans l'URL ; une vignette Collection dans le panneau Volumes,
  qu'on met au focus comme un volume ; on y glisse une ligne de la Liste
  (ou bouton « Pin » de la fiche).
- Sprint 23, facettes (`feat/facettes`) :
  - Clear de Contents : « Clear sections », caché quand il ne sert pas mais
    gardant sa place (`visibility: hidden`), pour que l'arbre ne saute pas ;
    vérifié sur captures, case cochée puis décochée.
  - Écran étroit : sous 64 rem (panneaux 34,5 rem + Liste 30 rem), Volumes
    et Contents repliés au chargement (`matchMedia`, lu une fois). Pas de
    tiroir.

## Hors sprint : demandes à soduco

À transmettre par l'utilisateur ; rien n'est contourné ici.

- `docs/demandes/soduco_intitules_titres.md` : deux intitulés de titres
  gardent des marques Markdown (`##` au milieu, `\` final).
- `docs/demandes/soduco_jointure_splink.md` : la jointure des
  appariements `splink`, à la place des appariements bruts que lit la
  Frise.
- `docs/demandes/soduco_noeud_racine.md` : un vrai nœud racine par volume.
  Sans lui, 1807 a 133 racines, et ses 90 éléments hors champ à la racine ne
  se sélectionnent que par la recherche, réglage coché.

## Plus tard (non planifié)

Vues Page (IIIF) et Carte, avec leurs critères (page, zone) ; critère de
période posé sur la Frise ; géocodage ; « suivre » ; autres annuaires ;
deux vues côte à côte. Pistes détaillées dans `docs/IDEES.md`. Chacun aura
son sprint, proposé le moment venu.
