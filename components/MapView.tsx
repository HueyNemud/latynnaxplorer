// Vue Carte (docs/DESIGN.md) : où la sélection se répartit dans Paris. Sans fond de plan, qui
// viendra d'un serveur de tuiles (docs/DECISIONS.md). Chargée à la demande
// (components/Explorer.tsx) : MapLibre pèse plus que tout le reste du site.

import {
  type GeoJSONSource,
  type LngLatBoundsLike,
  Map as MapLibre,
  type MapMouseEvent,
  NavigationControl,
  ScaleControl,
  type StyleSpecification,
  setWorkerUrl,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { Button } from "@radix-ui/themes";
import { useEffect, useMemo, useRef, useState } from "react";
import { type Place, placesOf, radiusOf, unplacedOf } from "../lib/map/places.ts";
import type { Search } from "../lib/query/query.ts";
import type { SubgraphNode } from "../lib/query/types.ts";
import type { LoadedVolume, LocationsFile } from "../lib/query/volume.ts";
import { MapLegend } from "./MapLegend.tsx";
import { entriesLabel, PlacePanel, UnplacedPanel } from "./MapPanel.tsx";
import { Message } from "./Message.tsx";

// le worker de MapLibre, servi avec le site : MapLibre ne sait pas le retrouver dans un paquet
setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

/** Paris des annuaires, dans le mur des Fermiers généraux : le cadrage d'arrivée, le même pour
 * toute sélection, afin que deux cartes se comparent. */
const PARIS: LngLatBoundsLike = [2.3, 48.832, 2.395, 48.886];
/** Où la carte peut aller : Paris et ses abords. */
const AROUND: LngLatBoundsLike = [2.2, 48.79, 2.49, 48.93];

/** Les endroits de la sélection à la couleur `selected` : pleins à la maison ou à ses abords, un
 * anneau au milieu d'une rue ou d'une zone (légende : components/MapLegend.tsx). */
const style = (selected: string): StyleSpecification => ({
  version: 8,
  sources: { places: { type: "geojson", data: geojson([]) } },
  layers: [
    {
      id: "places",
      type: "circle",
      source: "places",
      // les plus grands dessous
      layout: { "circle-sort-key": ["-", ["get", "radius"]] },
      paint: {
        "circle-radius": ["get", "radius"],
        "circle-color": selected,
        "circle-opacity": ["case", ["get", "precise"], 0.6, 0.1],
        // au focus (le cercle dont le panneau montre les entrées) : cerné de noir
        "circle-stroke-color": ["case", ["get", "focus"], "black", selected],
        "circle-stroke-width": ["case", ["get", "focus"], 2, ["get", "precise"], 0, 1],
      },
    },
  ],
});

/** Les endroits en GeoJSON, pour MapLibre ; `index` : leur rang ; `focus` : celui au focus. */
function geojson(places: readonly Place[], focus?: Place): Parameters<GeoJSONSource["setData"]>[0] {
  return {
    type: "FeatureCollection",
    features: places.map((place, index) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: place.point },
      properties: {
        index,
        precise: place.precise,
        focus: place === focus,
        radius: radiusOf(place.entries.length),
      },
    })),
  };
}

/** Tolérance d'un clic autour d'un petit cercle, en pixels. */
const NEAR = 4;

/** Écart gardé entre le panneau et le cercle au focus, en pixels. */
const CLEAR = 40;

const panelOf = (canvas: HTMLElement | null) =>
  canvas?.parentElement?.querySelector<HTMLElement>(".map-panel");

/** Rang de l'endroit sous le pointeur : le cercle du dessus, sinon un cercle tout proche. */
function placeAt(map: MapLibre, { point: { x, y } }: MapMouseEvent): number | undefined {
  const layers = ["places"];
  const [hit] = map.queryRenderedFeatures([x, y], { layers });
  const [near] = hit
    ? [hit]
    : map.queryRenderedFeatures(
        [
          [x - NEAR, y - NEAR],
          [x + NEAR, y + NEAR],
        ],
        { layers },
      );
  return near?.properties.index;
}

