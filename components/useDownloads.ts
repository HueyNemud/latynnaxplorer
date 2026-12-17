"use client";

// Téléchargement des fichiers JSON des volumes et des liens : chacun une fois, gardé décodé pour
// un retour immédiat (docs/DECISIONS.md, « Requête »).

import { useEffect, useRef, useState } from "react";

/**
 * Les fichiers demandés déjà téléchargés, décodés par `decode`, par adresse ; `failed` dès qu'un
 * téléchargement échoue. `decode` doit être stable (une fonction du module).
 */
export function useDownloads<F, T>(
  urls: readonly string[],
  decode: (file: F) => T,
): { files: ReadonlyMap<string, T>; failed: boolean } {
  const [files, setFiles] = useState<ReadonlyMap<string, T>>(new Map());
  const [failed, setFailed] = useState(false);
  const requested = useRef(new Set<string>());
  useEffect(() => {
    for (const url of urls) {
      if (requested.current.has(url)) continue;
      requested.current.add(url);
      fetchJson<F>(url)
        .then((file) => setFiles((files) => new Map(files).set(url, decode(file))))
        .catch(() => setFailed(true));
    }
  }, [urls, decode]);
  return { files, failed };
}

export async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} : ${response.status}`);
  return response.json() as Promise<T>;
}
