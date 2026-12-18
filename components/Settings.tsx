"use client";

// Réglages de l'application (docs/DESIGN.md) : hors de l'URL, mémorisés dans le navigateur. Le
// menu a une section générale, puis une par vue (aucune pour l'instant).

import { GearIcon } from "@radix-ui/react-icons";
import { DropdownMenu, IconButton } from "@radix-ui/themes";
import { useState } from "react";

/** Un réglage, lu puis écrit dans localStorage sous `key`, en JSON (inaccessible ou illisible,
 * par exemple si le navigateur refuse le stockage : `initial`, et le choix n'est pas gardé). À
 * n'appeler que dans le navigateur. */
export function useSetting<T>(key: string, initial: T): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = localStorage.getItem(key);
      return stored === null ? initial : JSON.parse(stored);
    } catch {
      return initial;
    }
  });
  const set = (value: T) => {
    setValue(value);
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  };
  return [value, set];
}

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
