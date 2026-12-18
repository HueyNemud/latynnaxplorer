// Fiche d'un nœud, dépliée sous sa ligne dans la vue Liste (docs/composants/noeud-liste.md) :
// texte, empans et métadonnées en clé / valeur (DataList de Radix), puis son chemin, en texte
// (seules les facettes changent la sélection).

import { DataList } from "@radix-ui/themes";
import type { ReactNode } from "react";
import type { NodeKind, SpanLabel, SubgraphNode } from "../lib/query/types.ts";
import { pages } from "../lib/text/pages.ts";
import { PrintedText } from "./PrintedText.tsx";

const KIND_LABELS: Record<NodeKind, string> = {
  entry: "Entry",
  section: "Section",
  out_of_scope: "Out of scope",
};

const SPAN_LABELS: Record<SpanLabel, string> = {
  SUBJ: "Subject",
  DESC: "Description",
  ADDR: "Address",
};

/** Une clé et sa valeur ; la colonne des clés a la même largeur dans les trois listes. */
function Field({ label, lang, children }: { label: string; lang?: string; children: ReactNode }) {
  return (
    <DataList.Item>
      <DataList.Label minWidth="7rem">{label}</DataList.Label>
      <DataList.Value lang={lang}>{children}</DataList.Value>
    </DataList.Item>
  );
}

export function NodeDetail({
  node,
  path,
}: {
  node: SubgraphNode;
  /** son chemin : les rubriques au-dessus de lui, de la racine à son parent */
  path: SubgraphNode[];
}) {
  return (
    <article className="node-detail">
      <DataList.Root size="3" className="detail-group">
        <Field label="Text">
          <PrintedText text={node.text} />
        </Field>
      </DataList.Root>
      {node.spans.length > 0 && (
        <DataList.Root size="3" className="detail-group">
          {/* un par empan (libellés répétés pour un groupe à accolade) */}
          {node.spans.map((span) => (
            <Field key={span.charStart} label={SPAN_LABELS[span.label]} lang="fr">
              {span.normalized}
            </Field>
          ))}
        </DataList.Root>
      )}
      <DataList.Root size="2" className="detail-group">
        <Field label="Type">{KIND_LABELS[node.kind]}</Field>
        <Field label="Source">{pages(node.anchors.map((a) => a.page))}</Field>
        <Field label="Identifier">
          <code className="identifier">{node.id}</code>
        </Field>
      </DataList.Root>
      {path.length > 0 && (
        <nav aria-label="Sections">
          <ol className="path">
            {path.map((section) => (
              <li key={section.id}>
                <PrintedText text={section.text} />
              </li>
            ))}
          </ol>
        </nav>
      )}
    </article>
  );
}
