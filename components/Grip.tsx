// Poignée de la Liste (docs/DESIGN.md, « Habillage »), entre la bande et la colonne du temps.
// Faite main : les bibliothèques de panneaux séparent deux blocs voisins, alors que cette frontière
// traverse chaque ligne de la Liste (une grille texte | piste).

/** Place de la poignée : en rem depuis le bord droit de la Liste, au milieu, ou par défaut. */
export type GripPlace = number | "half" | null;

/** Poignée entre la bande et la colonne du temps : tirée, ou au clavier par les flèches, elle
 * élargit l'une et rétrécit l'autre ; un double-clic la met au milieu, le suivant à sa place
 * par défaut. Les bornes sont dans app/globals.css (.explorer). */
export function Grip({ grip, onGrip }: { grip: GripPlace; onGrip: (place: GripPlace) => void }) {
  // la poignée à l'abscisse `x` de la fenêtre, au demi-rem près
  const moveTo = (element: HTMLElement, x: number) => {
    const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    const right = element.parentElement?.getBoundingClientRect().right ?? 0;
    onGrip(Math.round((2 * (right - x)) / rem) / 2);
  };
  return (
    // biome-ignore lint/a11y/useSemanticElements: un séparateur déplaçable n'a pas d'élément natif
    <div
      className="grip"
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label="Width of the timeline"
      aria-valuenow={typeof grip === "number" ? grip : 0}
      aria-valuetext={
        grip === null ? "Default width" : grip === "half" ? "Half width" : `${grip} rem`
      }
      title="Drag to resize; double-click for half width, again for default"
      onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId))
          moveTo(event.currentTarget, event.clientX);
      }}
      onKeyDown={(event) => {
        const step = { ArrowLeft: -16, ArrowRight: 16 }[event.key];
        const { left } = event.currentTarget.getBoundingClientRect();
        if (step) moveTo(event.currentTarget, left + step);
      }}
      onDoubleClick={() => onGrip(grip === "half" ? null : "half")}
    />
  );
}
