// Exporte les liens de deux volumes successifs pour le navigateur :
//   node scripts/export-links.ts <A>__<B>.splink.csv [dossier]
// L'appariement vient de soduco (annuaires/alignments/) ; les volumes A et B doivent être déjà
// exportés dans le dossier (public/volumes par défaut). Écrit <dossier>/<A>__<B>.links.json et
// l'ajoute à <dossier>/index.json.

import { readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { parse } from "csv-parse/sync";
import type { VolumeFile, VolumeIndex } from "../lib/query/volume.ts";
import { type Pair, toLinksFile, withLinks } from "./links-file.ts";

const SUFFIX = ".splink.csv";
const [csv, out = "public/volumes"] = process.argv.slice(2);
if (!csv?.endsWith(SUFFIX))
  throw new Error(`usage : node scripts/export-links.ts <A>__<B>${SUFFIX} [dossier]`);

const [leftId, rightId] = basename(csv, SUFFIX).split("__");
if (!leftId || !rightId) throw new Error(`${csv} : nom attendu <A>__<B>${SUFFIX}`);

const indexPath = join(out, "index.json");
const index: VolumeIndex = { links: [], ...JSON.parse(readFileSync(indexPath, "utf8")) };

/** Le fichier d'un volume exporté dans le dossier. */
const volumeFile = (id: string): VolumeFile => {
  const entry = index.volumes.find((v) => v.id === id);
  if (!entry) throw new Error(`${id} n'est pas dans ${indexPath} : l'exporter d'abord`);
  return JSON.parse(readFileSync(join(out, entry.url), "utf8"));
};

const pairs: Pair[] = parse(readFileSync(csv), { columns: true });
const file = toLinksFile(volumeFile(leftId), volumeFile(rightId), pairs);
const name = `${leftId}__${rightId}.links.json`;
const json = JSON.stringify(file);
writeFileSync(join(out, name), json);
writeFileSync(
  indexPath,
  `${JSON.stringify(withLinks(index, { left: leftId, right: rightId, url: name }), null, 2)}\n`,
);

console.log(
  `${join(out, name)} : ${file.links.length} liens, ${(json.length / 1e6).toFixed(1)} Mo`,
);
