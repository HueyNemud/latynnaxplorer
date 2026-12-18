// Scénarios 1 et 2 (docs/SCENARIOS.md) sur la fixture.

import { describe, expect, it } from "vitest";
import { E1, E2, E3, fixtureVolume, O1, T1, T2 } from "../../scripts/fixture.ts";
import type { Query } from "./query.ts";
import { selection, withContext } from "./resolve.ts";

const volume = fixtureVolume();
const ids = (query: Query) => selection(volume, query).map((n) => n.id);
/** Le contexte seul : ce que withContext ajoute à la sélection. */
const context = (query: Query) => {
  const selected = selection(volume, query);
  return withContext(volume, selected).filter((n) => !selected.includes(n));
};

describe("selection, sous-arbre", () => {
  it("rend le nœud et ses descendants, dans l'ordre de lecture", () => {
    expect(selection(volume, { subtree: [T2] })).toEqual([
      {
        id: T2,
        kind: "section",
        parentId: T1,
        documentReadingOrder: 2,
        text: "RUBRIQUE.",
        spans: [],
        anchors: [{ page: 1, x0: 100, y0: 40, x1: 600, y1: 60 }],
      },
      {
        id: E1,
        kind: "entry",
        parentId: T2,
        documentReadingOrder: 3,
        text: "Dupont, rue de la Paix, 12.",
        spans: [
          {
            label: "SUBJ",
            charStart: 0,
            charEnd: 6,
            normalized: "Dupont",
          },
          {
            label: "ADDR",
            charStart: 8,
            charEnd: 27,
            normalized: "rue de la Paix, 12.",
          },
        ],
        anchors: [{ page: 1, x0: 100, y0: 70, x1: 500, y1: 90 }],
      },
      {
        id: E2,
        kind: "entry",
        parentId: T2,
        documentReadingOrder: 4,
        text: "Martin, rue Longue, 3.",
        spans: [],
        anchors: [
          { page: 1, x0: 120, y0: 950, x1: 480, y1: 970 },
          { page: 2, x0: 100, y0: 10, x1: 300, y1: 30 },
        ],
      },
      {
        id: O1,
        kind: "out_of_scope",
        parentId: T2,
        documentReadingOrder: 5,
        text: "ALMANACH",
        spans: [],
        anchors: [{ page: 2, x0: 400, y0: 0, x1: 600, y1: 8 }],
      },
    ]);
  });

  it("descend récursivement dans les sous-rubriques", () => {
    expect(ids({ subtree: [T1] })).toEqual([T1, E3, T2, E1, E2, O1]);
  });

  it("réduit le sous-arbre d'une entrée à l'entrée seule", () => {
    expect(ids({ subtree: [E1] })).toEqual([E1]);
  });

  it("rend un nœud sans ligne boîtée avec des ancres vides", () => {
    expect(selection(volume, { subtree: [E3] })).toMatchObject([
      { id: E3, spans: [], anchors: [] },
    ]);
  });
});

describe("selection, plusieurs sous-arbres", () => {
  it("rend leur union, dans l'ordre de lecture", () => {
    expect(ids({ subtree: [T2, E3] })).toEqual([E3, T2, E1, E2, O1]);
  });

  it("ne rend qu'une fois les nœuds de deux sous-arbres emboîtés", () => {
    expect(ids({ subtree: [T2, T1, E1] })).toEqual([T1, E3, T2, E1, E2, O1]);
  });

  it("se combine avec le texte", () => {
    expect(ids({ subtree: [T2, E3], text: "u" })).toEqual([E3, T2, E1, E2]); // Durand, RUBRIQUE., Dupont, Martin
  });
});

describe("selection, texte", () => {
  it("rend les nœuds de tout type qui contiennent le texte", () => {
    const nodes = selection(volume, { text: "rue" });
    expect(nodes.map((n) => n.id)).toEqual([E1, E2]);
    expect(nodes[0]?.spans).toHaveLength(2);
    expect(ids({ text: "rubrique" })).toEqual([T2]);
    expect(ids({ text: "almanach" })).toEqual([O1]);
  });

  it("cherche la phrase entière, sans tenir compte des accents ni de la casse", () => {
    expect(ids({ text: "RUE DE LA PÂIX" })).toEqual([E1]);
    expect(ids({ text: "Paix rue" })).toEqual([]);
  });

  it("ne tolère pas les fautes", () => {
    expect(ids({ text: "Dupond" })).toEqual([]);
  });

  it("prend « % », « _ » et « \\ » à la lettre", () => {
    expect(ids({ text: "%" })).toEqual([]);
    expect(ids({ text: "D_pont" })).toEqual([]);
    expect(ids({ text: "\\" })).toEqual([]);
  });

  it("se combine avec le sous-arbre", () => {
    expect(ids({ subtree: [T1], text: "Durand" })).toEqual([E3]);
    expect(ids({ subtree: [T2], text: "Durand" })).toEqual([]);
  });
});

