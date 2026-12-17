// Échelle de la colonne du temps (docs/DESIGN.md, « Liste et temps ») : d'une date de volume à
// une position en pour cent de la piste, et les graduations en années (d3-scale).

import { type ScaleTime, scaleUtc } from "d3-scale";

/** Graduations au plus, quelle que soit la durée couverte. */
const MAX_TICKS = 10;

/**
 * Échelle des dates `dates` (AAAA-MM-JJ, celles des volumes) vers [0, 100] : du 1er janvier de
 * la première année à celui qui suit la dernière, pour qu'aucun repère ne touche un bord.
 */
export function timeScale(dates: readonly string[]): ScaleTime<number, number> {
  const years = dates.map((d) => Number(d.slice(0, 4)));
  const first = Math.min(...years);
  const last = Math.max(...years) + 1;
  return scaleUtc()
    .domain([new Date(Date.UTC(first, 0, 1)), new Date(Date.UTC(last, 0, 1))])
    .range([0, 100]);
}

/** Nombre d'années que couvre l'échelle. */
export function span(x: ScaleTime<number, number>): number {
  const [start, end] = x.domain() as [Date, Date];
  return end.getUTCFullYear() - start.getUTCFullYear();
}

/** Les graduations de l'échelle, en années rondes (d3 choisit le pas), avec leur libellé. */
export function yearTicks(x: ScaleTime<number, number>): { at: number; label: string }[] {
  return x
    .ticks(Math.min(span(x), MAX_TICKS))
    .map((date) => ({ at: x(date), label: String(date.getUTCFullYear()) }));
}

/** Position d'une date (AAAA-MM-JJ) sur l'échelle, en pour cent : le début de son année. */
export function position(x: ScaleTime<number, number>, date: string): number {
  return x(new Date(Date.UTC(Number(date.slice(0, 4)), 0, 1)));
}

/**
 * Les années de l'échelle où ne commence aucun des volumes datés `dates` (AAAA-MM-JJ), les
 * années qui se suivent fusionnées, en pour cent de l'échelle.
 */
export function emptyYears(
  x: ScaleTime<number, number>,
  dates: readonly string[],
): { from: number; to: number }[] {
  const present = new Set(dates.map((d) => Number(d.slice(0, 4))));
  const [start, end] = (x.domain() as [Date, Date]).map((d) => d.getUTCFullYear());
  const gaps: { from: number; to: number }[] = [];
  for (let year = start ?? 0; year < (end ?? 0); year++) {
    if (present.has(year)) continue;
    const from = x(new Date(Date.UTC(year, 0, 1)));
    const to = x(new Date(Date.UTC(year + 1, 0, 1)));
    const last = gaps.at(-1);
    if (last && last.to === from) last.to = to;
    else gaps.push({ from, to });
  }
  return gaps;
}

/**
 * Le tronçon [from, to] de la piste découpé aux bords des années sans annuaire `empty` (triées,
 * disjointes), chaque morceau dit sur une de ces années ou non.
 */
export function pieces(
  from: number,
  to: number,
  empty: readonly { from: number; to: number }[],
): { from: number; to: number; empty: boolean }[] {
  const result: { from: number; to: number; empty: boolean }[] = [];
  let at = from;
  for (const e of empty) {
    if (e.to <= at || e.from >= to) continue;
    if (e.from > at) result.push({ from: at, to: e.from, empty: false });
    at = Math.min(e.to, to);
    result.push({ from: Math.max(e.from, from), to: at, empty: true });
  }
  if (at < to) result.push({ from: at, to, empty: false });
  return result;
}
