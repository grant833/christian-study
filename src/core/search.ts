import MiniSearch, { type SearchResult } from 'minisearch';
import type { EntityType } from './types.js';

const BASE = import.meta.env.BASE_URL;

interface SearchDoc {
  id: string;
  type: EntityType;
  title: string;
  aliases: string;
  summary: string;
  overview: string;
  tags: string;
}

export interface Hit {
  id: string;
  type: EntityType;
  title: string;
  summary: string;
  score: number;
}

let indexPromise: Promise<MiniSearch<SearchDoc>> | null = null;

function buildIndex(): Promise<MiniSearch<SearchDoc>> {
  if (!indexPromise) {
    indexPromise = fetch(`${BASE}data/search.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`search.json: ${r.status}`);
        return r.json() as Promise<SearchDoc[]>;
      })
      .then((docs) => {
        const ms = new MiniSearch<SearchDoc>({
          fields: ['title', 'aliases', 'summary', 'overview', 'tags'],
          storeFields: ['title', 'type', 'summary'],
          searchOptions: {
            boost: { title: 4, aliases: 3, tags: 2 },
            prefix: true,
            fuzzy: 0.2,
            combineWith: 'AND',
          },
        });
        ms.addAll(docs);
        return ms;
      });
  }
  return indexPromise;
}

export async function search(query: string, limit = 50): Promise<Hit[]> {
  const q = query.trim();
  if (!q) return [];
  const ms = await buildIndex();
  return (ms.search(q) as (SearchResult & { title: string; type: EntityType; summary: string })[])
    .slice(0, limit)
    .map((r) => ({ id: r.id as string, type: r.type, title: r.title, summary: r.summary, score: r.score }));
}
