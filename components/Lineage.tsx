// Le temps dans la Liste (docs/DESIGN.md, « Liste et temps ») : l'axe des années en tête de la
// colonne du temps, et la lignée d'une entrée en barre continue sur sa piste (sa lignée dans sa
// fiche : components/ListNode.tsx).

import type { ScaleTime } from "d3-scale";
import type { CSSProperties } from "react";
import { type Links, lineage } from "../lib/query/lineage.ts";
import type { SubgraphNode } from "../lib/query/types.ts";
import type { LoadedVolume } from "../lib/query/volume.ts";
import { pieces, position, yearTicks } from "../lib/timeline/scale.ts";

/** De quoi placer les entrées dans le temps. */
export interface Time {
  /** l'échelle du temps, en pour cent de la piste, sur les dates des volumes de l'index */
  x: ScaleTime<number, number>;
  /** les années sans annuaire, en pour cent de la piste */
  empty: readonly { from: number; to: number }[];
  /** identifiant du volume au focus, celui des entrées sélectionnées */
  volume: string;
  /** les liens et tous les volumes, chargés, par identifiant ; absents tant qu'ils arrivent */
  loaded?: { links: Links; volumes: ReadonlyMap<string, LoadedVolume> };
}

/** Une entrée d'une lignée : son nœud, son volume, son année et sa position sur la piste. */
export interface Step {
  node: SubgraphNode;
  volume: LoadedVolume;
  year: string;
  at: number;
}

/** La lignée d'une entrée du volume au focus, du volume le plus ancien au plus récent ; vide
 * tant que liens et volumes ne sont pas chargés. */
export function lineageSteps({ x, volume, loaded }: Time, node: SubgraphNode): Step[] {
  if (!loaded || node.kind !== "entry") return [];
  return lineage(loaded.links, { volume, id: node.id }).flatMap(({ volume, id }) => {
    const v = loaded.volumes.get(volume);
    const n = v?.byId.get(id);
    if (!v || !n) return [];
    const date = v.meta.temporalStart;
    return [{ node: n, volume: v, year: date.slice(0, 4), at: position(x, date) }];
  });
}

/** L'axe des années, en tête de la colonne du temps. */
export function TimeAxis({ x }: { x: ScaleTime<number, number> }) {
  return (
    <span className="track" aria-hidden="true">
      {yearTicks(x).map(({ at, label }) => (
        <span key={label} className="tick" style={{ left: `${at}%` }}>
          {label}
        </span>
      ))}
    </span>
  );
}

/** La piste d'une ligne : la lignée en barre continue, un trait par lien, en contour sur les
 * années sans annuaire (`empty`), et une pastille par entrée ; `pointed`, l'entrée survolée dans la
 * lignée dépliée, marquée (au papier, sur la barre en vélin). */
export function Track({
  steps,
  empty,
  pointed,
}: {
  steps: Step[];
  empty: Time["empty"];
  pointed?: string;
}) {
  // le rail court du bord de la bande jusqu'à la première entrée (CSS)
  const style = { "--from": `${steps[0]?.at ?? 0}%` } as CSSProperties;
  return (
    <span className="track" aria-hidden="true" style={style}>
      {steps
        .slice(1)
        .flatMap((s, i) =>
          pieces(steps[i]?.at ?? s.at, s.at, empty).map((p) => (
            <span
              key={`${s.node.id}-${p.from}`}
              className="link"
              data-empty={p.empty || undefined}
              style={{ left: `${p.from}%`, width: `${p.to - p.from}%` }}
            />
          )),
        )}
      {steps.map((s) => (
        <span
          key={s.node.id}
          className="mark"
          data-pointed={s.node.id === pointed || undefined}
          style={{ left: `${s.at}%` }}
        />
      ))}
    </span>
  );
}
