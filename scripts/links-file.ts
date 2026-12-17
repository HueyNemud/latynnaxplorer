// Passage d'un appariement soduco entre deux volumes successifs à son fichier de liens pour le
// navigateur (lib/query/volume.ts) : les seules paires d'uuid, vérifiées contre les volumes
// exportés, sans correction.

import type { IndexedLinks, LinksFile, VolumeFile, VolumeIndex } from "../lib/query/volume.ts";

/** Une ligne de l'appariement : ses deux uuid (colonnes de `<A>__<B>.splink.csv`). */
export interface Pair {
  left_uuid: string;
  right_uuid: string;
}

/**
 * Le fichier de liens de deux volumes exportés, dans l'ordre de lecture de gauche. Chaque uuid
 * doit être une entrée de son volume, et une entrée n'avoir qu'un lien de chaque côté : sinon
 * l'appariement ne correspond pas aux volumes exportés, ou les lignées bifurqueraient.
 */
export function toLinksFile(left: VolumeFile, right: VolumeFile, pairs: Pair[]): LinksFile {
  const rank = new Map(left.nodes.map((n, i) => [n.id, n.kind === "entry" ? i : -1]));
  const rightEntries = new Set(right.nodes.filter((n) => n.kind === "entry").map((n) => n.id));
  const seen = new Set<string>();
  for (const { left_uuid, right_uuid } of pairs) {
    if ((rank.get(left_uuid) ?? -1) < 0)
      throw new Error(`${left_uuid} n'est pas une entrée de ${left.volume.id}`);
    if (!rightEntries.has(right_uuid))
      throw new Error(`${right_uuid} n'est pas une entrée de ${right.volume.id}`);
    for (const id of [left_uuid, right_uuid]) {
      if (seen.has(id)) throw new Error(`${id} a plusieurs liens du même côté`);
      seen.add(id);
    }
  }
  return {
    left: left.volume.id,
    right: right.volume.id,
    links: pairs
      .map(({ left_uuid, right_uuid }): [string, string] => [left_uuid, right_uuid])
      .sort(([a], [b]) => (rank.get(a) ?? 0) - (rank.get(b) ?? 0)),
  };
}

/** L'index, les liens d'une paire y étant ajoutés ou remplacés ; dans l'ordre des volumes de
 * gauche. */
export function withLinks(index: VolumeIndex, links: IndexedLinks): VolumeIndex {
  const order = new Map(index.volumes.map((v, i) => [v.id, i]));
  return {
    ...index,
    links: [
      ...index.links.filter((l) => l.left !== links.left || l.right !== links.right),
      links,
    ].sort((a, b) => (order.get(a.left) ?? 0) - (order.get(b.left) ?? 0)),
  };
}
