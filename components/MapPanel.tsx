// Panneau de la carte : les entrées d'un cercle, ou celles que la carte ne place pas, par raison.
// Chacune est l'élément de la Liste (components/ListNode.tsx), sans piste, qui déplie sa fiche.

import { Cross2Icon } from "@radix-ui/react-icons";
import { Flex, IconButton, Text } from "@radix-ui/themes";
import type { ReactNode } from "react";
import type { Unplaced } from "../lib/map/places.ts";
import type { Search } from "../lib/query/query.ts";
import type { SubgraphNode, UnplacedReason } from "../lib/query/types.ts";
import { type LoadedVolume, pathOf } from "../lib/query/volume.ts";
import { ListNode } from "./ListNode.tsx";
import { More, useTranches } from "./Tranches.tsx";

const REASONS: Record<UnplacedReason, string> = {
  ambiguous: "Several possible places",
  unknown: "Place not found",
  outside: "Outside Paris",
  no_address: "No address",
};

/** « 1 entry », « 2,830 entries ». */
export const entriesLabel = (count: number) =>
  `${count.toLocaleString("en")} ${count === 1 ? "entry" : "entries"}`;

interface Shown {
  volume: LoadedVolume;
  /** le texte cherché, surligné dans les lignes */
  search: Search;
  onClose: () => void;
}

/** Les entrées d'un endroit ; une seule est montrée dépliée, comme dans la Liste. */
export function PlacePanel({ entries, ...shown }: { entries: SubgraphNode[] } & Shown) {
  return (
    <Panel title={entriesLabel(entries.length)} onClose={shown.onClose}>
      <Entries entries={entries} open={entries.length === 1} {...shown} />
    </Panel>
  );
}

/** Les entrées que la carte ne place pas, par raison, montrées par tranches. */
export function UnplacedPanel({ unplaced, ...shown }: { unplaced: Unplaced[] } & Shown) {
  const total = unplaced.reduce((n, { entries }) => n + entries.length, 0);
  const { count, more } = useTranches(unplaced);
  let left = count; // entrées encore à montrer
  return (
    <Panel title={`${entriesLabel(total)} not on the map`} onClose={shown.onClose}>
      {unplaced.map(({ reason, entries }) => {
        const some = entries.slice(0, left);
        left -= some.length;
        if (some.length === 0) return null;
        return (
          <section key={reason} aria-label={REASONS[reason]}>
            <Text as="p" weight="bold" className="map-reason">
              {REASONS[reason]}: {entries.length.toLocaleString("en")}
            </Text>
            <Entries entries={some} open={false} {...shown} />
          </section>
        );
      })}
      {count < total && <More key={count} onVisible={more} />}
    </Panel>
  );
}

function Entries({
  entries,
  open,
  volume,
  search,
}: { entries: SubgraphNode[]; open: boolean } & Shown) {
  return entries.map((n) => (
    <ListNode key={n.id} node={n} path={pathOf(volume, n)} open={open} search={search} />
  ));
}

function Panel({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <aside className="map-panel" aria-label={title}>
      <Flex className="map-panel-title" align="center" justify="between">
        <Text weight="bold">{title}</Text>
        <IconButton variant="ghost" color="gray" title="Close" aria-label="Close" onClick={onClose}>
          <Cross2Icon aria-hidden="true" />
        </IconButton>
      </Flex>
      {children}
    </aside>
  );
}
