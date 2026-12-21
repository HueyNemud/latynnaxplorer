// Onglets des vues (docs/DESIGN.md), au bord droit de la page : la vue active au vermillon ; Page
// et Map, pas encore faites, désactivées. Des boutons natifs : les onglets de Radix (Tabs, TabNav,
// SegmentedControl) sont dessinés en ligne, pas en colonne au bord de la page.

import { FileIcon, ListBulletIcon, SewingPinIcon } from "@radix-ui/react-icons";

const VIEWS = [
  { name: "List", icon: <ListBulletIcon /> },
  { name: "Page", icon: <FileIcon /> },
  { name: "Map", icon: <SewingPinIcon /> },
];

/** Les onglets des vues ; seule la Liste existe. */
export function ViewTabs() {
  return (
    <nav className="view-tabs" aria-label="Views">
      {VIEWS.map(({ name, icon }) => (
        <button
          key={name}
          type="button"
          className="view-tab"
          aria-current={name === "List" ? "page" : undefined}
          disabled={name !== "List"}
          title={name === "List" ? undefined : "Not available yet"}
        >
          {icon}
          {name}
        </button>
      ))}
    </nav>
  );
}
