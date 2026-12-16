import { describe, expect, it } from "vitest";
import { indexLinks, lineage } from "./lineage.ts";

// Trois volumes A, B, C : a1 → b1 → c1 sur toute la durée ; a2 → b2, qui s'arrête en B ;
// b3 → c3, qui commence en B ; c4 n'a pas de lien.
const links = indexLinks([
  {
    left: "A",
    right: "B",
    links: [
      ["a1", "b1"],
      ["a2", "b2"],
    ],
  },
  {
    left: "B",
    right: "C",
    links: [
      ["b1", "c1"],
      ["b3", "c3"],
    ],
  },
]);
const ids = (volume: string, id: string) => lineage(links, { volume, id }).map((e) => e.id);

describe("lineage", () => {
  it("parcourt les liens dans les deux sens, du volume le plus ancien au plus récent", () => {
    expect(lineage(links, { volume: "B", id: "b1" })).toEqual([
      { volume: "A", id: "a1" },
      { volume: "B", id: "b1" },
      { volume: "C", id: "c1" },
    ]);
    expect(ids("A", "a1")).toEqual(["a1", "b1", "c1"]);
    expect(ids("C", "c1")).toEqual(["a1", "b1", "c1"]);
  });

  it("s'arrête au premier volume où le lien manque", () => {
    expect(ids("B", "b2")).toEqual(["a2", "b2"]);
    expect(ids("C", "c3")).toEqual(["b3", "c3"]);
  });

  it("donne l'entrée seule quand elle n'a pas de lien", () => {
    expect(lineage(links, { volume: "C", id: "c4" })).toEqual([{ volume: "C", id: "c4" }]);
  });
});
