// Échelle de la colonne du temps (docs/DESIGN.md, « Liste et temps ») : des années, chacune une
// case de même largeur, en pour cent de la piste ; leurs graduations (d3-scale).

import { type ScaleLinear, scaleLinear } from "d3-scale";

/** Graduations, environ, quelle que soit la durée couverte. */
const TICKS = 10;

/** D'une année à sa position sur la piste ; l'année n est la case de n à n + 1. */
export type TimeScale = ScaleLinear<number, number>;

/** Échelle de la première à la dernière des années, comprise, vers [0, 100]. */
export function timeScale(years: readonly number[]): TimeScale {
  return scaleLinear()
    .domain([Math.min(...years), Math.max(...years) + 1])
    .range([0, 100]);
}

/** Largeur d'une année, en pour cent. */
export function yearWidth(x: TimeScale): number {
  return x((x.domain()[0] ?? 0) + 1);
}

/** Les graduations de l'échelle, en années rondes (d3 choisit le pas), au milieu de leur case. */
export function yearTicks(x: TimeScale): { at: number; year: number }[] {
  return x
    .ticks(TICKS)
    .filter((year) => Number.isInteger(year) && x(year) < 100)
    .map((year) => ({ at: x(year + 0.5), year }));
}
