// Élément de la Liste (docs/composants/noeud-liste.md) : une ligne qui déplie sa fiche juste
// dessous (<details> natif), le même pour tout nœud. Dans la Liste, la ligne a sa piste (colonne
// du temps) ; une entrée liée déplie sa lignée plutôt que sa fiche : ses entrées, une par
// volume, en éléments de la Liste sans piste, chacune dépliant sa fiche.

import { ChevronRightIcon } from "@radix-ui/react-icons";
import { memo, useState } from "react";
import type { Query } from "../lib/query/query.ts";
import type { SubgraphNode } from "../lib/query/types.ts";
import { ancestors } from "../lib/query/volume.ts";
import { matches } from "../lib/text/matches.ts";
import { lineageSteps, type Step, type Time, Track } from "./Lineage.tsx";
import { NodeDetail } from "./NodeDetail.tsx";
import { PrintedText } from "./PrintedText.tsx";

/** Texte cherché et zones fouillées, dont les vues surlignent les correspondances. */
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
    time,
    lead,
    page,
    onPoint,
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
    /** appelée quand la ligne est survolée ou prend le focus (true), puis les perd (false) ;
     * hors de la comparaison du memo : elle ne doit dépendre que du nœud */
    onPoint?: (pointed: boolean) => void;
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
        {/* biome-ignore lint/a11y/noStaticElementInteractions: <summary> est interactif, il ouvre son <details> */}
        <summary
          className="row line"
          aria-labelledby={`text-${node.id}`}
          onMouseEnter={onPoint && (() => onPoint(true))}
          onMouseLeave={onPoint && (() => onPoint(false))}
          onFocus={onPoint && (() => onPoint(true))}
          onBlur={onPoint && (() => onPoint(false))}
        >
          {page !== undefined && (
            <span className="page" title={`Page ${page}`}>
              {page}
            </span>
          )}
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
          {time && <Track steps={steps} empty={time.empty} pointed={pointed} />}
        </summary>
        {/* biome-ignore lint/a11y/useKeyWithClickEvents lint/a11y/noStaticElementInteractions: au clavier, la ligne (<summary>) replie déjà l'entrée */}
        <div
          className="detail"
          onClick={(event) => {
            // un clic dans la fiche hors du texte et des entrées de la lignée (sur la frise, entre
            // les champs) replie l'entrée, comme sur sa ligne ; pas en fin de sélection de texte
            const target = event.target as Element;
            if (target.matches(BLANK) && getSelection()?.isCollapsed !== false)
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
    a.search.text === b.search.text &&
    a.search.zones?.join() === b.search.zones?.join(),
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
    <div className="lineage">
      {steps.map((s) => (
        <ListNode
          key={s.node.id}
          node={s.node}
          path={[...ancestors(s.volume, s.node)].reverse()}
          open={false}
          search={search}
          lead={s.year}
          onPoint={(on) => onPoint(on ? s.node.id : undefined)}
        />
      ))}
    </div>
  );
}
