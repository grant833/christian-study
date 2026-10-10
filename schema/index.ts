import { z } from 'zod';
import { ENTITY_TYPES, type EntityType } from './base.js';
import {
  Person,
  Event,
  Council,
  Doctrine,
  Text,
  Passage,
  Place,
  Tradition,
  Argument,
  Source,
  World,
} from './entities.js';

export * from './base.js';
export * from './entities.js';

/** Registry: entity type → its Zod schema. The build script keys off this. */
export const SCHEMAS = {
  person: Person,
  event: Event,
  council: Council,
  doctrine: Doctrine,
  text: Text,
  passage: Passage,
  place: Place,
  tradition: Tradition,
  argument: Argument,
  source: Source,
  world: World,
} satisfies Record<EntityType, z.ZodTypeAny>;

/** Discriminated union of every validated entity. */
export const AnyEntity = z.discriminatedUnion('type', [
  Person,
  Event,
  Council,
  Doctrine,
  Text,
  Passage,
  Place,
  Tradition,
  Argument,
  Source,
  World,
]);
export type AnyEntity = z.infer<typeof AnyEntity>;

/** Types whose published entries must carry at least one citation or sourced quote. */
export const CITATION_REQUIRED: ReadonlySet<EntityType> = new Set<EntityType>([
  'person',
  'event',
  'council',
  'doctrine',
  'text',
  'passage',
  'argument',
]);

export function isEntityType(value: string): value is EntityType {
  return (ENTITY_TYPES as readonly string[]).includes(value);
}
