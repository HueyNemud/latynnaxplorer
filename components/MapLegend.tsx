// Légende de la carte : la même pour toute sélection et à tout zoom, comme l'échelle des cercles
// (radiusOf). Les cercles sont dessinés comme ceux de components/MapView.tsx.

import { radiusOf } from "../lib/map/places.ts";

/** Nombres d'entrées donnés en exemple. */
const COUNTS = [1, 10, 50];

function Circle({ count, precise = true }: { count: number; precise?: boolean }) {
  const r = radiusOf(count);
  const size = 2 * r + 2; // l'anneau dépasse d'un pixel
  return (
    <svg width={size} height={size} aria-hidden="true">
      <circle className={precise ? "place" : "place place-ring"} cx={r + 1} cy={r + 1} r={r} />
    </svg>
  );
}

export function MapLegend() {
  return (
    <div className="map-legend">
      <ul className="map-legend-sizes" aria-label="Entries at one place, by circle size">
        {COUNTS.map((count) => (
          <li key={count}>
            <Circle count={count} />
            {count}
          </li>
        ))}
        <li>entries</li>
      </ul>
      <ul>
        <li>
          <Circle count={4} /> At the address or close by
        </li>
        <li>
          <Circle count={4} precise={false} /> Only the street or area is known
        </li>
      </ul>
    </div>
  );
}
