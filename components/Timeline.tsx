"use client";

// Vue Frise (docs/DESIGN.md, « Frise ») : la sélection disposée dans le temps, une ligne par
// entrée sélectionnée et sa lignée, montrées par tranches. Une ligne est un <details> natif,
// comme un nœud de la Liste : sa piste (une barre continue, de la première à la dernière entrée
// de la lignée) puis, ouverte, toute sa lignée en éléments de la Liste ; l'entrée survolée ou au
// focus y est marquée sur la barre.

import { ChevronRightIcon } from "@radix-ui/react-icons";
import type { ScaleTime } from "d3-scale";
import { type CSSProperties, memo, useMemo, useState } from "react";
import { type LineageEntry, type Links, lineage } from "../lib/query/lineage.ts";
import type { SubgraphNode } from "../lib/query/types.ts";
import { ancestors, type LoadedVolume } from "../lib/query/volume.ts";
import { matches } from "../lib/text/matches.ts";
import { position, span, timeScale, yearTicks } from "../lib/timeline/scale.ts";
import { ListNode, type Search } from "./NodeList.tsx";
import { PrintedText } from "./PrintedText.tsx";
import { More, useTranches } from "./Tranches.tsx";

export function Timeline({
  selection,
  volume,
  volumes,
  links,
  search,
}: {
  selection: readonly SubgraphNode[];
  /** le volume au focus, celui de la sélection */
  volume: LoadedVolume;
  /** tous les volumes, chargés, dans l'ordre des dates */
  volumes: readonly LoadedVolume[];
  links: Links;
  search: Search;
}) {
  const entries = useMemo(() => selection.filter((n) => n.kind === "entry"), [selection]);
  const { count, more } = useTranches(entries);
  const byId = useMemo(() => new Map(volumes.map((v) => [v.meta.id, v])), [volumes]);
  const x = useMemo(() => timeScale(volumes.map((v) => v.meta.temporalStart)), [volumes]);
  const focus = position(x, volume.meta.temporalStart);
  // une sélection d'une seule entrée : sa ligne ouverte
  const opened = entries.length === 1 ? entries[0]?.id : undefined;
  const aside = selection.length - entries.length;

  return (
    <div
      className="timeline"
      style={{ "--focus-x": `${focus}%`, "--years": span(x) } as CSSProperties}
    >
      {/* en-tête : le décompte des lignes et ce qui est laissé de côté, puis l'axe des années */}
      <div className="columns timeline-columns">
        <span>
          {entries.length.toLocaleString("en")} {entries.length === 1 ? "entry" : "entries"}
          {aside > 0 && ` · ${aside.toLocaleString("en")} other nodes not shown`}
        </span>
        <span className="track" aria-hidden="true">
          {yearTicks(x).map(({ at, label }) => (
            <span key={label} className="tick" style={{ left: `${at}%` }}>
              {label}
            </span>
          ))}
        </span>
      </div>
      {entries.slice(0, count).map((n) => (
        <LineageRow
          key={n.id}
          node={n}
          chain={lineage(links, { volume: volume.meta.id, id: n.id })}
          volumes={byId}
          x={x}
          open={n.id === opened}
          search={search}
        />
      ))}
      {count < entries.length && <More key={count} onVisible={more} />}
    </div>
  );
}

/**
 * Une ligne : l'entrée sélectionnée (son texte sur une ligne) et la piste de sa lignée ; ouverte,
 * toute la lignée, une entrée par volume précédée de son année. Rendue une fois par texte cherché.
 */
const LineageRow = memo(
  function LineageRow({
    node,
    chain,
    volumes,
    x,
    open,
    search,
  }: {
    node: SubgraphNode;
    chain: LineageEntry[];
    volumes: ReadonlyMap<string, LoadedVolume>;
    x: ScaleTime<number, number>;
    open: boolean;
    search: Search;
  }) {
    // chaque entrée de la lignée : son nœud, son volume et sa position
    const steps = chain.flatMap(({ volume, id }) => {
      const v = volumes.get(volume);
      const n = v?.byId.get(id);
      return v && n ? [{ node: n, volume: v, at: position(x, v.meta.temporalStart) }] : [];
    });
    const years = steps.map((s) => s.volume.meta.temporalStart.slice(0, 4));
    // la lignée est rendue au premier dépliage, puis gardée
    const [unfolded, setUnfolded] = useState(open);
    // l'entrée de la lignée ouverte survolée ou au focus, marquée sur la barre
    const [pointed, setPointed] = useState<string>();
    return (
      <details
        className="node lineage"
        open={open}
        onToggle={(event) => event.currentTarget.open && setUnfolded(true)}
      >
        {/* libellé : le texte, puis les années de la lignée (hors du texte, qui est coupé ;
            identifiants distincts de ceux de la même entrée dans la lignée ouverte) */}
        <summary
          className="row line timeline-line"
          aria-labelledby={`lineage-${node.id} years-${node.id}`}
        >
          <span className="text text-entry">
            <ChevronRightIcon className="chevron" aria-hidden="true" />
            <span id={`lineage-${node.id}`} className="label">
              <PrintedText
                text={node.text}
                spans={node.spans}
                matches={matches(node.text, node.spans, search)}
              />
            </span>
          </span>
          <span id={`years-${node.id}`} className="visually-hidden">
            in {years.join(", ")}
          </span>
          <span className="track" aria-hidden="true">
            {steps.slice(1).map((s, i) => {
              const from = steps[i]?.at ?? s.at;
              return (
                <span
                  key={s.node.id}
                  className="link"
                  style={{ left: `${from}%`, width: `${s.at - from}%` }}
                />
              );
            })}
            {steps.map((s) => (
              <span
                key={s.node.id}
                className="mark"
                data-pointed={s.node.id === pointed || undefined}
                style={{ left: `${s.at}%` }}
              />
            ))}
          </span>
        </summary>
        <div className="detail">
          {unfolded &&
            steps.map((s, i) => (
              <ListNode
                key={s.node.id}
                node={s.node}
                path={[...ancestors(s.volume, s.node)].reverse()}
                open={false}
                search={search}
                lead={years[i]}
                onPoint={(on) => setPointed(on ? s.node.id : undefined)}
              />
            ))}
        </div>
      </details>
    );
  },
  (a, b) =>
    a.node === b.node &&
    a.chain.length === b.chain.length &&
    a.volumes === b.volumes &&
    a.x === b.x &&
    a.open === b.open &&
    a.search.text === b.search.text &&
    a.search.zones?.join() === b.search.zones?.join(),
);
