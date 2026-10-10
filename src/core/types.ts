import type { AnyEntity, RelationType, EntityType } from '../../schema/index.js';

export type { AnyEntity, RelationType, EntityType };

export interface Backlink {
  fromId: string;
  fromTitle: string;
  fromType: EntityType;
  type: RelationType;
  label: string;
  note?: string;
}

export type TitleMap = Record<string, { title: string; type: EntityType }>;

/** One compiled per-entity chunk under /public/data/entities/<id>.json. */
export interface EntityDoc {
  entity: AnyEntity;
  backlinks: Backlink[];
  deepContent?: string;
  titles: TitleMap;
}

export interface ManifestItem {
  id: string;
  type: EntityType;
  title: string;
  aliases: string[];
  summary: string;
  status: 'draft' | 'published';
  dates: { start?: number; end?: number; precision?: string } | null;
  tags: string[];
}

export interface Manifest {
  generatedAt: string;
  count: number;
  byType: Record<string, number>;
  entities: ManifestItem[];
}
