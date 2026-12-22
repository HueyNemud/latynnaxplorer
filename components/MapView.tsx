// Vue Carte (docs/DESIGN.md) : où la sélection se répartit dans Paris. Sans fond de plan, qui
// viendra d'un serveur de tuiles (docs/DECISIONS.md). Chargée à la demande
// (components/Explorer.tsx) : MapLibre pèse plus que tout le reste du site.

import {
  type GeoJSONSource,
  type LngLatBoundsLike,
  Map as MapLibre,
  NavigationControl,
  ScaleControl,
  type StyleSpecification,
  setWorkerUrl,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { type Place, placesOf, radiusOf } from "../lib/map/places.ts";
import type { SubgraphNode } from "../lib/query/types.ts";
import type { LocationsFile } from "../lib/query/volume.ts";
import { MapLegend } from "./MapLegend.tsx";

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
        "circle-stroke-color": selected,
        "circle-stroke-width": ["case", ["get", "precise"], 0, 1],
      },
    },
  ],
});

/** Les endroits en GeoJSON, pour MapLibre. */
function geojson(places: readonly Place[]): Parameters<GeoJSONSource["setData"]>[0] {
  return {
    type: "FeatureCollection",
    features: places.map(({ point, precise, entries }) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: point },
      properties: { precise, radius: radiusOf(entries.length) },
    })),
  };
}

/** `locations` : absentes tant qu'elles se téléchargent. */
export function MapView({
  selection,
  locations,
}: {
  selection: readonly SubgraphNode[];
  locations: LocationsFile | undefined;
}) {
  const container = useRef<HTMLDivElement>(null);
  /** la carte, une fois prête à recevoir des endroits */
  const [ready, setReady] = useState<MapLibre>();
  const places = useMemo(
    () => (locations ? placesOf(selection, locations) : []),
    [selection, locations],
  );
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
    ready?.getSource<GeoJSONSource>("places")?.setData(geojson(places));
  }, [ready, places]);
  return (
    <section className="map" aria-label="Map">
      {/* à MapLibre seul : React n'y écrit rien */}
      <div className="map-canvas" ref={container} />
      <MapLegend />
    </section>
  );
}
