// Réglage de l'application, mémorisé dans le navigateur (docs/DECISIONS.md, « Interface »).

import { useState } from "react";

/** Un réglage, lu puis écrit dans localStorage sous `key`, en JSON (inaccessible ou illisible,
 * par exemple si le navigateur refuse le stockage : `initial`, et le choix n'est pas gardé). À
 * n'appeler que dans le navigateur. */
export function useSetting<T>(key: string, initial: T): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = localStorage.getItem(key);
      return stored === null ? initial : JSON.parse(stored);
    } catch {
      return initial;
    }
  });
  const set = (value: T) => {
    setValue(value);
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // stockage refusé : le réglage vaut jusqu'au rechargement de la page
    }
  };
  return [value, set];
}
