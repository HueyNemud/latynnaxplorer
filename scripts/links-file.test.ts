import { describe, expect, it } from "vitest";
import type { FileNode, VolumeFile } from "../lib/query/volume.ts";
import { toLinksFile, withLinks } from "./links-file.ts";

const volume = (id: string, nodes: [string, FileNode["kind"]][]): VolumeFile => ({
  volume: { id, title: null, temporalStart: `${id}-01-01` },
  nodes: nodes.map(([nodeId, kind]) => ({ id: nodeId, kind, parentId: null, text: nodeId })),
});

// 1807 : rubrique t, entrées a puis b ; 1808 : entrées x, y.
const left = volume("1807", [
  ["t", "section"],
  ["a", "entry"],
  ["b", "entry"],
]);
const right = volume("1808", [
  ["x", "entry"],
  ["y", "entry"],
]);

describe("toLinksFile", () => {
  it("reprend les paires d'uuid, dans l'ordre de lecture de gauche", () => {
    const file = toLinksFile(left, right, [
      { left_uuid: "b", right_uuid: "x" },
      { left_uuid: "a", right_uuid: "y" },
    ]);
    expect(file).toEqual({
      left: "1807",
      right: "1808",
      links: [
        ["a", "y"],
        ["b", "x"],
      ],
    });
  });

  it("refuse un uuid qui n'est pas une entrée de son volume", () => {
    expect(() => toLinksFile(left, right, [{ left_uuid: "t", right_uuid: "x" }])).toThrow(
      "t n'est pas une entrée de 1807",
    );
    expect(() => toLinksFile(left, right, [{ left_uuid: "a", right_uuid: "z" }])).toThrow(
      "z n'est pas une entrée de 1808",
    );
  });

  it("refuse une entrée liée deux fois du même côté", () => {
    expect(() =>
      toLinksFile(left, right, [
        { left_uuid: "a", right_uuid: "x" },
        { left_uuid: "b", right_uuid: "x" },
      ]),
    ).toThrow("x a plusieurs liens du même côté");
  });
});

describe("withLinks", () => {
  it("ajoute les liens d'une paire, ou les remplace, dans l'ordre des volumes de gauche", () => {
    const v = (id: string) => ({ id, title: null, temporalStart: `${id}-01-01`, url: "" });
    const l = (a: string, b: string) => ({ left: a, right: b, url: `${a}__${b}.links.json` });
    const empty = { volumes: [v("1806"), v("1807"), v("1808")], links: [], locations: [] };
    const index = withLinks(withLinks(empty, l("1807", "1808")), l("1806", "1807"));
    expect(index.links.map((x) => x.left)).toEqual(["1806", "1807"]);
    const replaced = withLinks(index, { ...l("1807", "1808"), url: "autre.json" });
    expect(replaced.links.map((x) => x.url)).toEqual(["1806__1807.links.json", "autre.json"]);
    expect(replaced.volumes).toBe(empty.volumes);
  });
});
