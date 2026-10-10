import { getEntity, getManifest } from './data.js';
import type { EntityType, RelationType } from './types.js';

export interface GraphNode {
  id: string;
  title: string;
  type: EntityType;
  year: number | null;
  isCenter: boolean;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  type: RelationType;
}

export interface Neighborhood {
  center: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
  truncated: boolean;
}

const MAX_NODES = 80;

/**
 * Build the neighborhood of `centerId` out to `depth` hops, reading only the
 * per-entity chunks involved (relations + generated backlinks) — never a global
 * graph file — so this stays cheap as the corpus grows toward 10k entities.
 */
export async function neighborhood(centerId: string, depth: number): Promise<Neighborhood> {
  const manifest = await getManifest();
  const meta = new Map(manifest.entities.map((e) => [e.id, e]));

  // BFS discovery of node ids.
  const ids = new Set<string>([centerId]);
  let frontier = [centerId];
  let truncated = false;

  for (let hop = 0; hop < depth && !truncated; hop++) {
    const next: string[] = [];
    for (const id of frontier) {
      const doc = await getEntity(id);
      if (!doc) continue;
      const neighbors = [
        ...doc.entity.relations.map((r) => r.target),
        ...doc.backlinks.map((b) => b.fromId),
      ];
      for (const n of neighbors) {
        if (!meta.has(n)) continue;
        if (!ids.has(n)) {
          if (ids.size >= MAX_NODES) {
            truncated = true;
            break;
          }
          ids.add(n);
          next.push(n);
        }
      }
      if (truncated) break;
    }
    frontier = next;
  }

  // Collect directed edges among the discovered node set (dedup by endpoints+type).
  const edgeKeys = new Set<string>();
  const edges: GraphEdge[] = [];
  for (const id of ids) {
    const doc = await getEntity(id);
    if (!doc) continue;
    for (const r of doc.entity.relations) {
      if (!ids.has(r.target)) continue;
      const key = `${id}->${r.target}:${r.type}`;
      if (edgeKeys.has(key)) continue;
      edgeKeys.add(key);
      edges.push({ id: `e${edges.length}`, source: id, target: r.target, type: r.type });
    }
  }

  const nodes: GraphNode[] = [...ids].map((id) => {
    const m = meta.get(id)!;
    return {
      id,
      title: m.title,
      type: m.type,
      year: m.dates?.start ?? null,
      isCenter: id === centerId,
    };
  });

  return { center: centerId, nodes, edges, truncated };
}
