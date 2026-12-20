// Pile des volumes (docs/composants/facettes.md) : un signet par volume, le volume ouvert en onglet
// de Sections ; à gauche, les décennies, pour aller vite dans une longue pile. Les décennies ne
// sont montrées qu'à partir de deux, les flèches que si la pile déborde.

import { ChevronDownIcon, ChevronUpIcon } from "@radix-ui/react-icons";
import { useEffect, useRef, useState } from "react";
import type { Volume } from "../lib/query/types.ts";
import { volumeName, volumeYear, yearLabel } from "../lib/query/volume.ts";

const decadeOf = (year: number) => Math.floor(year / 10) * 10;

/** Les décennies, puis la pile des volumes. `focus` : le volume ouvert ; `open` : ouvre un autre
 * volume. */
export function VolumePile({
  volumes,
  focus,
  open,
}: {
  volumes: Volume[];
  focus: string;
  open: (v: Volume) => void;
}) {
  const pile = useRef<HTMLDivElement>(null);
  const [decade, setDecade] = useState(decadeOf(volumeYear(volumes[0] as Volume)));
  const decades = [...new Set(volumes.map((v) => decadeOf(volumeYear(v))))];
  // la pile déborde : les flèches pour la faire défiler ; mesurée à chaque changement de taille
  const [overflows, setOverflows] = useState(false);
  useEffect(() => {
    const box = pile.current;
    if (!box) return;
    const observer = new ResizeObserver(() => setOverflows(box.scrollHeight > box.clientHeight));
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  const jump = (d: number) => {
    const card = pile.current?.querySelector<HTMLElement>(`[data-decade="${d}"]`);
    if (card) pile.current?.scrollTo({ top: card.offsetTop - 40, behavior: "smooth" });
  };
  const step = (sign: number) => {
    const box = pile.current;
    box?.scrollBy({ top: sign * box.clientHeight * 0.8, behavior: "smooth" });
  };
  // la décennie du premier volume visible
  const onScroll = () => {
    const box = pile.current;
    if (!box) return;
    for (const card of box.querySelectorAll<HTMLElement>(".volume-card"))
      if (card.offsetTop + card.offsetHeight > box.scrollTop + 40) {
        setDecade(decadeOf(Number(card.dataset.year)));
        return;
      }
  };
  return (
    <>
      <nav className="decades" aria-label="Decades">
        {decades.length > 1 &&
          decades.map((d) => (
            <button
              key={d}
              type="button"
              aria-current={d === decade || undefined}
              onClick={() => jump(d)}
            >
              {d}
            </button>
          ))}
      </nav>
      <div className="pile">
        <button
          type="button"
          className="pile-step"
          aria-label="Previous volumes"
          // cachées (mais à leur place) tant que toute la pile tient
          style={{ visibility: overflows ? undefined : "hidden" }}
          onClick={() => step(-1)}
        >
          <ChevronUpIcon />
        </button>
        <div className="volume-cards" ref={pile} onScroll={onScroll}>
          {volumes.map((v, i) => {
            const year = volumeYear(v);
            const focused = v.id === focus;
            const previous = volumes[i - 1];
            const first =
              previous === undefined || decadeOf(volumeYear(previous)) !== decadeOf(year);
            return (
              <button
                key={v.id}
                type="button"
                className="volume-card"
                data-year={year}
                data-decade={first ? decadeOf(year) : undefined}
                aria-current={focused || undefined}
                aria-label={volumeName(v)}
                title={focused ? undefined : "Open this volume"}
                onClick={() => {
                  if (!focused) open(v);
                }}
              >
                {yearLabel(year)}
                {focused && (
                  <span className="volume-number">
                    Vol. {i + 1} / {volumes.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          className="pile-step"
          aria-label="Next volumes"
          // cachées (mais à leur place) tant que toute la pile tient
          style={{ visibility: overflows ? undefined : "hidden" }}
          onClick={() => step(1)}
        >
          <ChevronDownIcon />
        </button>
      </div>
    </>
  );
}
