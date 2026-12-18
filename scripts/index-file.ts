// L'index des volumes d'un dossier d'export (lib/query/volume.ts, VolumeIndex), lu et réécrit par
// les scripts d'export.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { VolumeIndex } from "../lib/query/volume.ts";

/** Dossier d'export par défaut, servi en développement. */
export const OUT = "public/volumes";

export const readJson = (path: string) => JSON.parse(readFileSync(path, "utf8"));

/** Écrit un fichier d'export (JSON compact) dans le dossier et le met dans l'index (créé au
 * besoin) par `update` ; dit ce qui est écrit. */
export function exportFile(
  dir: string,
  name: string,
  content: object,
  update: (index: VolumeIndex) => VolumeIndex,
  summary: string,
): void {
  const json = JSON.stringify(content);
  writeFileSync(join(dir, name), json);
  const path = join(dir, "index.json");
  const index: VolumeIndex = existsSync(path) ? readJson(path) : { volumes: [], links: [] };
  writeFileSync(path, `${JSON.stringify(update(index), null, 2)}\n`);
  console.log(`${join(dir, name)} : ${summary}, ${(json.length / 1e6).toFixed(1)} Mo`);
}
