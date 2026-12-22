// Exporte les liens de deux volumes successifs pour le navigateur :
//   node scripts/export-links.ts <A>__<B>.splink.csv [dossier]
// L'appariement vient de soduco (annuaires/alignments/) ; les volumes A et B doivent être déjà
// exportés dans le dossier (public/volumes par défaut). Écrit <dossier>/<A>__<B>.links.json et
// l'ajoute à <dossier>/index.json.

import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { parse } from "csv-parse/sync";
import { exportedVolume, exportFile, OUT } from "./index-file.ts";
import { type Pair, toLinksFile, withLinks } from "./links-file.ts";

const SUFFIX = ".splink.csv";
const [csv, out = OUT] = process.argv.slice(2);
if (!csv?.endsWith(SUFFIX))
  throw new Error(`usage : node scripts/export-links.ts <A>__<B>${SUFFIX} [dossier]`);

const [leftId, rightId] = basename(csv, SUFFIX).split("__");
if (!leftId || !rightId) throw new Error(`${csv} : nom attendu <A>__<B>${SUFFIX}`);

const pairs: Pair[] = parse(readFileSync(csv), { columns: true });
const file = toLinksFile(exportedVolume(out, leftId), exportedVolume(out, rightId), pairs);
const url = `${leftId}__${rightId}.links.json`;
exportFile(
  out,
  url,
  file,
  (index) => withLinks(index, { left: leftId, right: rightId, url }),
  `${file.links.length} liens`,
);
