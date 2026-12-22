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
| 25, Frise | #44 | liens `splink` exportés, lignées ; la Liste porte une colonne du temps (axe `d3-scale`, lignée en barre) à la place des pages ; une entrée liée déplie sa lignée ; vue collée aux panneaux et étirée à droite ; Export au bord droit |
| 26, habillage | #45 | page à l'encre, bande de papier, Alegreya, barre en verre ; volumes en signets, Sections ; colonne du temps en marge avec poignée ; une seule couleur de sélection |
| 27, sections et vues | #46 | Sections et la bande en une fenêtre, volume ouvert en onglet ; pile en carrousel et décennies ; onglets des vues ; barre en thème sombre, loupe et zones dans le champ ; papier et or |
| 28, gamme lin | #47 | style clair : page de lin, papier crème, vermillon pour la sélection, lignées brun-gris ; barre et signets sur le papier ; zones sarcelle, vert, prune |
| Audit du code | #48 | trois bugs corrigés (volume en échec, cases au retour arrière, onglet survolé), code et CSS factorisés, choix faits main justifiés |

## Prochain : sprint 29, collection (`feat/collection`)

Des entrées retenues à la main, de tous les volumes, dans l'URL ; un
signet Collection dans la pile des volumes, qu'on ouvre comme un
volume ; on y glisse une ligne de la Liste (ou bouton « Pin » de la
fiche). La Liste et l'export montrent alors la collection.

## Sprint 30, vue Carte (`feat/carte`)

Voir comment la sélection se répartit dans Paris, sur le plan Verniquet de
l'APUR, avec MapLibre. 1807 d'abord, seul volume géocodé.

1. Données : export des positions (fait).
2. Fond : MapLibre, onglet Map, `view=map`, plan Verniquet (fait).
3. Points : un cercle par position, d'aire proportionnelle au nombre
   d'entrées ; plein (maison, abords) ou vide (rue, quartier) (fait).
4. Détail : décompte des entrées non placées ; un clic sur un cercle liste
   ses entrées.

Hors du sprint : critère par secteur, coordonnées dans l'export CSV,
déménagements, choix du fond, tuiles vectorielles (serveur Martin).

## Ensuite

- Sprint 23, facettes (`feat/facettes`) :
  - Écran étroit, sous 1 100 px : comment replier les facettes, que devient
    la colonne du temps (`docs/IDEES.md`).
  - Ouvrir un volume ramène la pile en haut : dans une longue pile, le
    signet du volume ouvert n'est plus visible.

## Hors sprint : demandes à soduco

À transmettre par l'utilisateur ; rien n'est contourné ici.

- `docs/demandes/soduco_geocodage.md` : géocoder les trois autres volumes,
  pour la carte.
- `docs/demandes/soduco_intitules_titres.md` : deux intitulés de titres
  gardent des marques Markdown (`##` au milieu, `\` final).
- `docs/demandes/soduco_jointure_splink.md` : la jointure des
  appariements `splink`, à la place des appariements bruts que lit la
  Liste.
- `docs/demandes/soduco_noeud_racine.md` : un vrai nœud racine par volume.
  Sans lui, 1807 a 133 racines, et ses 90 éléments hors champ à la racine ne
  se sélectionnent que par la recherche, réglage coché.

## Plus tard (non planifié)

Vue Page (IIIF) ; critères par page et par secteur de la carte ; critère de
période posé sur la colonne du temps ; « suivre » ; autres annuaires ;
deux vues côte à côte. Pistes détaillées dans `docs/IDEES.md`. Chacun aura
son sprint, proposé le moment venu.
