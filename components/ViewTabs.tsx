// Onglets des vues (docs/DESIGN.md), au bord droit de la page : la vue active au vermillon ; Page,
// pas encore faite, désactivée. Des boutons natifs : les onglets de Radix (Tabs, TabNav,
// SegmentedControl) sont dessinés en ligne, pas en colonne au bord de la page.

import { FileIcon, ListBulletIcon, SewingPinIcon } from "@radix-ui/react-icons";
import type { ReactNode } from "react";
import type { View } from "../lib/query/query.ts";
import { pushView } from "./navigation.ts";

const TABS: { name: string; icon: ReactNode; view?: View }[] = [
  { name: "List", icon: <ListBulletIcon />, view: "list" },
  { name: "Page", icon: <FileIcon /> },
  { name: "Map", icon: <SewingPinIcon />, view: "map" },
];

/** Les onglets des vues ; `active` : la vue en cours. */
export function ViewTabs({ active }: { active: View }) {
  return (
    <nav className="view-tabs" aria-label="Views">
      {TABS.map(({ name, icon, view }) => (
        <button
          key={name}
          type="button"
          className="view-tab"
          aria-current={view === active ? "page" : undefined}
          disabled={view === undefined}
          title={view === undefined ? "Not available yet" : undefined}
          onClick={() => view !== undefined && view !== active && pushView(view)}
        >
          {icon}
          {name}
        </button>
      ))}
    </nav>
  );
}
