// Export de la sélection en CSV (docs/DESIGN.md, « Export ») : une ligne par nœud, dans l'ordre
// de lecture ; une colonne par niveau de rubrique du chemin, une par libellé d'empan. Textes tels
// que soduco les donne. Fonction pure. Écrit sans bibliothèque : tout est déjà du texte, il ne
// reste que la règle des guillemets (field).

import type { SpanLabel, SubgraphNode } from "../query/types.ts";
import { type LoadedVolume, pathOf } from "../query/volume.ts";

/** Séparateur de plusieurs valeurs dans une case : empans de même libellé, pages. */
const MANY = " | ";

/** Marque d'ordre des octets, en tête du fichier. */
const BOM = "\uFEFF";

/**
 * Les nœuds sélectionnés, en CSV (RFC 4180, fins de ligne CRLF), précédé d'un BOM pour que les
 * tableurs le lisent en UTF-8. Autant de colonnes `section_<n>` que le chemin le plus long.
 */
export function selectionCsv(volume: LoadedVolume, selection: readonly SubgraphNode[]): string {
  const rows = selection.map((node) => ({
    node,
    path: pathOf(volume, node).map((s) => s.text),
  }));
  const depth = Math.max(0, ...rows.map((r) => r.path.length));
  const levels = Array.from({ length: depth }, (_, i) => i);
  const spans = (node: SubgraphNode, label: SpanLabel) =>
    node.spans
      .filter((s) => s.label === label)
      .map((s) => s.normalized)
      .join(MANY);

  const header = [
    "volume",
    "id",
    "kind",
    "parent_id",
    "reading_order",
    ...levels.map((i) => `section_${i + 1}`),
    "text",
    "subject",
    "description",
    "address",
    "pages",
  ];
  const lines = rows.map(({ node, path }) => [
    volume.meta.id,
    node.id,
    node.kind,
    node.parentId ?? "",
    String(node.documentReadingOrder),
    ...levels.map((i) => path[i] ?? ""),
    node.text,
    spans(node, "SUBJ"),
    spans(node, "DESC"),
    spans(node, "ADDR"),
    [...new Set(node.anchors.map((a) => a.page))].join(MANY),
  ]);
  return `${BOM}${[header, ...lines].map((line) => `${line.map(field).join(",")}\r\n`).join("")}`;
}

/** Une case : entre guillemets, doublés, si elle contient une virgule, un guillemet ou un saut
 * de ligne. */
function field(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}
