"use client";

// Vue Frise (docs/DESIGN.md, « Frise ») : la sélection disposée dans le temps, une ligne par
// entrée sélectionnée et sa lignée. Ébauche : le décompte des lignes, avant le dessin.

import { Text } from "@radix-ui/themes";
import { type Links, lineage } from "../lib/query/lineage.ts";
import type { SubgraphNode } from "../lib/query/types.ts";
import type { LoadedVolume } from "../lib/query/volume.ts";

export function Timeline({
  selection,
  volume,
  links,
}: {
  selection: readonly SubgraphNode[];
  /** le volume au focus, celui de la sélection */
  volume: LoadedVolume;
  links: Links;
}) {
  const entries = selection.filter((n) => n.kind === "entry");
  const linked = entries.filter(
    (n) => lineage(links, { volume: volume.meta.id, id: n.id }).length > 1,
  ).length;
  return (
    <Text as="p" size="2" color="gray" mt="4">
      {entries.length} lines, {linked} with links ; {selection.length - entries.length} other nodes
      left aside.
    </Text>
  );
}
