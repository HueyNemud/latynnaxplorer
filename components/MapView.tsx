// Vue Carte (docs/DESIGN.md) : le plan de Paris où se répartit la sélection. Chargée à la demande
// (components/Explorer.tsx) : MapLibre pèse plus que tout le reste du site.

import {
  AttributionControl,
  type LngLatBoundsLike,
  Map as MapLibre,
  NavigationControl,
  ScaleControl,
  type StyleSpecification,
  setWorkerUrl,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";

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

const STYLE: StyleSpecification = {
  version: 8,
  sources: {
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
  layers: [{ id: "plan", type: "raster", source: "plan", paint: { "raster-opacity": 0.55 } }],
};

export function MapView() {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!container.current) return;
    const map = new MapLibre({
      container: container.current,
      style: STYLE,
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
    return () => map.remove();
  }, []);
  return <section className="map" ref={container} aria-label="Map" />;
}
