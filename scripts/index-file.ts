// L'index des volumes d'un dossier d'export (lib/query/volume.ts, VolumeIndex), lu et réécrit par
// les scripts d'export.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { VolumeFile, VolumeIndex } from "../lib/query/volume.ts";

/** Dossier d'export par défaut, servi en développement. */
export const OUT = "public/volumes";

export const readJson = (path: string) => JSON.parse(readFileSync(path, "utf8"));

/** Le fichier d'un volume déjà exporté dans le dossier. */
export function exportedVolume(dir: string, id: string): VolumeFile {
  const index: VolumeIndex = readJson(join(dir, "index.json"));
  const entry = index.volumes.find((v) => v.id === id);
  if (!entry) throw new Error(`${id} n'est pas dans l'index de ${dir} : l'exporter d'abord`);
  return readJson(join(dir, entry.url));
}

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
  const index: VolumeIndex = existsSync(path)
    ? readJson(path)
    : { volumes: [], links: [], locations: [] };
  writeFileSync(path, `${JSON.stringify(update(index), null, 2)}\n`);
  console.log(`${join(dir, name)} : ${summary}, ${(json.length / 1e6).toFixed(1)} Mo`);
}
