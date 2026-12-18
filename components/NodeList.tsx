// Vue Liste (docs/composants/noeud-liste.md, docs/DESIGN.md « Liste et temps ») : la sélection
// dans ses rubriques, à plat, montrée par tranches ; tout nœud est une ligne qui déplie sa fiche
// juste dessous (ListNode), avec sa piste dans la colonne du temps, sous l'axe des années.

import type { ScaleTime } from "d3-scale";
import { type CSSProperties, type ReactNode, useLayoutEffect, useMemo, useRef } from "react";
import { withContext } from "../lib/query/explore.ts";
import type { SubgraphNode } from "../lib/query/types.ts";
import type { LoadedVolume } from "../lib/query/volume.ts";
import { position } from "../lib/timeline/scale.ts";
import { type Time, TimeAxis } from "./Lineage.tsx";
import { ListNode, type Search } from "./ListNode.tsx";
import { useSetting } from "./Settings.tsx";
import { More, useTranches } from "./Tranches.tsx";

/** Largeur souhaitée pour la colonne du temps, en rem (app/globals.css, .list) : 0, celle de la
 * marge à droite de la bande ; au plus, de quoi laisser à la bande sa largeur de repli. */
const WANT_MAX = 40;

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

  // la colonne du temps : la largeur souhaitée, choisie par la poignée et gardée dans le
  // navigateur ; la colonne du volume au focus marquée (CSS)
  const [want, setWant] = useSetting("latynnaxplorer:timeline", 0);
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => stackHeadings(ref.current));
  const style = {
    "--want": `${want}rem`,
    "--focus-x": `${position(x, volume.meta.temporalStart)}%`,
  } as CSSProperties;
  return (
    <div ref={ref} className="list" style={style}>
      {/* en-tête : l'axe des années, au-dessus de la colonne du temps */}
      <div className="columns">
        <span />
        <TimeAxis x={x} />
      </div>
      <Grip want={want} onWant={setWant} />
      {children.get(null)?.map((n) => render(n, []))}
      {count < selection.length && <More key={count} onVisible={more} />}
    </div>
  );
}

/** Poignée entre la bande et la colonne du temps : tirée, ou au clavier par les flèches, elle
 * élargit la colonne du temps, qui rétrécit la bande, ou l'inverse ; un double-clic rend la
 * bande la plus large. Elle part de la largeur où est la colonne du temps. */
function Grip({ want: wanted, onWant }: { want: number; onWant: (rem: number) => void }) {
  // largeur de la colonne du temps, en rem, lue dans l'en-tête de la Liste
  const measure = (grip: HTMLElement): [number, number] => {
    const columns = grip.parentElement?.querySelector(".columns");
    const track = columns ? getComputedStyle(columns).gridTemplateColumns.split(" ")[1] : "0";
    const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    return [Number.parseFloat(track ?? "0") / rem, rem];
  };
  const want = (rem: number) => onWant(Math.min(WANT_MAX, Math.max(0, Math.round(rem * 2) / 2)));
  return (
    // biome-ignore lint/a11y/useSemanticElements: un séparateur déplaçable n'a pas d'élément natif
    <div
      className="grip"
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label="Width of the timeline"
      aria-valuemin={0}
      aria-valuemax={WANT_MAX}
      aria-valuenow={wanted}
      title="Drag to resize the list and the timeline"
      onPointerDown={(event) => {
        const grip = event.currentTarget;
        const [from, rem] = measure(grip);
        const start = event.clientX;
        grip.setPointerCapture(event.pointerId);
        grip.onpointermove = (move) => want(from - (move.clientX - start) / rem);
        grip.onpointerup = () => {
          grip.onpointermove = null;
        };
      }}
      onKeyDown={(event) => {
        const step = { ArrowLeft: 1, ArrowRight: -1 }[event.key];
        if (step) want(measure(event.currentTarget)[0] + step);
      }}
      onDoubleClick={() => onWant(0)}
    />
  );
}

/** Les intitulés fixés, empilés sous l'en-tête : chacun sous le bas de celui de sa rubrique
 * parente (--top de sa rubrique), son propre bas (--stuck) là où vient la fiche d'un intitulé
 * ouvert. Mesurés, car un intitulé long revient à la ligne ; de nouveau à chaque changement de
 * taille (fenêtre, poignée, rubrique dessinée en arrivant à l'écran). */
function stackHeadings(list: HTMLElement | null) {
  if (!list) return;
  const headings = list.querySelectorAll<HTMLElement>(".section > .node:first-child > .line");
  const header = list.querySelector<HTMLElement>(".columns")?.offsetHeight ?? 0;
  const observer = new ResizeObserver(() => {
    for (const line of headings) {
      const section = line.closest<HTMLElement>(".section");
      const parent = section?.parentElement?.closest<HTMLElement>(".section");
      const top = parent ? Number.parseFloat(parent.style.getPropertyValue("--stuck")) : header;
      section?.style.setProperty("--top", `${top}px`);
      section?.style.setProperty("--stuck", `${top + line.offsetHeight}px`);
    }
  });
  for (const line of headings) observer.observe(line);
  return () => observer.disconnect();
}
