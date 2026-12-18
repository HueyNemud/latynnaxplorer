// Le temps dans la Liste (docs/DESIGN.md, « Liste et temps ») : l'axe des années en tête de la
// colonne du temps, et la lignée d'une entrée sur sa piste, une case par année (sa lignée dans sa
// fiche : components/ListNode.tsx).

import { Fragment } from "react";
import { type Links, lineage } from "../lib/query/lineage.ts";
import type { SubgraphNode } from "../lib/query/types.ts";
import type { LoadedVolume } from "../lib/query/volume.ts";
import { position, type TimeScale, yearTicks, yearWidth } from "../lib/timeline/scale.ts";

/** De quoi placer les entrées dans le temps. */
export interface Time {
  /** l'échelle du temps, en pour cent de la piste, sur les dates des volumes de l'index */
  x: TimeScale;
  /** identifiant du volume au focus, celui des entrées sélectionnées */
  volume: string;
  /** les liens et tous les volumes, chargés, par identifiant ; absents tant qu'ils arrivent */
  loaded?: { links: Links; volumes: ReadonlyMap<string, LoadedVolume> };
}

/** Une entrée d'une lignée : son nœud, son volume, son année et le début de sa case sur la piste. */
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
export function TimeAxis({ x }: { x: TimeScale }) {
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

/** La piste d'une ligne : la lignée, une case par entrée, de son année à la suivante, et des
 * points sur les années entre deux entrées ; `pointed`, l'entrée survolée dans la lignée dépliée,
 * marquée (au papier, parmi les cases en vélin). */
export function Track({ steps, x, pointed }: { steps: Step[]; x: TimeScale; pointed?: string }) {
  const year = yearWidth(x);
  return (
    <span className="track" aria-hidden="true">
      {/* le rail, du bord de la bande à la première entrée */}
      {steps[0] && <span className="rail" style={{ right: `${100 - steps[0].at}%` }} />}
      {steps.map((s, i) => {
        const end = (steps[i - 1]?.at ?? s.at) + year;
        return (
          <Fragment key={s.node.id}>
            {s.at - end > year / 2 && (
              <span className="gap" style={{ left: `${end}%`, width: `${s.at - end}%` }} />
            )}
            <span
              className="mark"
              data-pointed={s.node.id === pointed || undefined}
              style={{ left: `${s.at}%` }}
            />
          </Fragment>
        );
      })}
    </span>
  );
}
