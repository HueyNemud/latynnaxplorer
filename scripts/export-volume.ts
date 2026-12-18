// Exporte un volume pour le navigateur : node scripts/export-volume.ts data/<volume> [dossier]
// Écrit <dossier>/<volume>.json et l'ajoute à <dossier>/index.json (créé au besoin) ; dossier
// par défaut : public/volumes, servi en développement. Fichiers à héberger tels quels ; la
// compression revient au serveur.

import { mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { exportFile, OUT, readJson } from "./index-file.ts";
import { validateVolume } from "./validate.ts";
import { toVolumeFile, withVolume } from "./volume-file.ts";

const [dir, out = OUT] = process.argv.slice(2);
if (!dir) throw new Error("usage : node scripts/export-volume.ts data/<volume> [dossier]");

/** Le seul fichier du dossier du volume qui finit par `suffix` (livrable soduco). */
const deliverable = (suffix: string): string => {
  const names = readdirSync(dir).filter((name) => name.endsWith(suffix));
  if (names.length !== 1 || !names[0])
    throw new Error(`${dir} : un fichier *${suffix} attendu, ${names.length} trouvé(s)`);
  return join(dir, names[0]);
};

const file = toVolumeFile(
  validateVolume({
    volume: readJson(join(dir, "volume.json")),
    document: readJson(deliverable(".document.json")),
    structure: readJson(deliverable(".structure.json")),
  }),
);
mkdirSync(out, { recursive: true });
const url = `${file.volume.id}.json`;
exportFile(
  out,
  url,
  file,
  (index) => withVolume(index, { ...file.volume, url }),
  `${file.nodes.length} nœuds`,
);
