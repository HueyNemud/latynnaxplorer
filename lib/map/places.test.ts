import { describe, expect, it } from "vitest";
import { E1, E2, E3, fixtureVolume } from "../../scripts/fixture.ts";
import type { LocationScale, LonLat } from "../query/types.ts";
import type { FileLocation } from "../query/volume.ts";
import { placesOf, unplacedOf } from "./places.ts";

const A: LonLat = [2.33, 48.86];
const B: LonLat = [2.34, 48.87];
const at = (entry: string, point: LonLat, scale: LocationScale = "building"): FileLocation => ({
  entry,
  span: 0,
  point,
  scale,
});
const { nodes } = fixtureVolume();
/** Les endroits, leurs entrées par identifiant. */
const places = (locations: FileLocation[], selection = nodes) =>
  placesOf(selection, { volume: "TEST", locations }).map((p) => ({
    ...p,
    entries: p.entries.map((n) => n.id),
  }));

describe("placesOf", () => {
  it("réunit les entrées d'un même point, les abords comptant comme la maison", () => {
    expect(places([at(E1, A), at(E2, B), at(E3, A, "vicinity")])).toEqual([
      { point: A, precise: true, entries: [E1, E3] },
      { point: B, precise: true, entries: [E2] },
    ]);
  });

  it("met une entrée à chacune de ses adresses, une seule fois au même endroit", () => {
    expect(places([at(E1, A), at(E1, B), at(E1, A)]).map((p) => p.entries)).toEqual([[E1], [E1]]);
  });

  it("sépare, au même point, une maison d'un milieu de rue ou de zone", () => {
    expect(
      places([at(E1, A), at(E2, A, "street"), at(E3, A, "area")]).map((p) => [
        p.precise,
        p.entries,
      ]),
    ).toEqual([
      [true, [E1]],
      [false, [E2, E3]],
    ]);
  });

  it("ne garde que la sélection, et que les adresses placées", () => {
    const locations = [at(E1, A), at(E2, B), { entry: E3, span: 0, unplaced: "unknown" as const }];
    expect(
      places(
        locations,
        nodes.filter((n) => n.id !== E1),
      ),
    ).toEqual([{ point: B, precise: true, entries: [E2] }]);
  });
});

describe("unplacedOf", () => {
  const unplaced = (locations: FileLocation[], selection = nodes) =>
    unplacedOf(selection, { volume: "TEST", locations }).map((u) => [
      u.reason,
      u.entries.map((n) => n.id),
    ]);

  it("donne les entrées sans point par raison, sans rubrique ni élément hors champ", () => {
    expect(
      unplaced([
        { entry: E1, span: 1, unplaced: "outside" },
        { entry: E2, span: 0, unplaced: "ambiguous" },
      ]),
    ).toEqual([
      ["ambiguous", [E2]],
      ["outside", [E1]],
      ["no_address", [E3]],
    ]);
  });

  it("n'y met pas une entrée dont une autre adresse est placée, dans un sens ou dans l'autre", () => {
    const missing = (entry: string) => ({ entry, span: 0, unplaced: "unknown" as const });
    expect(unplaced([missing(E1), at(E1, A), at(E2, B), missing(E2), at(E3, A)])).toEqual([]);
  });
});
