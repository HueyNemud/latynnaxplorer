// Élément de la Liste (docs/composants/noeud-liste.md) : une ligne qui déplie sa fiche juste
// dessous (<details> natif), le même pour tout nœud. Dans la Liste, la ligne a sa piste (colonne
// du temps) ; une entrée liée déplie sa lignée plutôt que sa fiche : ses entrées, une par
// volume, en éléments de la Liste sans piste, chacune dépliant sa fiche.

import { ChevronRightIcon } from "@radix-ui/react-icons";
import { VisuallyHidden } from "@radix-ui/themes";
import { memo, useState } from "react";
import { type Search, sameSearch } from "../lib/query/query.ts";
import type { SubgraphNode } from "../lib/query/types.ts";
import { pathOf, yearLabel } from "../lib/query/volume.ts";
import { matches } from "../lib/text/matches.ts";
import { lineageSteps, type Step, type Time, Track } from "./Lineage.tsx";
import { NodeDetail } from "./NodeDetail.tsx";
import { PrintedText } from "./PrintedText.tsx";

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
    time,
    lead,
    page,
  }: {
    node: SubgraphNode;
    path: SubgraphNode[];
    open: boolean;
    search: Search;
    /** de quoi dessiner sa piste et sa lignée ; absent : ni piste ni lignée (une entrée de la
     * lignée d'une autre) */
    time?: Time;
    /** ce qui précède le texte (l'année du volume, dans une lignée) */
    lead?: string;
    /** sa page, s'il en commence une dans la Liste : dans la marge de la bande */
    page?: number;
  }) {
    const [unfolded, setUnfolded] = useState(open);
    const steps = time ? lineageSteps(time, node) : [];
    // l'entrée de la lignée dépliée survolée ou au focus, marquée sur la piste
    const [pointed, setPointed] = useState<string>();
    return (
      <details
        className="node"
        open={open}
        onToggle={(event) => {
          const details = event.currentTarget;
          if (!details.open) return;
          setUnfolded(true);
          // un intitulé fixé : sa fiche, dans le flux sous sa place d'origine, peut être au-dessus
          // de la vue ; on la fait venir sous l'intitulé
          if (details.matches(".section > .node:first-child"))
            requestAnimationFrame(() =>
              details.querySelector(":scope > .detail")?.scrollIntoView({ block: "nearest" }),
            );
        }}
      >
        <summary className="row line" aria-labelledby={`text-${node.id}`}>
          {page !== undefined && (
            <span className="page" title={`Page ${page}`}>
              {page}
            </span>
          )}
          <span className={`text text-${node.kind}`}>
            <ChevronRightIcon className="chevron" aria-hidden="true" />
            <span id={`text-${node.id}`} className="label">
              {lead !== undefined && <span className="lead">{lead}</span>}
              {node.kind === "out_of_scope" && <VisuallyHidden>Out of scope: </VisuallyHidden>}
              <PrintedText
                text={node.text}
                spans={node.spans}
                matches={matches(node.text, node.spans, search)}
              />
            </span>
          </span>
          {time && <Track steps={steps} x={time.x} pointed={pointed} />}
        </summary>
        {/* biome-ignore lint/a11y/useKeyWithClickEvents lint/a11y/noStaticElementInteractions: au clavier, la ligne (<summary>) replie déjà l'entrée */}
        <div
          className="detail"
          onClick={(event) => {
            // un clic dans la fiche hors du texte et des entrées de la lignée (sur la frise, entre
            // les champs) replie l'entrée, comme sur sa ligne ; pas en fin de sélection de texte
            const target = event.target as Element;
            const blank =
              target.matches(BLANK) && target.closest(".detail") === event.currentTarget;
            if (blank && getSelection()?.isCollapsed !== false)
              (event.currentTarget.parentElement as HTMLDetailsElement).open = false;
          }}
        >
          {unfolded &&
            (steps.length > 1 ? (
              <LineageList steps={steps} search={search} onPoint={setPointed} />
            ) : (
              <NodeDetail node={node} path={path} />
            ))}
        </div>
      </details>
    );
  },
  (a, b) =>
    a.node === b.node &&
    a.time === b.time &&
    a.lead === b.lead &&
    a.page === b.page &&
    a.open === b.open &&
    sameSearch(a.search, b.search),
);

/** Les vides d'une fiche : là, un clic replie l'entrée (components/NodeDetail.tsx) */
const BLANK = ".detail, .lineage, .detail-group, .rt-DataListItem";

/** La lignée dépliée : une entrée par volume précédée de son année, chacune l'élément de la
 * Liste, sans piste ; `onPoint` : l'entrée survolée ou au focus (undefined : aucune). */
function LineageList({
  steps,
  search,
  onPoint,
}: {
  steps: Step[];
  search: Search;
  onPoint: (id: string | undefined) => void;
}) {
  return (
    <ul className="lineage">
      {steps.map((s) => (
        <li
          key={s.node.id}
          onMouseEnter={() => onPoint(s.node.id)}
          onMouseLeave={() => onPoint(undefined)}
          onFocus={() => onPoint(s.node.id)}
          onBlur={() => onPoint(undefined)}
        >
          <ListNode
            node={s.node}
            path={pathOf(s.volume, s.node)}
            open={false}
            search={search}
            lead={yearLabel(s.year)}
          />
        </li>
      ))}
    </ul>
  );
}