describe("selection, texte dans des zones", () => {
  it("cherche dans les empans des zones demandées", () => {
    expect(ids({ text: "rue", zones: ["addr"] })).toEqual([E1]);
    expect(ids({ text: "Dupont", zones: ["subj"] })).toEqual([E1]);
    expect(ids({ text: "Dupont", zones: ["desc", "addr"] })).toEqual([]);
  });

  it("cherche hors empan dans « other » : rubriques, hors champ, entrées sans empan", () => {
    expect(ids({ text: "rubrique", zones: ["other"] })).toEqual([T2]);
    expect(ids({ text: "almanach", zones: ["other"] })).toEqual([O1]);
    expect(ids({ text: "rue", zones: ["other"] })).toEqual([E2]);
    expect(ids({ text: "rubrique", zones: ["subj", "desc", "addr"] })).toEqual([]);
  });

  it("ne trouve pas une phrase à cheval sur deux morceaux", () => {
    expect(ids({ text: "Dupont, rue" })).toEqual([E1]);
    expect(ids({ text: "Dupont, rue", zones: ["subj", "addr", "other"] })).toEqual([]);
  });
});

describe("selection, sans critère", () => {
  it("rend tout le volume, sans contexte", () => {
    expect(selection(volume, {})).toEqual(volume.nodes);
    expect(context({})).toEqual([]);
  });
});

describe("withContext", () => {
  it("mêle les nœuds et leur contexte dans l'ordre de lecture", () => {
    const shown = withContext(volume, selection(volume, { subtree: [T2] }));
    expect(shown.map((n) => n.id)).toEqual([T1, T2, E1, E2, O1]);
  });

  it("ne donne le contexte que des nœuds montrés : une part de la sélection", () => {
    // E2 sans T2 : T2 n'est que du contexte, comme T1
    const part = volume.nodes.filter((n) => n.id === E2);
    expect(withContext(volume, part).map((n) => n.id)).toEqual([T1, T2, E2]);
  });
});

describe("contexte", () => {
  const t1 = {
    id: T1,
    kind: "section",
    parentId: null,
    documentReadingOrder: 0,
    text: "PARTIE.",
    spans: [],
    anchors: [{ page: 1, x0: 100, y0: 10, x1: 900, y1: 30 }],
  };
  const t2 = {
    id: T2,
    kind: "section",
    parentId: T1,
    documentReadingOrder: 2,
    text: "RUBRIQUE.",
    spans: [],
    anchors: [{ page: 1, x0: 100, y0: 40, x1: 600, y1: 60 }],
  };

  it("rend les rubriques ancêtres, nœuds complets, de la racine au parent", () => {
    expect(context({ subtree: [E1] })).toEqual([t1, t2]);
  });

  it("ne compte pas le nœud lui-même, même s'il a des enfants", () => {
    expect(context({ subtree: [T2] })).toEqual([t1]);
  });

  it("est vide pour un nœud racine", () => {
    expect(context({ subtree: [T1] })).toEqual([]);
  });

  it("rend une fois les rubriques au-dessus de plusieurs sous-arbres", () => {
    expect(context({ subtree: [T2, E3] })).toEqual([t1]);
    expect(context({ subtree: [E1, E2] })).toEqual([t1, t2]);
  });

  describe("avec un texte", () => {
    const ids = (query: Query) => context(query).map((n) => n.id);

    it("rend les rubriques au-dessus des résultats, chacune une fois", () => {
      expect(context({ text: "Dupont" })).toEqual([t1, t2]);
      expect(ids({ text: "rue" })).toEqual([T1, T2]);
      expect(ids({ text: "u" })).toEqual([T1]); // Durand, Dupont, Martin, RUBRIQUE.
    });

    it("ne compte pas les rubriques qui contiennent le texte : elles sont sélectionnées", () => {
      expect(ids({ text: "rubrique" })).toEqual([T1]);
    });

    it("est le même avec un sous-arbre qui contient les résultats", () => {
      expect(ids({ subtree: [T2], text: "Dupont" })).toEqual([T1, T2]);
      expect(ids({ subtree: [E1], text: "Dupont" })).toEqual([T1, T2]);
    });

    it("est vide sans résultat", () => {
      expect(ids({ text: "introuvable" })).toEqual([]);
    });
  });
});
