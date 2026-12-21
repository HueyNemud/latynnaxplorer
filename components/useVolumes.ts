// Volumes et liens dont la page a besoin (components/Explorer.tsx), téléchargés à la demande
// (docs/DECISIONS.md, « Requête »).

import { useMemo, useState } from "react";
import { indexLinks } from "../lib/query/lineage.ts";
import {
  type IndexedVolume,
  indexVolume,
  type LinksFile,
  type LoadedVolume,
  type VolumeIndex,
} from "../lib/query/volume.ts";
import type { Time } from "./Lineage.tsx";
import { useDownloads } from "./useDownloads.ts";

// un fichier de liens est gardé tel quel : ils sont indexés ensemble, une fois tous là
const asLinks = (file: LinksFile) => file;

/**
 * Le volume au focus d'abord, pour montrer la Liste au plus tôt ; une fois là, tous les autres et
 * les liens, pour la colonne du temps.
 */
export function useVolumes(
  index: VolumeIndex,
  focused: IndexedVolume | undefined,
): {
  /** le volume au focus, une fois chargé */
  volume: LoadedVolume | undefined;
  /** le volume au focus n'a pas pu être chargé */
  failed: boolean;
  /** les liens et tous les volumes, une fois tous arrivés ; un échec : jamais (pas de lignées) */
  lineages: Time["loaded"];
} {
  const { volumes, links } = index;
  const [everything, setEverything] = useState(false);
  const volumeUrls = useMemo(
    () => (everything ? volumes.map((v) => v.url) : focused ? [focused.url] : []),
    [everything, volumes, focused],
  );
  const linkUrls = useMemo(() => (everything ? links.map((l) => l.url) : []), [everything, links]);
  const { files: loaded, failed } = useDownloads(volumeUrls, indexVolume);
  const { files: linkFiles } = useDownloads(linkUrls, asLinks);

  const volume = focused && loaded.get(focused.url);
  // état ajusté pendant le rendu (react.dev, « You Might Not Need an Effect ») : une seule fois
  if (volume && !everything) setEverything(true);

  const lineages = useMemo(
    () =>
      volumes.every((v) => loaded.has(v.url)) && links.every((l) => linkFiles.has(l.url))
        ? {
            volumes: new Map(volumes.map((v) => [v.id, loaded.get(v.url) as LoadedVolume])),
            links: indexLinks(links.map((l) => linkFiles.get(l.url) as LinksFile)),
          }
        : undefined,
    [volumes, links, loaded, linkFiles],
  );
  return { volume, failed: focused !== undefined && failed.has(focused.url), lineages };
}
