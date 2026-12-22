// Rendu par tranches de la Liste : une tranche de plus quand la fin de la vue approche
// (docs/DECISIONS.md, « Vue Liste »).

import { useCallback, useEffect, useRef, useState } from "react";

/** Éléments par tranche. */
const STEP = 200;

/** Nombre d'éléments de `items` à montrer, et de quoi en montrer une tranche de plus ; d'autres
 * éléments repartent d'une tranche. */
export function useTranches(items: readonly unknown[]): { count: number; more: () => void } {
  const [shownOf, setShownOf] = useState({ items, count: STEP });
  const count = shownOf.items === items ? shownOf.count : STEP;
  const more = useCallback(() => setShownOf({ items, count: count + STEP }), [items, count]);
  return { count, more };
}

/**
 * Fin d'une vue incomplète : appelle `onVisible` quand elle est à moins d'un écran du bas de la
 * zone qui défile (`.view`, components/Explorer.tsx, ou le panneau de la carte). Une instance par tranche (clé), dont
 * l'observation commence par l'état présent : la tranche suivante suit si la fin reste proche.
 */
export function More({ onVisible }: { onVisible: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const end = ref.current;
    if (end === null) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) onVisible();
      },
      { root: end.closest(".map-panel, .view"), rootMargin: "0px 0px 100% 0px" },
    );
    observer.observe(end);
    return () => observer.disconnect();
  }, [onVisible]);
  return <div ref={ref} aria-hidden="true" />;
}
