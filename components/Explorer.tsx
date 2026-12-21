"use client";

// Page d'exploration (docs/DESIGN.md) : les facettes, puis la barre, la vue et les onglets des vues. L'index des volumes
// est lu à l'arrivée, les fichiers dont la vue a besoin téléchargés quand on les demande
// (useDownloads), puis la requête de l'URL résolue sur le volume au focus (explore).
// Facettes et recherche changent l'URL par l'API History, sans recharger la
// page ; Next garde useSearchParams à jour.

import { Text, VisuallyHidden } from "@radix-ui/themes";
import { useSearchParams } from "next/navigation";
import { type CSSProperties, useEffect, useMemo, useState } from "react";
import { type Exploration, explore } from "../lib/query/explore.ts";
import { indexLinks } from "../lib/query/lineage.ts";
import { parseQuery, type Query, QueryError } from "../lib/query/query.ts";
import { NodeNotFoundError } from "../lib/query/resolve.ts";
import {
  indexVolume,
  type LinksFile,
  type LoadedVolume,
  type VolumeIndex,
  volumeName,
  volumeYear,
} from "../lib/query/volume.ts";
import { plainText } from "../lib/text/segments.ts";
import { timeScale } from "../lib/timeline/scale.ts";
import { ExportButton } from "./ExportButton.tsx";
import { Facets } from "./Facets.tsx";
import type { GripPlace } from "./Grip.tsx";
import { Message, Waiting } from "./Message.tsx";
import { NodeList } from "./NodeList.tsx";
import { SearchForm } from "./SearchForm.tsx";
import { Settings } from "./Settings.tsx";
import { useDownloads } from "./useDownloads.ts";
import { useSetting } from "./useSetting.ts";
import { ViewTabs } from "./ViewTabs.tsx";

/** L'index, les adresses de ses fichiers rendues absolues (relatives à la sienne). */
function absoluteIndex({ volumes, links }: VolumeIndex, url: string): VolumeIndex {
  const base = new URL(url, window.location.href);
  const absolute = <T extends { url: string }>(f: T) => ({ ...f, url: new URL(f.url, base).href });
  return { volumes: volumes.map(absolute), links: links.map(absolute) };
}

const asLinks = (file: LinksFile) => file;

/** `index` : adresse de l'index des volumes, absolue ou relative à la page. */
export function Explorer({ index }: { index: string }) {
  const urls = useMemo(() => [index], [index]);
  const { files, failed } = useDownloads(urls, absoluteIndex);
  const loaded = files.get(index);
  if (failed.has(index)) return <Message>The list of volumes could not be loaded.</Message>;
  if (loaded === undefined) return <Waiting />;
  if (loaded.volumes.length === 0) return <Message>No volume.</Message>;
  return <Volumes index={loaded} />;
}

/** Les fichiers dont la vue a besoin, chargés à la demande, et la requête résolue sur le volume
 * au focus. */
