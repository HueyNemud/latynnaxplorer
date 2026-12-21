// Pile des volumes (docs/composants/facettes.md) : un signet par volume, le volume ouvert en onglet
// de Sections ; à gauche, les décennies, pour aller vite dans une longue pile. Les décennies ne
// sont montrées qu'à partir de deux, les flèches que si la pile déborde. Des boutons natifs, pas
// ceux de Radix : leur forme d'onglet, soudée à Sections, n'existe pas chez lui.

import { ChevronDownIcon, ChevronUpIcon } from "@radix-ui/react-icons";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Volume } from "../lib/query/types.ts";
import { volumeName, volumeYear, yearLabel } from "../lib/query/volume.ts";

const decadeOf = (year: number) => Math.floor(year / 10) * 10;

/** Haut de la pile estompé par le fondu (.volume-cards, app/globals.css), en pixels : un volume n'y
 * compte pas comme visible. */
const FADE = 40;

/** Part de la pile que fait défiler une flèche : les derniers volumes vus restent visibles. */
const STEP = 0.8;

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
  const cards = () => [...(pile.current?.querySelectorAll<HTMLElement>(".volume-card") ?? [])];
  // la pile défile jusqu'au premier volume de la décennie
  const jump = (d: number) => {
    const card = cards().find((c) => decadeOf(Number(c.dataset.year)) === d);
    if (card) pile.current?.scrollTo({ top: card.offsetTop - FADE, behavior: "smooth" });
  };
  const step = (sign: 1 | -1) => {
    const box = pile.current;
    box?.scrollBy({ top: sign * box.clientHeight * STEP, behavior: "smooth" });
  };
  // la décennie du premier volume visible
  const onScroll = () => {
    const top = (pile.current?.scrollTop ?? 0) + FADE;
    const card = cards().find((c) => c.offsetTop + c.offsetHeight > top);
    if (card) setDecade(decadeOf(Number(card.dataset.year)));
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
        <StepButton label="Previous volumes" shown={overflows} onClick={() => step(-1)}>
          <ChevronUpIcon />
        </StepButton>
        <div className="volume-cards" ref={pile} onScroll={onScroll}>
          {volumes.map((v, i) => {
            const year = volumeYear(v);
            const focused = v.id === focus;
            return (
              <button
                key={v.id}
                type="button"
                className="volume-card"
                data-year={year}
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
        <StepButton label="Next volumes" shown={overflows} onClick={() => step(1)}>
          <ChevronDownIcon />
        </StepButton>
      </div>
    </>
  );
}

/** Une flèche de la pile ; cachée, mais à sa place, tant que toute la pile tient. */
function StepButton({
  label,
  shown,
  onClick,
  children,
}: {
  label: string;
  shown: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className="pile-step"
      aria-label={label}
      style={{ visibility: shown ? undefined : "hidden" }}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
