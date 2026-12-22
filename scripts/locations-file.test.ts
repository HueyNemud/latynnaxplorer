import { describe, expect, it } from "vitest";
import { E1, fixtureFile, fixtureLocations } from "./fixture.ts";
import { toLocationsFile, withLocations } from "./locations-file.ts";
import { validateLocations } from "./validate.ts";

const convert = (source: unknown) => toLocationsFile(fixtureFile(), validateLocations(source));

describe("toLocationsFile", () => {
  it("désigne chaque adresse par son entrée et le rang de son empan, placée ou non", () => {
    expect(convert(fixtureLocations())).toEqual({
      volume: "TEST",
      locations: [
        { entry: E1, span: 1, point: [2.331, 48.869], scale: "building" },
        { entry: E1, span: 1, unplaced: "ambiguous" },
      ],
    });
  });

  it("refuse une adresse dont le texte n'est pas celui du volume exporté", () => {
    const source = fixtureLocations();
    for (const f of source.features) f.properties.text = "rue Longue, 3.";
    expect(() => convert(source)).toThrow("adresse « rue Longue, 3. » absente du volume exporté");
  });

  it("refuse les positions d'un autre volume", () => {
    expect(() => convert({ ...fixtureLocations(), volume: "AUTRE" })).toThrow(
      "positions du volume « AUTRE »",
    );
  });
});

describe("validateLocations", () => {
  it("refuse une autre version du format soduco", () => {
    expect(() =>
      validateLocations({ ...fixtureLocations(), schema: "numrev-locations/2" }),
    ).toThrow(/^locations\.geojson : non conforme/);
  });
});

describe("withLocations", () => {
  it("ajoute les positions d'un volume, ou les remplace, dans l'ordre des volumes", () => {
    const v = (id: string) => ({ id, title: null, temporalStart: `${id}-01-01`, url: "" });
    const empty = { volumes: [v("1807"), v("1808")], links: [], locations: [] };
    const index = withLocations(withLocations(empty, { volume: "1808", url: "b.json" }), {
      volume: "1807",
      url: "a.json",
    });
    expect(index.locations.map((l) => l.url)).toEqual(["a.json", "b.json"]);
    const replaced = withLocations(index, { volume: "1807", url: "c.json" });
    expect(replaced.locations.map((l) => l.url)).toEqual(["c.json", "b.json"]);
  });
});
