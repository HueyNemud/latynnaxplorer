import { describe, expect, it } from "vitest";
import { position, span, timeScale, yearTicks } from "./scale.ts";

describe("timeScale", () => {
  const x = timeScale(["1803-09-24", "1804-09-23", "1807-01-01", "1808-01-01"]);

  it("couvre du 1er janvier de la première année à celui qui suit la dernière", () => {
    expect(position(x, "1803-01-01")).toBe(0);
    expect(position(x, "1809-01-01")).toBe(100);
    expect(position(x, "1806-01-01")).toBeCloseTo(50, 0);
    expect(span(x)).toBe(6);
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
