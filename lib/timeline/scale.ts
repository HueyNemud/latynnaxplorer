// Échelle de la colonne du temps (docs/DESIGN.md, « Liste et temps ») : des années, chacune une
// case de même largeur, en pour cent de la piste ; leurs graduations (d3-scale).

import { type ScaleLinear, scaleLinear } from "d3-scale";

/** Graduations au plus, quelle que soit la durée couverte. */
const MAX_TICKS = 10;

/** D'une année à sa position sur la piste ; l'année n est la case de n à n + 1. */
export type TimeScale = ScaleLinear<number, number>;

const yearOf = (date: string) => Number(date.slice(0, 4));

/** Échelle des années de `dates` (AAAA-MM-JJ, celles des volumes), de la première à la dernière
 * comprise, vers [0, 100]. */
export function timeScale(dates: readonly string[]): TimeScale {
  const years = dates.map(yearOf);
  return scaleLinear()
    .domain([Math.min(...years), Math.max(...years) + 1])
    .range([0, 100]);
}

/** Nombre d'années que couvre l'échelle. */
function span(x: TimeScale): number {
  const [start = 0, end = 0] = x.domain();
  return end - start;
}

/** Largeur d'une année, en pour cent. */
export function yearWidth(x: TimeScale): number {
  return 100 / span(x);
}

/** Les graduations de l'échelle, en années rondes (d3 choisit le pas) : le milieu de leur case et
 * leur libellé. */
export function yearTicks(x: TimeScale): { at: number; label: string }[] {
  return x
    .ticks(Math.min(span(x), MAX_TICKS))
    .filter((year) => x(year) < 100)
    .map((year) => ({ at: x(year + 0.5), label: String(year) }));
}

/** Position d'une date (AAAA-MM-JJ) sur l'échelle, en pour cent : le début de son année. */
export function position(x: TimeScale, date: string): number {
  return x(yearOf(date));
}
