import type { EntityDoc, Manifest } from './types.js';

const BASE = import.meta.env.BASE_URL; // '/' in dev; respects a sub-path deploy

let manifestPromise: Promise<Manifest> | null = null;
const entityCache = new Map<string, Promise<EntityDoc | null>>();

/** The lightweight corpus index. Cached for the session. */
export function getManifest(): Promise<Manifest> {
  if (!manifestPromise) {
    manifestPromise = fetch(`${BASE}data/manifest.json`).then((r) => {
      if (!r.ok) throw new Error(`manifest.json: ${r.status}`);
      return r.json() as Promise<Manifest>;
    });
  }
  return manifestPromise;
}

/** Lazy-load one entity chunk. Returns null if it does not exist. */
export function getEntity(id: string): Promise<EntityDoc | null> {
  let p = entityCache.get(id);
  if (!p) {
    p = fetch(`${BASE}data/entities/${id}.json`).then((r) => {
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`entity ${id}: ${r.status}`);
      return r.json() as Promise<EntityDoc>;
    });
    entityCache.set(id, p);
  }
  return p;
}
