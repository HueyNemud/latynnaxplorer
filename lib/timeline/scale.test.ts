import { describe, expect, it } from "vitest";
import { emptyYears, pieces, position, span, timeScale, yearTicks } from "./scale.ts";

describe("timeScale", () => {
  const x = timeScale(["1803-09-24", "1804-09-23", "1807-01-01", "1808-01-01"]);

  it("couvre du 1er janvier de la première année à celui qui suit la dernière", () => {
    expect(position(x, "1803-01-01")).toBe(0);
    expect(position(x, "1809-01-01")).toBe(100);
    expect(position(x, "1806-01-01")).toBeCloseTo(50, 0);
    expect(span(x)).toBe(6);
  });

  it("place une date au début de son année", () => {
    expect(position(x, "1803-09-24")).toBe(0);
    expect(position(x, "1804-09-23")).toBe(position(x, "1804-01-01"));
  });

  it("gradue chaque année sur quelques années", () => {
    expect(yearTicks(x).map((t) => t.label)).toEqual([
      "1803",
      "1804",
      "1805",
      "1806",
      "1807",
      "1808",
      "1809",
    ]);
  });

  it("espace les graduations sur un siècle", () => {
    const ticks = yearTicks(timeScale(["1797-01-01", "1908-01-01"])).map((t) => t.label);
    expect(ticks.length).toBeLessThanOrEqual(12);
    expect(ticks).toContain("1800");
    expect(ticks).toContain("1900");
  });
});

describe("emptyYears", () => {
  it("donne les années sans volume, celles qui se suivent fusionnées", () => {
    const dates = ["1803-09-24", "1804-09-23", "1807-01-01", "1808-01-01"];
    const x = timeScale(dates);
    // 1805 et 1806, sur 1803-1809 : du tiers aux deux tiers (aux années bissextiles près)
    const [gap, ...rest] = emptyYears(x, dates);
    expect(rest).toEqual([]);
    expect(gap?.from).toBeCloseTo(100 / 3, 1);
    expect(gap?.to).toBeCloseTo(200 / 3, 1);
  });

  it("rien quand chaque année a son volume", () => {
    const dates = ["1807-01-01", "1808-01-01"];
    expect(emptyYears(timeScale(dates), dates)).toEqual([]);
  });
});

describe("pieces", () => {
  const empty = [
    { from: 20, to: 40 },
    { from: 60, to: 70 },
  ];

  it("découpe un tronçon aux bords des années sans annuaire", () => {
    expect(pieces(10, 65, empty)).toEqual([
      { from: 10, to: 20, empty: false },
      { from: 20, to: 40, empty: true },
      { from: 40, to: 60, empty: false },
      { from: 60, to: 65, empty: true },
    ]);
  });

  it("un tronçon hors de ces années reste entier", () => {
    expect(pieces(40, 60, empty)).toEqual([{ from: 40, to: 60, empty: false }]);
  });
});
