// Vue Liste (docs/composants/noeud-liste.md, docs/DESIGN.md « Liste et temps ») : la sélection
// dans ses rubriques, à plat, montrée par tranches ; tout nœud est une ligne qui déplie sa fiche
// juste dessous (ListNode), avec sa piste dans la colonne du temps, sous l'axe des années.

import type { ScaleTime } from "d3-scale";
import { type CSSProperties, type ReactNode, useMemo } from "react";
import { withContext } from "../lib/query/explore.ts";
import type { SubgraphNode } from "../lib/query/types.ts";
import type { LoadedVolume } from "../lib/query/volume.ts";
import { position, span } from "../lib/timeline/scale.ts";
import { type Time, TimeAxis } from "./Lineage.tsx";
import { ListNode, type Search } from "./ListNode.tsx";
import { More, useTranches } from "./Tranches.tsx";

/**
 * `selection` : les nœuds sélectionnés, dans l'ordre de lecture ; `volume` : leur volume, d'où
 * la Liste tire le contexte ; `search` : le texte cherché et ses zones, surligné dans les lignes ;
 * `x` : l'échelle du temps ; `empty` : les années sans annuaire ;
 * `lineages` : les liens et tous les volumes, une fois arrivés.
 */
export function NodeList({
  selection,
  volume,
  search,
  x,
  empty,
  lineages,
}: {
  selection: SubgraphNode[];
  volume: LoadedVolume;
  search: Search;
  x: ScaleTime<number, number>;
  empty: Time["empty"];
  lineages: Time["loaded"];
}) {
  const time = useMemo<Time>(
    () => ({ x, empty, volume: volume.meta.id, loaded: lineages }),
    [x, empty, volume, lineages],
  );
  // nombre de nœuds sélectionnés montrés, pour cette sélection ; une autre repart d'une tranche
  const { count, more } = useTranches(selection);
  // les nœuds montrés et leur contexte (rubriques ancêtres)
  const shown = useMemo(
    () => withContext(volume, selection.slice(0, count)),
    [volume, selection, count],
  );
  // une sélection d'un seul nœud : montré déplié
  const opened = selection.length === 1 ? selection[0]?.id : undefined;

  const ids = new Set(shown.map((n) => n.id));
  // enfants de chaque nœud montré, dans l'ordre de lecture ; null : les nœuds sans parent montré
  const children = Map.groupBy(shown, (n) =>
    n.parentId !== null && ids.has(n.parentId) ? n.parentId : null,
  );

  // un nœud et, pour une rubrique, son contenu ; `path` : son chemin (rubriques montrées, de la
  // racine au parent), qui donne aussi sa profondeur
  const render = (n: SubgraphNode, path: SubgraphNode[]): ReactNode => {
    const node = (
      <ListNode
        key={n.id}
        node={n}
        path={path}
        open={n.id === opened}
        search={search}
        time={time}
      />
    );
    if (n.kind !== "section") return node;
    return (
      <section
        key={n.id}
        className="section"
        aria-labelledby={`text-${n.id}`}
        style={{ "--depth": path.length } as CSSProperties}
      >
        {node}
        {children.get(n.id)?.map((c) => render(c, [...path, n]))}
      </section>
    );
  };

  // la colonne du temps : 3 rem par année, la colonne du volume au focus marquée (CSS)
  const style = {
    "--years": span(x),
    "--focus-x": `${position(x, volume.meta.temporalStart)}%`,
  } as CSSProperties;
  return (
    <div className="list" style={style}>
      {/* en-tête : le décompte de la sélection (les lignes de l'export, pas le contexte), puis
          l'axe des années */}
      <div className="columns">
        <span>{selection.length.toLocaleString("en")} selected</span>
        <TimeAxis x={x} />
      </div>
      {children.get(null)?.map((n) => render(n, []))}
      {count < selection.length && <More key={count} onVisible={more} />}
    </div>
  );
}
