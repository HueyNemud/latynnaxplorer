// Les endroits où se répartit une sélection (vue Carte, docs/DESIGN.md), en fonction pure :
// components/MapView.tsx les dessine.

import type { LonLat, SubgraphNode, UnplacedReason } from "../query/types.ts";
import type { LocationsFile } from "../query/volume.ts";

/** Un endroit de la carte et ses entrées sélectionnées. */
export interface Place {
  point: LonLat;
  /** placées à la maison ou à ses abords ; sinon au milieu d'une voie ou d'une zone */
  precise: boolean;
  /** sans doublon, dans l'ordre du document */
  entries: SubgraphNode[];
}

/** Des entrées sélectionnées sans aucun point, pour la même raison. */
export interface Unplaced {
  reason: UnplacedReason;
  /** dans l'ordre de lecture */
  entries: SubgraphNode[];
}

/** Rayon du cercle d'un endroit, en pixels : son aire est proportionnelle au nombre d'entrées.
 * Une seule échelle, quels que soient la sélection et le zoom : la légende ne change pas. */
export const radiusOf = (entries: number) => 3 * Math.sqrt(entries);

/**
 * Les endroits d'une sélection. Une entrée à plusieurs adresses est à plusieurs endroits, mais une
 * seule fois au même. Au même point, les adresses précises et les autres font deux endroits : le
 * milieu d'une rue peut tomber sur une maison.
 */
export function placesOf(
  selection: readonly SubgraphNode[],
  { locations }: LocationsFile,
): Place[] {
  const selected = new Map(selection.map((n) => [n.id, n]));
  const places = new Map<string, Place>();
  for (const location of locations) {
    const entry = selected.get(location.entry);
    if (!("point" in location) || entry === undefined) continue;
    const { point, scale } = location;
    const precise = scale === "building" || scale === "vicinity";
    const key = `${point} ${precise}`;
    const place = places.get(key);
    if (place === undefined) places.set(key, { point, precise, entries: [entry] });
    else if (!place.entries.includes(entry)) place.entries.push(entry);
  }
  return [...places.values()];
}

/** Dans quel ordre donner les raisons : de ce qu'on sait le plus à ce qu'on sait le moins. */
const REASONS: readonly UnplacedReason[] = ["ambiguous", "unknown", "outside", "no_address"];

/** Les entrées d'une sélection absentes de la carte, par raison (celle de leur première adresse) ;
 * une entrée où soduco n'a pas trouvé d'adresse n'a pas de position du tout. Les rubriques et les
 * éléments hors champ n'ont pas d'adresse : ils ne comptent pas. */
export function unplacedOf(
  selection: readonly SubgraphNode[],
  { locations }: LocationsFile,
): Unplaced[] {
  const reasons = new Map<string, UnplacedReason | "placed">();
  for (const location of locations) {
    if ("point" in location) reasons.set(location.entry, "placed");
    else if (!reasons.has(location.entry)) reasons.set(location.entry, location.unplaced);
  }
  const groups = Map.groupBy(
    selection.filter((n) => n.kind === "entry"),
    (n) => reasons.get(n.id) ?? "no_address",
  );
  return REASONS.flatMap((reason) => {
    const entries = groups.get(reason);
    return entries ? [{ reason, entries }] : [];
  });
}
