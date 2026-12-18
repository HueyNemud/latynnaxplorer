import { describe, expect, it } from "vitest";
import { position, timeScale, yearTicks, yearWidth } from "./scale.ts";

describe("timeScale", () => {
  const x = timeScale(["1803-09-24", "1804-09-23", "1807-01-01", "1808-01-01"]);

  it("va du début de la première année à la fin de la dernière, en cases égales", () => {
    expect(yearWidth(x)).toBeCloseTo(100 / 6);
    expect(position(x, "1803-01-01")).toBe(0);
    expect(position(x, "1806-01-01")).toBeCloseTo(50);
    expect(position(x, "1808-01-01") + yearWidth(x)).toBeCloseTo(100);
  });

  it("place une date au début de son année", () => {
    expect(position(x, "1803-09-24")).toBe(0);
    expect(position(x, "1804-09-23")).toBe(position(x, "1804-01-01"));
  });

  it("gradue chaque année sur quelques années, au milieu de sa case", () => {
    const ticks = yearTicks(x);
    expect(ticks.map((t) => t.label)).toEqual(["1803", "1804", "1805", "1806", "1807", "1808"]);
    expect(ticks[0]?.at).toBeCloseTo(yearWidth(x) / 2);
  });

  it("une seule année : une case, une graduation", () => {
    const one = timeScale(["1807-01-01"]);
    expect(yearWidth(one)).toBe(100);
    expect(yearTicks(one)).toEqual([{ at: 50, label: "1807" }]);
  });

  it("espace les graduations sur un siècle", () => {
    const ticks = yearTicks(timeScale(["1797-01-01", "1908-01-01"])).map((t) => t.label);
    expect(ticks.length).toBeLessThanOrEqual(12);
    expect(ticks).toContain("1800");
    expect(ticks).toContain("1900");
  });
});
