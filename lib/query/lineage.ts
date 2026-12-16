// Lignées : la chaîne des entrées reliées de proche en proche par les liens de soduco, au plus
// une par volume (docs/MODELE_DONNEES.md, « Liens et lignées »). Calculées dans le navigateur à
// partir des fichiers de liens, jamais stockées.

import type { LinksFile } from "./volume.ts";

/** Une entrée d'une lignée : son uuid et le volume où elle se trouve. */
export interface LineageEntry {
  volume: string;
  id: string;
}

/** Les liens de plusieurs paires de volumes, à parcourir dans les deux sens. */
export interface Links {
  next: Map<string, LineageEntry>;
  previous: Map<string, LineageEntry>;
}

/** Index des liens de plusieurs fichiers : pour chaque entrée liée, la suivante et la
 * précédente. */
export function indexLinks(files: readonly LinksFile[]): Links {
  const next = new Map<string, LineageEntry>();
  const previous = new Map<string, LineageEntry>();
  for (const { left, right, links } of files)
    for (const [a, b] of links) {
      next.set(a, { volume: right, id: b });
      previous.set(b, { volume: left, id: a });
    }
  return { next, previous };
}

/**
 * La lignée d'une entrée, elle comprise, du volume le plus ancien au plus récent ; elle-même
 * seule si elle n'a pas de lien. Les liens n'allant que d'un volume au suivant, la chaîne ne
 * peut pas boucler.
 */
export function lineage({ next, previous }: Links, entry: LineageEntry): LineageEntry[] {
  const before: LineageEntry[] = [];
  for (let e = previous.get(entry.id); e; e = previous.get(e.id)) before.push(e);
  const after: LineageEntry[] = [];
  for (let e = next.get(entry.id); e; e = next.get(e.id)) after.push(e);
  return [...before.reverse(), entry, ...after];
}
