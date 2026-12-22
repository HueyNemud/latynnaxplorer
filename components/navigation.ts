// Écriture de la requête et de la vue dans l'URL, par l'API History : la page n'est pas rechargée,
// et Next tient useSearchParams à jour (components/Explorer.tsx).

import { parseQuery, parseView, type Query, queryUrl, type View } from "../lib/query/query.ts";

const current = () => new URLSearchParams(window.location.search);

/** Adresse de la requête, dans la vue en cours. */
export const urlOf = (query: Query) => queryUrl(query, parseView(current()));

/** Change la requête de l'URL, en une nouvelle entrée d'historique. */
export function pushQuery(query: Query) {
  window.history.pushState(null, "", urlOf(query));
}

/** Change la requête de l'URL à la place de l'entrée d'historique en cours. */
export function replaceQuery(query: Query) {
  window.history.replaceState(null, "", urlOf(query));
}

/** Change de vue, en une nouvelle entrée d'historique ; la requête reste la même. */
export function pushView(view: View) {
  window.history.pushState(null, "", queryUrl(parseQuery(current()), view));
}
