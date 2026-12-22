// Exporte les adresses géocodées d'un volume pour le navigateur :
//   node scripts/export-locations.ts <volume>.locations.geojson [dossier]
// Le GeoJSON vient de soduco (soduco locate, annuaires/<volume>/) ; le volume doit être déjà
// exporté dans le dossier (public/volumes par défaut). Écrit <dossier>/<volume>.locations.json et
// l'ajoute à <dossier>/index.json.

import { exportedVolume, exportFile, OUT, readJson } from "./index-file.ts";
import { toLocationsFile, withLocations } from "./locations-file.ts";
import { validateLocations } from "./validate.ts";

const [geojson, out = OUT] = process.argv.slice(2);
if (!geojson)
  throw new Error("usage : node scripts/export-locations.ts <volume>.locations.geojson [dossier]");

const source = validateLocations(readJson(geojson));
const file = toLocationsFile(exportedVolume(out, source.volume), source);
const url = `${file.volume}.locations.json`;
const placed = file.locations.filter((l) => "point" in l).length;
exportFile(
  out,
  url,
  file,
  (index) => withLocations(index, { volume: file.volume, url }),
  `${file.locations.length} adresses, dont ${placed} placées`,
);
