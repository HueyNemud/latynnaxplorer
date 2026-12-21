// Écriture de la requête dans l'URL, par l'API History : la page n'est pas rechargée, et Next tient
// useSearchParams à jour (components/Explorer.tsx).

import { type Query, queryUrl } from "../lib/query/query.ts";

/** Change la requête de l'URL, en une nouvelle entrée d'historique. */
export function pushQuery(query: Query) {
  window.history.pushState(null, "", queryUrl(query));
}

/** Change la requête de l'URL à la place de l'entrée d'historique en cours. */
export function replaceQuery(query: Query) {
  window.history.replaceState(null, "", queryUrl(query));
}
