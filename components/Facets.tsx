// Facettes de structure (docs/composants/facettes.md) : la pile des volumes
// (components/VolumePile.tsx), puis Sections ; règles des cases dans lib/facets/selection.ts.
// Les cases cochées sont l'état de ce composant, que l'URL suit ; relu dans l'URL quand elle change
// sans elles (retour arrière). Elles appartiennent au formulaire de la recherche (attribut `form`).
// Aucune case cochée ne filtre rien : tout le volume. Le volume au focus est celui de la requête ;
// cliquer un autre signet ouvre ce volume : la page (components/Explorer.tsx) le charge, puis
// remonte les facettes.

import { ChevronRightIcon } from "@radix-ui/react-icons";
import { Button, Checkbox, Flex, Heading, Spinner } from "@radix-ui/themes";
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
} from "../lib/facets/selection.ts";
import { type Query, sameSearch } from "../lib/query/query.ts";
import type { FacetSection, Volume } from "../lib/query/types.ts";
import { plainText } from "../lib/text/segments.ts";
import { pushQuery, replaceQuery } from "./navigation.ts";
import { QUERY_FORM } from "./SearchForm.tsx";
import { VolumePile } from "./VolumePile.tsx";

/** Attente après le dernier clic sur une case avant d'appliquer, en millisecondes. */
const APPLY_DELAY = 100;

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
 * Les mêmes facettes : même volume, mêmes rubriques cochées, même recherche, mêmes décomptes (la
 * requête et les rubriques sont des objets neufs à chaque sélection).
 */
function sameFacets(a: FacetsProps, b: FacetsProps): boolean {
  return (
    a.volumes === b.volumes &&
    a.focus === b.focus &&
    a.ready === b.ready &&
    sameSearch(a.query, b.query) &&
    a.query.subtree?.join() === b.query.subtree?.join() &&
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
  // les rubriques cochées, d'abord celles de l'URL
  const [checked, setChecked] = useState(() => checkedOf(tree, query.subtree ?? []));
  // à l'arrivée, le chemin des rubriques cochées est déplié
  const [open] = useState(() => pathTo(tree, checked));

  // appliquer : l'URL suit les cases, peu après le dernier clic (des clics rapides donnent un seul
  // calcul) ; la Liste passe sous un verre dès le clic, jusqu'à la nouvelle sélection. Un simple
  // setTimeout : useDeferredValue n'attend pas la fin des clics, et un seul délai ne justifie pas une
  // bibliothèque.
  const [computing, startTransition] = useTransition();
  const [waiting, setWaiting] = useState(false);
  const loading = waiting || computing;
  // l'URL a changé de rubriques : le plus souvent elle suit les cases, déjà à jour ; sinon (retour
  // arrière) les cases la suivent, sauf si un clic plus récent attend d'être appliqué
  const [subtree, setSubtree] = useState(query.subtree);
  if (query.subtree !== subtree) {
    setSubtree(query.subtree);
    if (!waiting) setChecked(checkedOf(tree, query.subtree ?? []));
  }
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const select = (next: Set<string>) => {
    setChecked(next);
    setWaiting(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      startTransition(() => {
        setWaiting(false);
        replaceQuery({ ...query, subtree: [...next] });
      });
    }, APPLY_DELAY);
  };
  // jauge sous chaque décompte : sa part du plus grand, en racine carrée (les petits restent
  // visibles), au moins un trait
  const most = Math.max(1, ...sections.map((s) => s.entries));
  const gauge = (n: number) =>
    ({ "--w": `${n === 0 ? 0 : Math.max(6, Math.sqrt(n / most) * 100)}%` }) as CSSProperties;

  // rubriques cochées en partie : une rubrique en dessous d'elles est cochée
  const partial = useMemo(() => pathTo(tree, checked), [tree, checked]);

  const row = (s: FacetSection): ReactNode => {
    const kids = tree.children.get(s.id) ?? [];
    const cover = coveredBy(tree, checked, s.id);
    const label = plainText(s.text);
    const line = (
      <>
        {kids.length > 0 && <ChevronRightIcon className="chevron" aria-hidden="true" />}
        <Checkbox
          size="1"
          color="red"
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
        <span className="tree-count" style={gauge(s.entries)}>
          {s.entries.toLocaleString("en")}
        </span>
      </>
    );
    const zero = s.entries === 0 || undefined;
    return (
      <li key={s.id}>
        {kids.length > 0 ? (
          <details open={open.has(s.id)}>
            {/* nommé par son intitulé seul, sans la case ni le décompte */}
            <summary className="row tree-line" data-zero={zero} aria-labelledby={`tree-${s.id}`}>
              {line}
            </summary>
            <ul className="tree">{kids.map(row)}</ul>
          </details>
        ) : (
          <div className="row tree-line" data-zero={zero}>
            {line}
          </div>
        )}
      </li>
    );
  };

  return (
    <section className="facets" aria-label="Selection" aria-busy={loading || !ready}>
      {/* un autre volume : la même recherche, dans tout ce volume */}
      <VolumePile
        volumes={volumes}
        focus={focus}
        open={(v) => pushQuery({ volume: v.id, text: query.text, zones: query.zones })}
      />
      <section className="sections" aria-labelledby="sections-title">
        <div className="sections-head">
          <Heading as="h2" size="3" id="sections-title">
            Sections
          </Heading>
          {checked.size > 0 && (
            <Button
              size="1"
              variant="ghost"
              color="gray"
              title="Uncheck all sections"
              onClick={() => select(new Set())}
            >
              Clear
            </Button>
          )}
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
