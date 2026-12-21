// Téléchargement des fichiers JSON (index, volumes, liens) : chacun une fois, gardé décodé pour
// un retour immédiat (docs/DECISIONS.md, « Requête »). Pas de bibliothèque (SWR, TanStack Query) :
// ces fichiers ne changent pas pendant une visite, il n'y a rien à revalider ni à invalider.

import { useEffect, useRef, useState } from "react";

/**
 * Les fichiers demandés déjà téléchargés, par adresse, décodés par `decode` (qui reçoit aussi
 * l'adresse) ; `failed` : les adresses dont le téléchargement a échoué, à l'appelant de dire si
 * c'est grave. `decode` doit être stable (une fonction du module).
 */
export function useDownloads<F, T>(
  urls: readonly string[],
  decode: (file: F, url: string) => T,
): { files: ReadonlyMap<string, T>; failed: ReadonlySet<string> } {
  const [files, setFiles] = useState<ReadonlyMap<string, T>>(new Map());
  const [failed, setFailed] = useState<ReadonlySet<string>>(new Set());
  const requested = useRef(new Set<string>());
  useEffect(() => {
    for (const url of urls) {
      if (requested.current.has(url)) continue;
      requested.current.add(url);
      fetch(url)
        .then((response): Promise<F> => {
          if (!response.ok) throw new Error(`${url} : ${response.status}`);
          return response.json();
        })
        .then((file) => setFiles((files) => new Map(files).set(url, decode(file, url))))
        .catch((error) => {
          console.error(error);
          setFailed((failed) => new Set(failed).add(url));
        });
    }
  }, [urls, decode]);
  return { files, failed };
}
