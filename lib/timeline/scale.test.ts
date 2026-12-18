import { describe, expect, it } from "vitest";
import { timeScale, yearTicks, yearWidth } from "./scale.ts";

describe("timeScale", () => {
  const x = timeScale([1803, 1804, 1807, 1808]);

  it("va du début de la première année à la fin de la dernière, en cases égales", () => {
    expect(yearWidth(x)).toBeCloseTo(100 / 6);
    expect(x(1803)).toBe(0);
    expect(x(1806)).toBeCloseTo(50);
    expect(x(1808) + yearWidth(x)).toBeCloseTo(100);
  });

  it("gradue chaque année sur quelques années, au milieu de sa case", () => {
    const ticks = yearTicks(x);
    expect(ticks.map((t) => t.year)).toEqual([1803, 1804, 1805, 1806, 1807, 1808]);
    expect(ticks[0]?.at).toBeCloseTo(yearWidth(x) / 2);
  });

  it("une seule année : une case, une graduation", () => {
    const one = timeScale([1807]);
    expect(yearWidth(one)).toBe(100);
    expect(yearTicks(one)).toEqual([{ at: 50, year: 1807 }]);
  });

  it("espace les graduations sur un siècle", () => {
    const years = yearTicks(timeScale([1797, 1908])).map((t) => t.year);
    expect(years.length).toBeLessThanOrEqual(12);
    expect(years).toContain(1800);
    expect(years).toContain(1900);
  });
});