/** `volume`, `search` : pour montrer les entrées comme la Liste ; `locations` : absentes tant qu'elles se téléchargent. */
function PlacesMap({
  selection,
  volume,
  search,
  locations,
}: {
  selection: readonly SubgraphNode[];
  volume: LoadedVolume;
  search: Search;
  locations: LocationsFile | undefined;
}) {
  const container = useRef<HTMLDivElement>(null);
  /** la carte, une fois prête à recevoir des endroits */
  const [ready, setReady] = useState<MapLibre>();
  const places = useMemo(
    () => (locations ? placesOf(selection, locations) : []),
    [selection, locations],
  );
  const unplaced = useMemo(
    () => (locations ? unplacedOf(selection, locations) : []),
    [selection, locations],
  );
  const missing = unplaced.reduce((n, { entries }) => n + entries.length, 0);
  // ce que montre le panneau ; un endroit d'une autre sélection n'est plus sur la carte
  const [opened, setOpened] = useState<Place | "unplaced">();
  const focus = opened !== "unplaced" && opened && places.includes(opened) ? opened : undefined;
  const close = () => setOpened(undefined);
  useEffect(() => {
    if (!container.current) return;
    const map = new MapLibre({
      container: container.current,
      style: style(getComputedStyle(container.current).getPropertyValue("--red-9").trim()),
      bounds: PARIS,
      maxBounds: AROUND,
      maxZoom: 19,
      // une carte à plat, le nord en haut
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      attributionControl: false,
    });
    map.touchZoomRotate.disableRotation();
    map.keyboard.disableRotation();
    map.addControl(new NavigationControl({ showCompass: false }), "top-right");
    map.addControl(new ScaleControl(), "bottom-left");
    map.once("style.load", () => setReady(map));
    return () => map.remove();
  }, []);
  useEffect(() => {
    ready?.getSource<GeoJSONSource>("places")?.setData(geojson(places, focus));
  }, [ready, places, focus]);
  // le cercle au focus sous son propre panneau : la carte glisse, juste assez pour le dégager
  useEffect(() => {
    const panel = panelOf(container.current);
    if (!ready || !focus || !panel) return;
    const { x, y } = ready.project(focus.point);
    const hidden = panel.offsetLeft + panel.offsetWidth + CLEAR - x;
    if (hidden > 0 && y < panel.offsetTop + panel.offsetHeight + CLEAR) ready.panBy([-hidden, 0]);
  }, [ready, focus]);
  useEffect(() => {
    if (!ready) return;
    const click = (event: MapMouseEvent) => setOpened(places[placeAt(ready, event) ?? -1]);
    const move = (event: MapMouseEvent) => {
      ready.getCanvas().style.cursor = placeAt(ready, event) === undefined ? "" : "pointer";
    };
    ready.on("click", click);
    ready.on("mousemove", move);
    return () => {
      ready.off("click", click);
      ready.off("mousemove", move);
    };
  }, [ready, places]);
  return (
    <section className="map" aria-label="Map">
      {/* à MapLibre seul : React n'y écrit rien */}
      <div className="map-canvas" ref={container} />
      <MapLegend />
      {missing > 0 && (
        <Button
          className="map-missing"
          variant="surface"
          color="gray"
          onClick={() => setOpened("unplaced")}
        >
          {entriesLabel(missing)} not on the map
        </Button>
      )}
      {focus && (
        // clé : un panneau neuf à chaque endroit, défilé en haut
        <PlacePanel
          key={places.indexOf(focus)}
          entries={focus.entries}
          volume={volume}
          search={search}
          onClose={close}
        />
      )}
      {opened === "unplaced" && missing > 0 && (
        <UnplacedPanel unplaced={unplaced} volume={volume} search={search} onClose={close} />
      )}
    </section>
  );
}

/** MapLibre dessine avec WebGL2 ; sans lui, il lève une erreur qui viderait toute la page. */
const drawable = document.createElement("canvas").getContext("webgl2") !== null;

export const MapView = drawable
  ? PlacesMap
  : () => <Message>The map needs WebGL2, which this browser does not provide.</Message>;
