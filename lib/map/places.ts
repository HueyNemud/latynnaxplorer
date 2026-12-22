// Les endroits où se répartit une sélection (vue Carte, docs/DESIGN.md), en fonction pure :
// components/MapView.tsx les dessine.

import type { LonLat, SubgraphNode } from "../query/types.ts";
import type { LocationsFile } from "../query/volume.ts";

/** Un endroit de la carte et ses entrées sélectionnées. */
export interface Place {
  point: LonLat;
  /** placées à la maison ou à ses abords ; sinon au milieu d'une voie ou d'une zone */
  precise: boolean;
  /** sans doublon, dans l'ordre du document */
  entries: string[];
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
  const selected = new Set(selection.map((n) => n.id));
  const places = new Map<string, Place>();
  for (const location of locations) {
    if (!("point" in location) || !selected.has(location.entry)) continue;
    const { entry, point, scale } = location;
    const precise = scale === "building" || scale === "vicinity";
    const key = `${point} ${precise}`;
    const place = places.get(key);
    if (place === undefined) places.set(key, { point, precise, entries: [entry] });
    else if (!place.entries.includes(entry)) place.entries.push(entry);
  }
  return [...places.values()];
}
