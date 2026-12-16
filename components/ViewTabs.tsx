"use client";

// Choix de la vue : des onglets au-dessus de la barre (docs/DESIGN.md, « Barre de la sélection et
// réglages »). Chaque onglet est un lien : la vue est dans l'URL, et en changer ne change pas la
// sélection.

import { TabNav } from "@radix-ui/themes";
import { type Query, queryUrl, type View } from "../lib/query/query.ts";
import { usePagePath } from "./SearchForm.tsx";

const LABELS: Record<View, string> = { list: "List", timeline: "Timeline" };

export function ViewTabs({ query }: { query: Query }) {
  const pathname = usePagePath();
  return (
    <TabNav.Root size="2" aria-label="View">
      {Object.entries(LABELS).map(([value, label]) => {
        const href = queryUrl(pathname, {
          ...query,
          view: value === "timeline" ? value : undefined,
        });
        return (
          <TabNav.Link
            key={value}
            href={href}
            active={(query.view ?? "list") === value}
            onClick={(event) => {
              event.preventDefault();
              window.history.pushState(null, "", href);
            }}
          >
            {label}
          </TabNav.Link>
        );
      })}
    </TabNav.Root>
  );
}
