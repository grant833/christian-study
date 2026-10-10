import { z } from 'zod';
import { baseShape, SLUG, Dates } from './base.js';

/**
 * Type-specific schemas. Each extends the shared base and pins `type` to a
 * literal so a misfiled entity (wrong folder vs. `type:` field) fails fast.
 * `.strict()` rejects unknown keys so typos surface at build time.
 */

export const Person = z
  .object({ ...baseShape, type: z.literal('person'), roles: z.array(z.string()).default([]) })
  .strict();

export const Event = z.object({ ...baseShape, type: z.literal('event') }).strict();

export const Canon = z
  .object({
    number: z.union([z.number().int(), z.string()]).optional(),
    title: z.string().optional(),
    text: z.string().optional(),
  })
  .strict();

export const Council = z
  .object({
    ...baseShape,
    type: z.literal('council'),
    // A council is a subtype of event: it has a date, canons, and attendees.
    attendees: z.array(SLUG).default([]),
    canons: z.array(Canon).default([]),
    convenedBy: SLUG.optional(),
  })
  .strict();

export const Doctrine = z.object({ ...baseShape, type: z.literal('doctrine') }).strict();

export const Text = z
  .object({
    ...baseShape,
    type: z.literal('text'),
    author: SLUG.optional(),
    composed: Dates.optional(),
    language: z.string().optional(),
  })
  .strict();

export const PassageVariant = z
  .object({ note: z.string(), witnesses: z.array(z.string()).default([]) })
  .strict();

export const Passage = z
  .object({
    ...baseShape,
    type: z.literal('passage'),
    reference: z.string().min(1), // e.g. "John 1:1–18"
    verseText: z.string().optional(), // bundled public-domain translation
    translation: z.string().optional(), // e.g. "WEB", "BSB", "KJV"
    variants: z.array(PassageVariant).default([]),
    interpretationNotes: z.string().optional(),
  })
  .strict();

export const Place = z
  .object({
    ...baseShape,
    type: z.literal('place'),
    coords: z.object({ lat: z.number(), lon: z.number() }).strict().optional(),
    modernName: z.string().optional(),
  })
  .strict();

export const Tradition = z
  .object({
    ...baseShape,
    type: z.literal('tradition'),
    branch: z.string().optional(), // e.g. "Eastern", "Western", "Reformation"
  })
  .strict();

export const Objection = z
  .object({ text: z.string(), response: z.string().optional() })
  .strict();

export const Argument = z
  .object({
    ...baseShape,
    type: z.literal('argument'),
    claim: z.string().min(1),
    premises: z.array(z.string()).default([]),
    objections: z.array(Objection).default([]),
  })
  .strict();

export const Source = z
  .object({
    ...baseShape,
    type: z.literal('source'),
    kind: z.enum(['primary', 'secondary']),
    author: z.string().optional(),
    edition: z.string().optional(),
    publicDomain: z.boolean().default(false),
    url: z.string().url().optional(),
  })
  .strict();

export const TourStep = z
  .object({ entity: SLUG, text: z.string() })
  .strict();

export const World = z
  .object({
    ...baseShape,
    type: z.literal('world'),
    includes: z.array(SLUG).min(1), // entities in this scene
    layout: z.enum(['force', 'orbit', 'timeline']).default('force'),
    tour: z.array(TourStep).default([]),
  })
  .strict();
