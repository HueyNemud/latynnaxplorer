"use client";

// Page d'exploration (docs/DESIGN.md) : les facettes, puis la barre et la vue. L'index des volumes
// est lu à l'arrivée, les fichiers dont la vue a besoin téléchargés quand on les demande
// (useDownloads), puis la requête de l'URL résolue sur le volume au focus (explore). Facettes et recherche changent
// l'URL par l'API History, sans recharger la page ; Next garde useSearchParams à jour.

import { Flex, Spinner, Text } from "@radix-ui/themes";
import { useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useMemo, useState } from "react";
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
} from "../lib/query/volume.ts";
import { plainText } from "../lib/text/segments.ts";
import { ExportButton } from "./ExportButton.tsx";
import { Facets } from "./Facets.tsx";
import { NodeList } from "./NodeList.tsx";
import { SearchForm } from "./SearchForm.tsx";
import { Settings, useSetting } from "./Settings.tsx";
import { Timeline } from "./Timeline.tsx";
import { fetchJson, useDownloads } from "./useDownloads.ts";
import { ViewTabs } from "./ViewTabs.tsx";

const asLinks = (file: LinksFile) => file;

/** `index` : adresse de l'index des volumes, absolue ou relative à la page. */
export function Explorer({ index }: { index: string }) {
  const [loadedIndex, setLoadedIndex] = useState<VolumeIndex | "error">();
  useEffect(() => {
    let live = true;
    const base = new URL(index, window.location.href);
    fetchJson<VolumeIndex>(base.href)
      .then(({ volumes, links }) => {
        // adresses des fichiers rendues absolues, relatives à celle de l'index
        const absolute = <T extends { url: string }>(f: T) => ({
          ...f,
          url: new URL(f.url, base).href,
        });
        if (live) setLoadedIndex({ volumes: volumes.map(absolute), links: links.map(absolute) });
      })
      .catch(() => live && setLoadedIndex("error"));
    return () => {
      live = false;
    };
  }, [index]);

  if (loadedIndex === undefined) return <Waiting />;
  if (loadedIndex === "error") return <Message>The list of volumes could not be loaded.</Message>;
  if (loadedIndex.volumes.length === 0) return <Message>No volume.</Message>;
  return <Volumes index={loadedIndex} />;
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

  // la Liste ne télécharge que le volume au focus ; la Frise, tout ce qu'elle montre : tous les
  // volumes et leurs liens
  const timeline = query !== "bad-request" && query.view === "timeline";
  const volumeUrls = useMemo(
    () => (timeline ? volumes.map((v) => v.url) : focused ? [focused.url] : []),
    [timeline, volumes, focused],
  );
  const { files: loaded, failed: volumesFailed } = useDownloads(volumeUrls, indexVolume);
  const linkUrls = useMemo(
    () => (timeline ? index.links.map((l) => l.url) : []),
    [timeline, index],
  );
  const { files: linkFiles, failed: linksFailed } = useDownloads(linkUrls, asLinks);
  const failed = volumesFailed || linksFailed;
  const volume = focused && loaded.get(focused.url);
  // la Frise est prête quand tous ses fichiers le sont : tous les volumes, leurs liens indexés
  const all = useMemo(
    () =>
      timeline &&
      volumeUrls.every((url) => loaded.has(url)) &&
      linkUrls.every((url) => linkFiles.has(url))
        ? {
            volumes: volumeUrls.map((url) => loaded.get(url) as LoadedVolume),
            links: indexLinks(linkUrls.map((url) => linkFiles.get(url) as LinksFile)),
          }
        : undefined,
    [timeline, volumeUrls, loaded, linkUrls, linkFiles],
  );

  // résultat montré : seulement une fois le volume chargé ; le dernier prêt reste affiché pendant
  // le chargement d'un autre
  const [shown, setShown] = useState<
    { query: Query; volume: LoadedVolume; exploration: Exploration } | "not-found"
  >();
  // éléments hors champ écartés de la sélection, sauf si le réglage les montre
  const [outOfScope, setOutOfScope] = useSetting("latynnaxplorer:out-of-scope", false);
  const result = useMemo(() => {
    if (query === "bad-request" || volume === undefined) return undefined;
    try {
      const exploration = explore(volume, query);
      if (!outOfScope)
        exploration.selection = exploration.selection.filter((n) => n.kind !== "out_of_scope");
      return { query, volume, exploration };
    } catch (error) {
      if (error instanceof NodeNotFoundError) return "not-found" as const;
      throw error;
    }
  }, [query, volume, outOfScope]);
  if (result !== undefined && result !== shown) setShown(result);
  const [spanColors, setSpanColors] = useSetting("latynnaxplorer:span-colors", true);

  if (query === "bad-request") return <Message>Invalid query.</Message>;
  if (focused === undefined) return <Message>No volume has this identifier.</Message>;
  if (failed) return <Message>The volume could not be loaded.</Message>;
  if (shown === undefined) return <Waiting />;
  if (shown === "not-found") return <Message>No node has this identifier.</Message>;

  const { selection, sections } = shown.exploration;
  const { text } = shown.query;
  const designated = shown.query.subtree?.length === 1 ? shown.query.subtree[0] : undefined;
  const root = designated === undefined ? undefined : shown.volume.byId.get(designated);
  return (
    <div className="explorer">
      {/* titre pour les lecteurs d'écran : le texte du nœud désigné, sinon le texte cherché,
          sinon « Selection » (plusieurs rubriques) */}
      <h1 className="visually-hidden" lang={root || text ? "fr" : undefined}>
        {root ? plainText(root.text) : (text ?? "Selection")}
      </h1>
      {/* remontées à chaque volume : ses rubriques cochées lues dans l'URL */}
      <Facets
        key={focused.id}
        volumes={volumes}
        sections={sections}
        query={shown.query}
        focus={focused.id}
        ready={shown.volume === volume}
      />
      <div className={spanColors ? "view" : "view no-span-colors"}>
        <ViewTabs query={shown.query} />
        {/* la barre de la sélection, puis les réglages de l'application */}
        <Flex align="center" gap="3" pt="4" pb="2">
          <Flex align="center" gap="2" flexGrow="1" wrap="wrap">
            <SearchForm query={shown.query} />
            <ExportButton selection={selection} volume={shown.volume} />
          </Flex>
          <Settings
            outOfScope={outOfScope}
            onOutOfScope={setOutOfScope}
            spanColors={spanColors}
            onSpanColors={setSpanColors}
          />
        </Flex>
        <div className="view-scroll">
          {selection.length === 0 ? (
            <NoMatch />
          ) : shown.query.view !== "timeline" ? (
            <NodeList selection={selection} volume={shown.volume} search={shown.query} />
          ) : all === undefined ? (
            <Waiting />
          ) : (
            <Timeline
              selection={selection}
              volume={shown.volume}
              volumes={all.volumes}
              links={all.links}
              search={shown.query}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/** Vue vide : les critères ne trouvent rien (sans critère, tout est sélectionné). */
function NoMatch() {
  return (
    <Flex
      className="empty"
      direction="column"
      align="center"
      justify="center"
      gap="2"
      minHeight="60vh"
    >
      <Text size="6" color="gray" aria-hidden="true">
        ∅
      </Text>
      <Text size="2" color="gray">
        No match
      </Text>
    </Flex>
  );
}

function Waiting() {
  return (
    <Flex align="center" justify="center" minHeight="60vh">
      <Spinner size="3" />
    </Flex>
  );
}

function Message({ children }: { children: ReactNode }) {
  return (
    <Flex align="center" justify="center" minHeight="60vh">
      <Text size="2" color="gray">
        {children}
      </Text>
    </Flex>
  );
}
