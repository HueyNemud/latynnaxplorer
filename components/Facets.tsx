"use client";

// Facettes de structure (docs/composants/facettes.md) : les cartes des volumes, puis Sections ; règles des
// cases dans lib/facets/selection.ts. Les cases cochées sont l'état de ce composant, lu une fois
// depuis l'URL, que l'URL suit ; elles appartiennent au formulaire de la recherche (attribut
// `form`). Tout le volume (l'URL sans rubriques) : toutes ses rubriques cochées. Le volume au
// focus est celui de la requête ; cliquer sa carte coche tout, ou décoche tout si tout l'était ;
// cliquer une autre carte ouvre ce volume, tout coché : la page (components/Explorer.tsx) le
// charge, puis remonte les facettes.

import { ChevronRightIcon } from "@radix-ui/react-icons";
import { Card, Checkbox, Flex, Spinner } from "@radix-ui/themes";
import {
  type CSSProperties,
  memo,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import {
  checkedOf,
  coveredBy,
  keepOnly,
  pathTo,
  sectionTree,
  toggleSection,
  toggleVolume,
  volumeState,
} from "../lib/facets/selection.ts";
import { type Query, queryUrl } from "../lib/query/query.ts";
import type { FacetSection, Volume } from "../lib/query/types.ts";
import { volumeName } from "../lib/query/volume.ts";
import { plainText } from "../lib/text/segments.ts";
import { QUERY_FORM, usePagePath } from "./SearchForm.tsx";

interface FacetsProps {
  /** tous les volumes de l'index */
  volumes: Volume[];
  /** les rubriques du volume de la sélection affichée */
  sections: FacetSection[];
  /** la requête de la sélection affichée : ses `subtree` sont les rubriques cochées les plus
   * hautes ; son texte est gardé quand les cases ou le volume changent */
  query: Query;
  /** le volume au focus, celui de la requête */
  focus: string;
  /** le volume au focus est chargé : `sections` sont les siennes */
  ready: boolean;
}

/**
 * Les cases cochées ne sont lues dans la requête qu'une fois : une requête qui n'en diffère que
 * par ses rubriques (l'URL qui suit les cases), aux mêmes décomptes, ne change rien aux facettes.
 */
function sameFacets(a: FacetsProps, b: FacetsProps): boolean {
  return (
    a.volumes === b.volumes &&
    a.focus === b.focus &&
    a.ready === b.ready &&
    a.query.text === b.query.text &&
    a.query.zones?.join() === b.query.zones?.join() &&
    a.sections.length === b.sections.length &&
    a.sections.every((s, i) => s.id === b.sections[i]?.id && s.entries === b.sections[i]?.entries)
  );
}

export const Facets = memo(function Facets({
  volumes,
  sections,
  query,
  focus,
  ready,
}: FacetsProps) {
  const tree = useMemo(() => sectionTree(sections), [sections]);
  // les rubriques cochées, lues une fois depuis l'URL ; undefined : tout le volume, ses rubriques
  // de premier niveau cochées (connues une fois le volume chargé)
  const [chosen, setChosen] = useState(() =>
    query.subtree ? checkedOf(tree, query.subtree) : undefined,
  );
  const checked = useMemo(() => chosen ?? toggleVolume(tree, new Set()), [chosen, tree]);
  // à l'arrivée, le chemin des rubriques cochées est déplié
  const [open] = useState(() => pathTo(tree, chosen ?? new Set()));

  // appliquer : l'URL suit les cases, 100 ms après le dernier clic (des clics rapides donnent un
  // seul calcul) ; la Liste est estompée dès le clic, jusqu'à la nouvelle sélection
  const pathname = usePagePath();
  const [computing, startTransition] = useTransition();
  const [waiting, setWaiting] = useState(false);
  const loading = waiting || computing;
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  // undefined, ou toutes les rubriques de premier niveau : tout le volume (l'URL sans rubriques)
  const select = (next: Set<string> | undefined) => {
    const all = next === undefined || volumeState(tree, next) === true;
    setChosen(all ? undefined : next);
    setWaiting(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const url = queryUrl(pathname, { ...query, subtree: all ? undefined : [...next] });
      startTransition(() => {
        setWaiting(false);
        window.history.replaceState(null, "", url);
      });
    }, 100);
  };
  // jauge sous chaque décompte : sa part du plus grand, en racine carrée (les petits restent
  // visibles), au moins un trait
  const most = Math.max(1, ...sections.map((s) => s.entries));
  const gauge = (n: number) =>
    ({ "--w": `${n === 0 ? 0 : Math.max(6, Math.sqrt(n / most) * 100)}%` }) as CSSProperties;

  // rubriques cochées en partie : une rubrique en dessous d'elles est cochée
  const partial = useMemo(() => pathTo(tree, checked), [tree, checked]);
  // rubriques cochées : les cochées et celles qu'elles couvrent
  const size = (id: string): number =>
    1 + (tree.children.get(id) ?? []).reduce((n, c) => n + size(c.id), 0);
  const covered = [...checked].reduce((n, id) => n + size(id), 0);

  const row = (s: FacetSection): ReactNode => {
    const kids = tree.children.get(s.id) ?? [];
    const cover = coveredBy(tree, checked, s.id);
    const label = plainText(s.text);
    const line = (
      <>
        {kids.length > 0 && <ChevronRightIcon className="chevron" aria-hidden="true" />}
        <Checkbox
          size="1"
          color="yellow"
          // couverte : cochée en pâle, sans nom (pas envoyée) ; un clic ne garde qu'elle
          variant={cover ? "soft" : "surface"}
          form={QUERY_FORM}
          name={cover ? undefined : "subtree"}
          value={s.id}
          checked={
            cover !== undefined || checked.has(s.id) || (partial.has(s.id) && "indeterminate")
          }
          onCheckedChange={() =>
            select(cover ? keepOnly(tree, checked, s.id) : toggleSection(tree, checked, s.id))
          }
          aria-label={label}
          title={
            cover ? `Keep only this section (included in: ${plainText(cover.text)})` : undefined
          }
        />
        <span id={`tree-${s.id}`} className="tree-label" lang="fr" title={label}>
          {label}
        </span>
        <span
          className="tree-count"
          style={gauge(s.entries)}
          data-zero={s.entries === 0 || undefined}
        >
          {s.entries.toLocaleString("en")}
        </span>
      </>
    );
    return (
      <li key={s.id}>
        {kids.length > 0 ? (
          <details open={open.has(s.id)}>
            {/* nommé par son intitulé seul, sans la case ni le décompte */}
            <summary className="row tree-line" aria-labelledby={`tree-${s.id}`}>
              {line}
            </summary>
            <ul className="tree">{kids.map(row)}</ul>
          </details>
        ) : (
          <div className="row tree-line">{line}</div>
        )}
      </li>
    );
  };

  return (
    <section className="facets" aria-label="Selection" aria-busy={loading}>
      <div className="volume-cards">
        {volumes.map((v) => {
          const name = volumeName(v);
          return (
            <div
              key={v.id}
              className="volume-card"
              data-focus={v.id === focus || undefined}
              data-empty={(v.id === focus && checked.size === 0) || undefined}
            >
              <Card asChild variant="classic" className="volume-thumb">
                <button
                  type="button"
                  aria-current={v.id === focus || undefined}
                  aria-label={`${v.id === focus && !chosen ? "Uncheck" : "Check"} all of ${name}`}
                  title={`${v.id === focus && !chosen ? "Uncheck" : "Check"} all sections`}
                  // le volume ouvert : tout coché, ou plus rien s'il l'était ; un autre : la même
                  // recherche, tout ce volume
                  onClick={() => {
                    if (v.id === focus) return select(chosen ? undefined : new Set());
                    const { text, zones } = query;
                    window.history.pushState(
                      null,
                      "",
                      queryUrl(pathname, { volume: v.id, text, zones }),
                    );
                  }}
                >
                  <span className="volume-year">{v.temporalStart.slice(0, 4)}</span>
                </button>
              </Card>
            </div>
          );
        })}
      </div>
      <section className="sections" aria-labelledby="sections-title">
        {/* le titre, et les rubriques cochées sur toutes */}
        <div className="sections-head">
          <h2 id="sections-title">Sections</h2>
          <span className="sections-checked">
            {covered.toLocaleString("en")}/{sections.length.toLocaleString("en")} checked
          </span>
        </div>
        {ready ? (
          <ul className="tree tree-root">{(tree.children.get(null) ?? []).map(row)}</ul>
        ) : (
          <Flex justify="center" p="4">
            <Spinner />
          </Flex>
        )}
      </section>
    </section>
  );
}, sameFacets);
