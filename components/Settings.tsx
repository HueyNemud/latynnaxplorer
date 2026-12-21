"use client";

// Réglages de l'application (docs/DESIGN.md) : hors de l'URL, mémorisés dans le navigateur. Le
// menu a une section générale, puis une par vue (aucune pour l'instant).

import { GearIcon } from "@radix-ui/react-icons";
import { DropdownMenu, IconButton } from "@radix-ui/themes";

export function Settings({
  outOfScope,
  onOutOfScope,
}: {
  outOfScope: boolean;
  onOutOfScope: (on: boolean) => void;
}) {
  // le menu reste ouvert : l'effet se voit aussitôt
  const keepOpen = (event: Event) => event.preventDefault();
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger>
        <IconButton size="3" variant="surface" color="gray" title="Settings" aria-label="Settings">
          <GearIcon aria-hidden="true" />
        </IconButton>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="end">
        <DropdownMenu.Label>General</DropdownMenu.Label>
        <DropdownMenu.CheckboxItem
          checked={outOfScope}
          onCheckedChange={onOutOfScope}
          onSelect={keepOpen}
        >
          Show out-of-scope elements
        </DropdownMenu.CheckboxItem>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}
