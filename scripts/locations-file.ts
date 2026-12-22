// Passage des adresses géocodées d'un volume par soduco à son fichier de positions pour le
// navigateur (lib/query/volume.ts) : simple projection, vérifiée contre le volume exporté.

import type {
  FileLocation,
  IndexedLocations,
  LocationsFile,
  VolumeFile,
  VolumeIndex,
} from "../lib/query/volume.ts";
import type { SoducoLocations } from "./validate.ts";

/**
 * Le fichier de positions d'un volume exporté, dans l'ordre de soduco (celui du document). soduco
 * désigne un empan par son uuid, que le volume exporté ne garde pas : le n-ième empan géocodé
 * d'une entrée est sa n-ième adresse. Le texte doit être le même des deux côtés, sinon les
 * positions ne viennent pas du même livrable que le volume.
 */
export function toLocationsFile(
  volume: VolumeFile,
  { volume: id, features }: SoducoLocations,
): LocationsFile {
  if (id !== volume.volume.id)
    throw new Error(`positions du volume « ${id} », attendu : « ${volume.volume.id} »`);

  // adresses de chaque entrée, dans l'ordre du texte : rang parmi ses empans, texte normalisé
  const addresses = new Map(
    volume.nodes
      .filter((n) => n.kind === "entry")
      .map(({ id, text, spans = [] }) => {
        const chars = Array.from(text); // positions des empans en points de code
        return [
          id,
          spans.flatMap(({ label, charStart, charEnd, normalized }, rank) =>
            label === "ADDR"
              ? [{ rank, text: normalized ?? chars.slice(charStart, charEnd).join("") }]
              : [],
          ),
        ];
      }),
  );

  const geocoded = new Map<string, string[]>(); // uuid des empans déjà vus de chaque entrée
  const locations = features.map(({ geometry, properties }): FileLocation => {
    const { entry, span, text, status, scale } = properties;
    const seen = geocoded.get(entry) ?? [];
    geocoded.set(entry, seen);
    if (!seen.includes(span)) seen.push(span);
    const address = addresses.get(entry)?.[seen.indexOf(span)];
    if (address?.text !== text)
      throw new Error(`${entry} : adresse « ${text} » absente du volume exporté`);
    const at = { entry, span: address.rank };
    if (status !== "placed") return { ...at, unplaced: status };
    if (!geometry || !scale) throw new Error(`${entry} : adresse « ${text} » placée sans point`);
    return { ...at, point: geometry.coordinates, scale };
  });
  return { volume: id, locations };
}

/** L'index, les positions d'un volume y étant ajoutées ou remplacées ; dans l'ordre des volumes. */
export function withLocations(index: VolumeIndex, locations: IndexedLocations): VolumeIndex {
  const order = new Map(index.volumes.map((v, i) => [v.id, i]));
  return {
    ...index,
    locations: [...index.locations.filter((l) => l.volume !== locations.volume), locations].sort(
      (a, b) => (order.get(a.volume) ?? 0) - (order.get(b.volume) ?? 0),
    ),
  };
}
