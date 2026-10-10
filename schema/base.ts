import { z } from 'zod';

/**
 * Shared building blocks for every entity type.
 *
 * Shape validation lives here (Zod). Cross-entity rules that need the whole
 * corpus — broken relation targets, missing citations on published entries,
 * duplicate slugs — are enforced by the build script (see scripts/validate.ts),
 * because they cannot be expressed on a single file in isolation.
 */

export const SLUG = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'must be kebab-case (a-z, 0-9, single hyphens)');

export const ENTITY_TYPES = [
  'person',
  'event',
  'council',
  'doctrine',
  'text',
  'passage',
  'place',
  'tradition',
  'argument',
  'source',
  'world',
] as const;
export type EntityType = (typeof ENTITY_TYPES)[number];

/** Initial relation vocabulary. Extend deliberately (see CLAUDE.md). */
export const RELATION_TYPES = [
  'taught',
  'opposed',
  'condemned',
  'affirmed',
  'authored',
  'attended',
  'succeeded',
  'influenced',
  'cites',
  'interprets',
  'contradicts',
  'responds-to',
  'located-in',
  'part-of',
  'precedes',
] as const;
export type RelationType = (typeof RELATION_TYPES)[number];

/** Human-readable inverse label per relation, used to render backlinks. */
export const RELATION_INVERSE: Record<RelationType, string> = {
  taught: 'taught by',
  opposed: 'opposed by',
  condemned: 'condemned by',
  affirmed: 'affirmed by',
  authored: 'authored by',
  attended: 'attended by',
  succeeded: 'succeeded by',
  influenced: 'influenced by',
  cites: 'cited by',
  interprets: 'interpreted by',
  contradicts: 'contradicted by',
  'responds-to': 'answered by',
  'located-in': 'location of',
  'part-of': 'contains',
  precedes: 'preceded by',
};

export const Relation = z
  .object({
    type: z.enum(RELATION_TYPES),
    target: SLUG,
    source: SLUG.optional(), // a `source` entity backing this edge
    note: z.string().optional(),
  })
  .strict();
export type Relation = z.infer<typeof Relation>;

export const Dates = z
  .object({
    // Years. Negative = BC. Omit end for a point event or a living/ongoing entity.
    start: z.number().int().optional(),
    end: z.number().int().optional(),
    precision: z.enum(['exact', 'approx', 'circa', 'century']).default('exact'),
  })
  .strict();

export const Citation = z
  .object({
    source: SLUG,
    locator: z.string().optional(), // page / section / chapter / canon
  })
  .strict();

export const Quote = z
  .object({
    text: z.string(),
    source: SLUG,
    locator: z.string().optional(),
  })
  .strict();

export const Perspective = z
  .object({
    view: z.string(),
    sources: z.array(SLUG).default([]),
  })
  .strict();

/**
 * Fields common to all entities. Type modules extend this with `.extend({...})`.
 */
export const baseShape = {
  id: SLUG,
  type: z.enum(ENTITY_TYPES),
  title: z.string().min(1),
  aliases: z.array(z.string()).default([]),
  status: z.enum(['draft', 'published']).default('published'),
  summary: z.string().min(1).max(200, 'summary must be ≤ 200 chars'),
  overview: z.string().optional(), // Markdown
  deep: z.string().optional(), // relative path under /content, e.g. deep/athanasius.md
  dates: Dates.optional(),
  places: z.array(SLUG).default([]),
  tags: z.array(z.string()).default([]),
  relations: z.array(Relation).default([]),
  // keyed by tradition id
  perspectives: z.record(SLUG, Perspective).optional(),
  quotes: z.array(Quote).default([]),
  citations: z.array(Citation).default([]),
};
