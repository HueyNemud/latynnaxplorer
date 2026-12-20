"use client";

// Formulaire de la requête (docs/SCENARIOS.md) : le volume interrogé, le bouton Search (une loupe)
// soudé au début du champ, les boutons des zones dans le champ, et les cases des facettes,
// rattachées par l'attribut `form` (components/Facets.tsx).

import { Cross2Icon, MagnifyingGlassIcon } from "@radix-ui/react-icons";
import { Box, Button, Flex, IconButton, TextField } from "@radix-ui/themes";
import { useState } from "react";
import { flushSync } from "react-dom";
import { parseQuery, type Query, queryUrl, ZONES, type Zone } from "../lib/query/query.ts";

/** Identifiant du formulaire de la requête, auquel les cases des facettes se rattachent. */
export const QUERY_FORM = "query";

/** Change la requête de l'URL, en une nouvelle entrée d'historique, sans recharger la page. */
export function go(query: Query) {
  window.history.pushState(null, "", queryUrl(query));
}

/** `query` : la requête de la sélection affichée ; effacer la recherche garde son volume et ses
 * rubriques, et oublie ses zones. */
export function SearchForm({ query }: { query: Query }) {
  const { text, zones, ...cleared } = query;
  return (
    <search className="search-form">
      <Flex asChild align="center" gap="3">
        <form
          id={QUERY_FORM}
          method="get"
          onSubmit={(event) => {
            event.preventDefault();
            const params = new URLSearchParams();
            for (const [name, value] of new FormData(event.currentTarget))
              if (typeof value === "string") params.append(name, value);
            go(parseQuery(params));
          }}
        >
          {query.volume !== undefined && <input type="hidden" name="volume" value={query.volume} />}
          {/* la loupe envoie la recherche, soudée au début du champ */}
          <Flex flexGrow="1">
            <IconButton
              type="submit"
              size="3"
              variant="surface"
              color="gray"
              className="search-submit"
              title="Search"
              aria-label="Search"
            >
              <MagnifyingGlassIcon aria-hidden="true" />
            </IconButton>
            <Box flexGrow="1">
              {/* clé : un champ neuf à chaque texte, même quand une navigation garde la page */}
              <TextField.Root
                key={text}
                size="3"
                className="search-input"
                aria-label="Search text"
                type="search"
                name="text"
                defaultValue={text}
                placeholder="Search in selected sections…"
                autoComplete="off"
                spellCheck={false}
              >
                {text !== undefined && (
                  <TextField.Slot side="right">
                    <IconButton asChild size="1" variant="ghost" color="gray">
                      <a
                        href={queryUrl(cleared)}
                        title="Clear search"
                        aria-label="Clear search"
                        onClick={(event) => {
                          event.preventDefault();
                          go(cleared);
                        }}
                      >
                        <Cross2Icon aria-hidden="true" />
                      </a>
                    </IconButton>
                  </TextField.Slot>
                )}
                <TextField.Slot side="right">
                  {/* clé : des boutons neufs à chaque requête, comme le champ */}
                  <ZoneToggles key={zones?.join()} zones={zones} live={text !== undefined} />
                </TextField.Slot>
              </TextField.Root>
            </Box>
          </Flex>
        </form>
      </Flex>
    </search>
  );
}

/** Bouton de chaque zone : libellé, infobulle, et la couleur de ses empans dans la Liste (.span-*
 * dans app/globals.css). */
const ZONE_BUTTONS = {
  subj: {
    label: "Subject",
    color: "iris",
    title: "Search in subjects: names of people and businesses",
  },
  desc: {
    label: "Description",
    color: "jade",
    title: "Search in descriptions: trades, titles, details",
  },
  addr: { label: "Address", color: "tomato", title: "Search in addresses" },
  other: {
    label: "Other",
    color: "gray",
    title: "Search in the rest: section headings, page headers",
  },
} as const satisfies Record<Zone, object>;

/** Boutons des zones où chercher, dans le champ : enfoncés (fond teinté) pour celles de la requête
 * (toutes sans zone), relâchés sans fond ; le formulaire envoie les zones enfoncées avec le texte.
 * `live` : un texte est cherché, un clic relance aussitôt la recherche ; sinon il n'envoie rien. */
function ZoneToggles({
  zones = ZONES,
  live,
}: {
  zones: readonly Zone[] | undefined;
  live: boolean;
}) {
  const [pressed, setPressed] = useState(zones);
  return (
    <Flex gap="1" align="center" role="group" aria-label="Search in">
      {ZONES.map((z) => {
        const on = pressed.includes(z);
        return (
          <Button
            key={z}
            type="button"
            size="1"
            variant={on ? "soft" : "outline"}
            color={ZONE_BUTTONS[z].color}
            className={`zone-${z}`}
            aria-pressed={on}
            title={ZONE_BUTTONS[z].title}
            onClick={(event) => {
              const next = on ? pressed.filter((p) => p !== z) : [...pressed, z];
              if (!live) return setPressed(next);
              // les champs cachés des zones à jour avant l'envoi
              flushSync(() => setPressed(next));
              event.currentTarget.form?.requestSubmit();
            }}
          >
            {ZONE_BUTTONS[z].label}
          </Button>
        );
      })}
      {pressed.map((z) => (
        <input key={z} type="hidden" name="in" value={z} />
      ))}
    </Flex>
  );
}
