"use client";

// Téléchargement des fichiers JSON (index, volumes, liens) : chacun une fois, gardé décodé pour
// un retour immédiat (docs/DECISIONS.md, « Requête »).

import { useEffect, useRef, useState } from "react";

/**
 * Les fichiers demandés déjà téléchargés, par adresse, décodés par `decode` (qui
 * reçoit aussi l'adresse) ; `failed` dès qu'un téléchargement échoue. `decode` doit être stable (une fonction du module).
 */
export function useDownloads<F, T>(
  urls: readonly string[],
  decode: (file: F, url: string) => T,
): { files: ReadonlyMap<string, T>; failed: boolean } {
  const [files, setFiles] = useState<ReadonlyMap<string, T>>(new Map());
  const [failed, setFailed] = useState(false);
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
        .catch(() => setFailed(true));
    }
  }, [urls, decode]);
  return { files, failed };
}
