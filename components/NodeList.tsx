// Vue Liste (docs/composants/noeud-liste.md) : la sélection dans ses rubriques, à plat, montrée
// par tranches ; tout nœud est une ligne qui déplie sa fiche juste dessous (<details> natif).

import { ChevronRightIcon } from "@radix-ui/react-icons";
import { type CSSProperties, memo, type ReactNode, useMemo, useState } from "react";
import { withContext } from "../lib/query/explore.ts";
import type { Query } from "../lib/query/query.ts";
import type { SubgraphNode } from "../lib/query/types.ts";
import type { LoadedVolume } from "../lib/query/volume.ts";
import { matches } from "../lib/text/matches.ts";
import { NodeDetail } from "./NodeDetail.tsx";
import { PrintedText } from "./PrintedText.tsx";
import { More, useTranches } from "./Tranches.tsx";

/**
 * `selection` : les nœuds sélectionnés, dans l'ordre de lecture ; `volume` : leur volume, d'où
 * la Liste tire le contexte ; `search` : le
 * texte cherché et ses zones, surligné dans les lignes.
 */
export function NodeList({
  selection,
  volume,
  search,
}: {
  selection: SubgraphNode[];
  volume: LoadedVolume;
  search: Search;
}) {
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
      <ListNode key={n.id} node={n} path={path} open={n.id === opened} search={search} />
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

  return (
    <>
      {/* en-tête : le décompte de la sélection (les lignes de l'export, pas le contexte), puis le
          titre de la colonne des pages */}
      <div className="columns">
        <span>{selection.length.toLocaleString("en")} selected</span>
        <span className="page" aria-hidden="true">
          Page
        </span>
      </div>
      {children.get(null)?.map((n) => render(n, []))}
      {count < selection.length && <More key={count} onVisible={more} />}
    </>
  );
}

/** Texte cherché et zones fouillées, dont la Liste surligne les correspondances. */
export type Search = Pick<Query, "text" | "zones">;

/**
 * Un nœud, quel que soit son type : seul son texte change. Sa fiche est rendue au premier
 * dépliage, puis gardée. Rendu une fois par texte cherché : une tranche de plus ne rend que ses
 * nœuds (son chemin ne dépend que du nœud).
 */
export const ListNode = memo(
  function ListNode({
    node,
    path,
    open,
    search,
    lead,
    onPoint,
  }: {
    node: SubgraphNode;
    path: SubgraphNode[];
    open: boolean;
    search: Search;
    /** ce qui précède le texte (l'année du volume, dans la Frise) */
    lead?: string;
    /** appelée quand la ligne est survolée ou prend le focus (true), puis les perd (false) ;
     * hors de la comparaison du memo : elle ne doit dépendre que du nœud */
    onPoint?: (pointed: boolean) => void;
  }) {
    const [unfolded, setUnfolded] = useState(open);
    return (
      <details
        className="node"
        open={open}
        onToggle={(event) => event.currentTarget.open && setUnfolded(true)}
      >
        {/* biome-ignore lint/a11y/noStaticElementInteractions: <summary> est interactif, il ouvre son <details> */}
        <summary
          className="row line"
          aria-labelledby={`text-${node.id}`}
          onMouseEnter={onPoint && (() => onPoint(true))}
          onMouseLeave={onPoint && (() => onPoint(false))}
          onFocus={onPoint && (() => onPoint(true))}
          onBlur={onPoint && (() => onPoint(false))}
        >
          <span className={`text text-${node.kind}`}>
            <ChevronRightIcon className="chevron" aria-hidden="true" />
            <span id={`text-${node.id}`} className="label">
              {lead !== undefined && <span className="lead">{lead}</span>}
              {node.kind === "out_of_scope" && (
                <span className="visually-hidden">Out of scope: </span>
              )}
              <PrintedText
                text={node.text}
                spans={node.spans}
                matches={matches(node.text, node.spans, search)}
              />
            </span>
          </span>
          <span className="page">{node.anchors[0]?.page}</span>
        </summary>
        <div className="detail">{unfolded && <NodeDetail node={node} path={path} />}</div>
      </details>
    );
  },
  (a, b) =>
    a.node === b.node &&
    a.lead === b.lead &&
    a.open === b.open &&
    a.search.text === b.search.text &&
    a.search.zones?.join() === b.search.zones?.join(),
);
