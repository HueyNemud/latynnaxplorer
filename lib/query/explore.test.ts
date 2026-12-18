import { describe, expect, it } from "vitest";
import { E1, fixtureVolume, T1, T2 } from "../../scripts/fixture.ts";
import { explore } from "./explore.ts";
import { NodeNotFoundError } from "./resolve.ts";

const volume = fixtureVolume();

describe("explore", () => {
  it("sélectionne dans l'ordre de lecture et donne les rubriques avec leurs décomptes", () => {
    const { selection, sections } = explore(volume, { text: "paix" });
    expect(selection.map((n) => n.id)).toEqual([E1]);
    expect(sections.map((s) => [s.id, s.entries])).toEqual([
      [T1, 1],
      [T2, 1],
    ]);
  });

  it("refuse un sous-arbre qui n'est pas dans le volume, même avec un texte", () => {
    expect(() => explore(volume, { subtree: [T2, "ailleurs"] })).toThrow(NodeNotFoundError);
    expect(() => explore(volume, { subtree: ["inconnu"], text: "rue" })).toThrow(
      "nœud inconnu : inconnu",
    );
  });
});