function Volumes({ index }: { index: VolumeIndex }) {
  const { volumes } = index;
  const search = useSearchParams().toString();
  const query = useMemo(() => {
    try {
      return parseQuery(new URLSearchParams(search));
    } catch (error) {
      if (error instanceof QueryError) return "bad-request" as const;
      throw error;
    }
  }, [search]);

  // volume au focus : celui de la requête, sinon le premier de l'index
  const focused =
    query === "bad-request"
      ? undefined
      : volumes.find((v) => v.id === (query.volume ?? volumes[0]?.id));
  useEffect(() => {
    if (focused) document.title = volumeName(focused);
  }, [focused]);

  // le volume au focus d'abord, pour montrer la Liste au plus tôt ; une fois là, tous les autres
  // et les liens, pour la colonne du temps
  const [everything, setEverything] = useState(false);
  const volumeUrls = useMemo(
    () => (everything ? volumes.map((v) => v.url) : focused ? [focused.url] : []),
    [everything, volumes, focused],
  );
  const { files: loaded, failed } = useDownloads(volumeUrls, indexVolume);
  const linkUrls = useMemo(
    () => (everything ? index.links.map((l) => l.url) : []),
    [everything, index],
  );
  const { files: linkFiles } = useDownloads(linkUrls, asLinks);
  const volume = focused && loaded.get(focused.url);
  if (volume && !everything) setEverything(true);
  // tous les volumes et leurs liens indexés, une fois tous arrivés (un échec : pas de lignées)
  const all = useMemo(
    () =>
      volumes.every((v) => loaded.has(v.url)) && index.links.every((l) => linkFiles.has(l.url))
        ? {
            volumes: new Map(volumes.map((v) => [v.id, loaded.get(v.url) as LoadedVolume])),
            links: indexLinks(index.links.map((l) => linkFiles.get(l.url) as LinksFile)),
          }
        : undefined,
    [volumes, loaded, index, linkFiles],
  );
  // l'échelle du temps : les dates de tous les volumes de l'index, connues d'emblée
  const x = useMemo(() => timeScale(volumes.map(volumeYear)), [volumes]);

  // résultat montré : seulement une fois le volume chargé ; le dernier prêt reste affiché pendant
  // le chargement d'un autre
  const [shown, setShown] = useState<
    ({ query: Query; volume: LoadedVolume } & Exploration) | "not-found"
  >();
  // éléments hors champ écartés de la sélection, sauf si le réglage les montre
  const [outOfScope, setOutOfScope] = useSetting("latynnaxplorer:out-of-scope", false);
  // place de la poignée de la Liste (components/Grip.tsx) ; null : celle par défaut
  // (app/globals.css). La barre en a besoin aussi, pour aligner la recherche sur la bande.
  const [grip, setGrip] = useSetting<GripPlace>("latynnaxplorer:grip", null);
  const result = useMemo(() => {
    if (query === "bad-request" || volume === undefined) return undefined;
    try {
      const { selection, sections } = explore(volume, query);
      return {
        query,
        volume,
        sections,
        selection: outOfScope ? selection : selection.filter((n) => n.kind !== "out_of_scope"),
      };
    } catch (error) {
      if (error instanceof NodeNotFoundError) return "not-found" as const;
      throw error;
    }
  }, [query, volume, outOfScope]);
  if (result !== undefined && result !== shown) setShown(result);

  if (query === "bad-request") return <Message>Invalid query.</Message>;
  if (focused === undefined) return <Message>No volume has this identifier.</Message>;
  // seul le volume au focus est indispensable : sans un autre, il ne manque que les lignées
  if (failed.has(focused.url)) return <Message>The volume could not be loaded.</Message>;
  if (shown === undefined) return <Waiting />;
  if (shown === "not-found") return <Message>No node has this identifier.</Message>;

  const { selection, sections } = shown;
  const { text } = shown.query;
  const designated = shown.query.subtree?.length === 1 ? shown.query.subtree[0] : undefined;
  const root = designated === undefined ? undefined : shown.volume.byId.get(designated);
  return (
    <div
      className="explorer"
      style={
        {
          "--grip-set": grip === "half" ? "calc(var(--room) / 2)" : grip && `${grip}rem`,
        } as CSSProperties
      }
    >
      {/* titre pour les lecteurs d'écran : le texte du nœud désigné, sinon le texte cherché,
          sinon « Selection » (plusieurs rubriques) */}
      <VisuallyHidden asChild>
        <h1 lang={root || text ? "fr" : undefined}>
          {root ? plainText(root.text) : (text ?? "Selection")}
        </h1>
      </VisuallyHidden>
      {/* remontées à chaque volume : ses rubriques cochées lues dans l'URL */}
      <Facets
        key={focused.id}
        volumes={volumes}
        sections={sections}
        query={shown.query}
        focus={focused.id}
        ready={shown.volume === volume}
      />
      {/* la barre, commune à toutes les vues : la recherche centrée sur la bande, au bord droit
          le décompte de la sélection, l'export et les réglages de l'application */}
      <div className="bar">
        <SearchForm query={shown.query} />
        <div className="bar-end">
          <Text className="count">{selection.length.toLocaleString("en")} selected</Text>
          <ExportButton selection={selection} volume={shown.volume} />
          <Settings outOfScope={outOfScope} onOutOfScope={setOutOfScope} />
        </div>
      </div>
      <div className="view" onScroll={(event) => markReading(event.currentTarget)}>
        {selection.length === 0 ? (
          <Message>No match</Message>
        ) : (
          <NodeList
            selection={selection}
            volume={shown.volume}
            search={shown.query}
            x={x}
            lineages={all}
            grip={grip}
            onGrip={setGrip}
          />
        )}
      </div>
      {/* au bord droit, les onglets des vues */}
      <ViewTabs />
    </div>
  );
}

/** La rubrique en cours de lecture, celle du texte au tiers de la vue, marquée dans Sections
 * (data-here). Écrite dans le DOM, sans état : Sections ne se redessine pas à chaque défilement. */
function markReading(scroller: HTMLElement) {
  const list = scroller.querySelector(".list")?.getBoundingClientRect();
  if (!list) return;
  const view = scroller.getBoundingClientRect();
  const at = document.elementFromPoint(list.left + 40, view.top + view.height / 3);
  const id = at?.closest<HTMLElement>(".section")?.dataset.id;
  const line = id && document.getElementById(`tree-${id}`)?.closest(".tree-line");
  if (!line || line.matches("[data-here]")) return;
  document.querySelector("[data-here]")?.removeAttribute("data-here");
  line.setAttribute("data-here", "");
}
