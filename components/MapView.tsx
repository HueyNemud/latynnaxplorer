// Vue Carte (docs/DESIGN.md) : le plan de Paris où se répartit la sélection. Chargée à la demande
// (components/Explorer.tsx) : MapLibre pèse plus que tout le reste du site.

import {
  AttributionControl,
  type DataDrivenPropertyValueSpecification,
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
import { type Place, placesOf } from "../lib/map/places.ts";
import type { SubgraphNode } from "../lib/query/types.ts";
import type { LocationsFile } from "../lib/query/volume.ts";

// le worker de MapLibre, servi avec le site : MapLibre ne sait pas le retrouver dans un paquet
setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

/** Paris des annuaires, dans le mur des Fermiers généraux : le cadrage d'arrivée, le même pour
 * toute sélection, afin que deux cartes se comparent. */
const PARIS: LngLatBoundsLike = [2.3, 48.832, 2.395, 48.886];
/** Où la carte peut aller : le plan et ses abords. */
const AROUND: LngLatBoundsLike = [2.2, 48.79, 2.49, 48.93];

/** Plan Verniquet (1785-1791), servi par l'Apur. Ses tuiles sont en Lambert-93, que MapLibre ne
 * lit pas : on demande chaque tuile au service d'export, qui la reprojette. */
const VERNIQUET =
  "https://carto2.apur.org/apur/rest/services/PLANS_HISTORIQUES/Verniquet_assemble_Revise/MapServer/export" +
  "?bbox={bbox-epsg-3857}&bboxSR=3857&imageSR=3857&size=512,512&format=png32&transparent=true&f=image";

/** Rayon d'un cercle, en pixels : `size` (voir geojson) quand tout Paris est montré ; il grandit
 * avec le zoom, moins vite que le plan. */
const RADIUS: DataDrivenPropertyValueSpecification<number> = [
  "interpolate",
  ["exponential", 1.4],
  ["zoom"],
  12,
  ["get", "size"],
  18,
  ["*", 4, ["get", "size"]],
];

/** Rayon du cercle d'une seule entrée, tout Paris montré : 4,5 pixels jusqu'à 300 endroits, puis
 * de moins en moins, pour que 200 horlogers se voient et que 10 000 endroits ne se couvrent pas. */
const unitRadius = (places: number) => 4.5 * Math.min(1, (300 / places) ** 0.25);

/** Le plan, et les endroits de la sélection à la couleur `selected` : pleins à la maison ou à ses
 * abords, un anneau au milieu d'une rue ou d'une zone. */
const style = (selected: string): StyleSpecification => ({
  version: 8,
  sources: {
    places: { type: "geojson", data: geojson([]) },
    plan: {
      type: "raster",
      tiles: [VERNIQUET],
      tileSize: 512,
      maxzoom: 18,
      attribution:
        'Plan de Verniquet, 1785-1791, <a href="https://www.apur.org/dataviz/cassini-grand-paris/">Apur</a>',
    },
  },
  // pâli : le fond laisse voir le papier et cède aux points
  layers: [
    { id: "plan", type: "raster", source: "plan", paint: { "raster-opacity": 0.55 } },
    {
      id: "places",
      type: "circle",
      source: "places",
      // les plus grands dessous
      layout: { "circle-sort-key": ["-", ["get", "size"]] },
      paint: {
        "circle-radius": RADIUS,
        "circle-color": selected,
        "circle-opacity": ["case", ["get", "precise"], 0.6, 0.1],
        "circle-stroke-color": selected,
        "circle-stroke-width": ["case", ["get", "precise"], 0, 1],
      },
    },
  ],
});

/** Les endroits en GeoJSON, pour MapLibre. `size` : sur une même carte, l'aire d'un cercle est
 * proportionnelle à son nombre d'entrées. */
function geojson(places: readonly Place[]): Parameters<GeoJSONSource["setData"]>[0] {
  const unit = unitRadius(places.length);
  return {
    type: "FeatureCollection",
    features: places.map(({ point, precise, entries }) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: point },
      properties: { precise, size: unit * Math.sqrt(entries.length) },
    })),
  };
}

/** `locations` : absentes tant qu'elles se téléchargent, le plan est montré sans attendre. */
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
      // un plan à plat, le nord en haut
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      attributionControl: false,
    });
    map.touchZoomRotate.disableRotation();
    map.keyboard.disableRotation();
    map.addControl(new AttributionControl({ compact: false }));
    map.addControl(new NavigationControl({ showCompass: false }), "top-right");
    map.addControl(new ScaleControl(), "bottom-left");
    map.once("style.load", () => setReady(map));
    return () => map.remove();
  }, []);
  useEffect(() => {
    ready?.getSource<GeoJSONSource>("places")?.setData(geojson(places));
  }, [ready, places]);
  return <section className="map" ref={container} aria-label="Map" />;
}
