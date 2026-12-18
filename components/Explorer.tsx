"use client";

// Page d'exploration (docs/DESIGN.md) : les facettes, puis la barre et la vue. L'index des volumes
// est lu à l'arrivée, les fichiers dont la vue a besoin téléchargés quand on les demande
// (useDownloads), puis la requête de l'URL résolue sur le volume au focus (explore). Facettes et recherche changent
// l'URL par l'API History, sans recharger la page ; Next garde useSearchParams à jour.

import { Flex, Spinner, Text } from "@radix-ui/themes";
import { useSearchParams } from "next/navigation";
import { type CSSProperties, type ReactNode, useEffect, useMemo, useState } from "react";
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
import { emptyYears, timeScale } from "../lib/timeline/scale.ts";
import { ExportButton } from "./ExportButton.tsx";
import { Facets } from "./Facets.tsx";
import { NodeList } from "./NodeList.tsx";
import { SearchForm } from "./SearchForm.tsx";
import { Settings, useSetting } from "./Settings.tsx";
import { fetchJson, useDownloads } from "./useDownloads.ts";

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
  // l'échelle du temps et les années sans annuaire : les dates de tous les volumes de l'index,
  // connues d'emblée
  const { x, empty } = useMemo(() => {
    const dates = volumes.map((v) => v.temporalStart);
    const x = timeScale(dates);
    return { x, empty: emptyYears(x, dates) };
  }, [volumes]);

  // résultat montré : seulement une fois le volume chargé ; le dernier prêt reste affiché pendant
  // le chargement d'un autre
  const [shown, setShown] = useState<
    { query: Query; volume: LoadedVolume; exploration: Exploration } | "not-found"
  >();
  // éléments hors champ écartés de la sélection, sauf si le réglage les montre
  const [outOfScope, setOutOfScope] = useSetting("latynnaxplorer:out-of-scope", false);
  // largeur de la colonne du temps, en rem, choisie par la poignée de la Liste ; null : celle par
  // défaut (app/globals.css). La barre en a besoin aussi, pour aligner la recherche sur la bande.
  const [track, setTrack] = useSetting<number | null>("latynnaxplorer:timeline", null);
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
    <div
      className="explorer"
      style={track === null ? undefined : ({ "--track-set": `${track}rem` } as CSSProperties)}
    >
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
      {/* la barre, commune à toutes les vues : la recherche centrée sur la zone des vues, au bord
          droit le décompte de la sélection, l'export et les réglages de l'application */}
      <div className="bar">
        <SearchForm query={shown.query} />
        <div className="bar-end">
          <Text className="count">{selection.length.toLocaleString("en")} selected</Text>
          <ExportButton selection={selection} volume={shown.volume} />
          <Settings outOfScope={outOfScope} onOutOfScope={setOutOfScope} />
        </div>
      </div>
      <div className="view">
        <div className="view-scroll" onScroll={(event) => markReading(event.currentTarget)}>
          {selection.length === 0 ? (
            <NoMatch>
              {shown.query.subtree?.length === 0 ? "No sections checked" : "No match"}
            </NoMatch>
          ) : (
            <NodeList
              selection={selection}
              volume={shown.volume}
              search={shown.query}
              x={x}
              empty={empty}
              lineages={all}
              track={track}
              onTrack={setTrack}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/** La rubrique en cours de lecture, celle du texte au tiers de la vue, marquée dans Sections
 * (data-here) ; une fois par image au plus. Écrite dans le DOM, sans état : Sections ne se
 * redessine pas à chaque défilement. */
let reading = 0;
function markReading(scroller: HTMLElement) {
  cancelAnimationFrame(reading);
  reading = requestAnimationFrame(() => {
    const list = scroller.querySelector(".list")?.getBoundingClientRect();
    const view = scroller.getBoundingClientRect();
    if (!list) return;
    const at = document.elementFromPoint(list.left + 40, view.top + view.height / 3);
    const id = at?.closest(".section")?.getAttribute("aria-labelledby")?.replace("text-", "");
    for (const e of document.querySelectorAll("[data-here]")) e.removeAttribute("data-here");
    // dans une rubrique repliée de Sections : la plus haute rubrique repliée qui la contient
    let row = id ? document.getElementById(`tree-${id}`)?.parentElement : undefined;
    for (
      let up = row?.parentElement?.closest("details");
      up;
      up = up.parentElement?.closest("details")
    )
      if (!up.open) row = up.querySelector("summary");
    row?.setAttribute("data-here", "");
  });
}

/** Vue vide : les critères ne trouvent rien, ou aucune rubrique n'est cochée (sans critère,
 * tout est sélectionné). */
function NoMatch({ children }: { children: ReactNode }) {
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
        {children}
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
