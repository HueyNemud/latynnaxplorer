// Formes des données que rendent les requêtes (lib/query/), partagées avec les composants : des
// types seuls.

export type NodeKind = "entry" | "section" | "out_of_scope";
/** sujet, description, adresse */
export type SpanLabel = "SUBJ" | "DESC" | "ADDR";

/** Place d'un empan dans `text` brut, en points de code, fin exclue. */
export interface SpanRange {
  label: SpanLabel;
  charStart: number;
  charEnd: number;
}

/** Champ structuré d'une entrée. */
export interface Span extends SpanRange {
  normalized: string;
}

/** Boîte du nœud sur une page du PDF (repère soduco 0–1000, origine en haut à gauche). */
export interface Anchor {
  page: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Longitude et latitude, en degrés WGS84. */
export type LonLat = [number, number];

/** Taille de l'endroit où une adresse est placée : la maison, ses abords, une portion de voie, ou
 * une zone sans voie connue. */
export type LocationScale = "building" | "vicinity" | "street" | "area";

/** Pourquoi une adresse n'est pas placée : plusieurs endroits possibles, aucun connu, hors de
 * Paris, ou rien d'une adresse dans le texte. */
export type UnplacedReason = "ambiguous" | "unknown" | "outside" | "no_address";

export interface SubgraphNode {
  id: string;
  kind: NodeKind;
  parentId: string | null;
  documentReadingOrder: number;
  text: string;
  /** Dans l'ordre du texte ; vide hors entrées. */
  spans: Span[];
  /** Dans l'ordre des pages ; vide si le nœud n'a aucune ligne boîtée. */
  anchors: Anchor[];
}

/** Métadonnées d'un volume. */
export interface Volume {
  /** dc:identifier, ex. « 1807_AD75-PER292 » */
  id: string;
  /** dc:title ; null tant qu'il n'est pas renseigné */
  title: string | null;
  /** début de dcterms:temporal, AAAA-MM-JJ */
  temporalStart: string;
}

export interface FacetSection {
  id: string;
  /** rubrique parente ; null au premier niveau du volume */
  parentId: string | null;
  /** intitulé tel que soduco le donne */
  text: string;
  /** entrées du sous-arbre, la rubrique comprise ; qui contiennent le texte cherché, s'il y en a */
  entries: number;
}
