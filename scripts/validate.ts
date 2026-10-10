import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { load } from 'js-yaml';
import {
  SCHEMAS,
  ENTITY_TYPES,
  CITATION_REQUIRED,
  RELATION_INVERSE,
  type AnyEntity,
  type EntityType,
  type Relation,
} from '../schema/index.js';

export const ROOT = process.cwd();
export const CONTENT_DIR = resolve(ROOT, 'content');

export interface LoadedEntity {
  entity: AnyEntity;
  file: string; // repo-relative, for messages
  type: EntityType;
}

export interface Problem {
  level: 'error' | 'warning';
  file: string;
  message: string;
}

export interface ValidationResult {
  /** id → loaded entity (only entities that passed shape validation). */
  byId: Map<string, LoadedEntity>;
  errors: Problem[];
  warnings: Problem[];
}

function listYaml(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.yaml') || f.endsWith('.yml'))
    .sort();
}

/** Load, shape-validate, then cross-validate the whole corpus. */
export function validateAll(): ValidationResult {
  const errors: Problem[] = [];
  const warnings: Problem[] = [];
  const byId = new Map<string, LoadedEntity>();

  // --- Pass 1: load + shape-validate each file in its type folder. ---
  for (const type of ENTITY_TYPES) {
    const dir = join(CONTENT_DIR, type);
    for (const fname of listYaml(dir)) {
      const rel = `content/${type}/${fname}`;
      const slug = fname.replace(/\.(ya?ml)$/, '');
      let raw: unknown;
      try {
        raw = load(readFileSync(join(dir, fname), 'utf8'));
      } catch (e) {
        errors.push({ level: 'error', file: rel, message: `YAML parse error: ${(e as Error).message}` });
        continue;
      }
      if (raw === null || typeof raw !== 'object') {
        errors.push({ level: 'error', file: rel, message: 'file is empty or not a mapping' });
        continue;
      }
      const rec = raw as Record<string, unknown>;
      if (rec.type !== type) {
        errors.push({
          level: 'error',
          file: rel,
          message: `type: "${String(rec.type)}" does not match folder "${type}/"`,
        });
        continue;
      }
      const parsed = SCHEMAS[type].safeParse(rec);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          const path = issue.path.join('.') || '(root)';
          errors.push({ level: 'error', file: rel, message: `${path}: ${issue.message}` });
        }
        continue;
      }
      const entity = parsed.data as AnyEntity;
      if (entity.id !== slug) {
        errors.push({
          level: 'error',
          file: rel,
          message: `id "${entity.id}" must equal filename slug "${slug}"`,
        });
        continue;
      }
      const existing = byId.get(entity.id);
      if (existing) {
        errors.push({
          level: 'error',
          file: rel,
          message: `duplicate slug "${entity.id}" (also in ${existing.file})`,
        });
        continue;
      }
      byId.set(entity.id, { entity, file: rel, type });
    }
  }

  // --- Pass 2: cross-entity integrity. ---
  const typeOf = (id: string): EntityType | undefined => byId.get(id)?.type;
  const ref = (le: LoadedEntity, id: string, what: string, expect?: EntityType) => {
    const target = byId.get(id);
    if (!target) {
      errors.push({ level: 'error', file: le.file, message: `${what} → unknown entity "${id}"` });
    } else if (expect && target.type !== expect) {
      errors.push({
        level: 'error',
        file: le.file,
        message: `${what} → "${id}" is a ${target.type}, expected a ${expect}`,
      });
    }
  };

  for (const le of byId.values()) {
    const e = le.entity;

    for (const r of e.relations as Relation[]) {
      if (!(r.type in RELATION_INVERSE)) {
        errors.push({ level: 'error', file: le.file, message: `relation type "${r.type}" is not in the vocabulary` });
      }
      ref(le, r.target, `relation ${r.type}`);
      if (r.source) ref(le, r.source, `relation ${r.type} source`, 'source');
    }
    for (const c of e.citations) ref(le, c.source, 'citation', 'source');
    for (const q of e.quotes) ref(le, q.source, 'quote', 'source');
    for (const p of e.places) ref(le, p, 'place', 'place');
    if (e.perspectives) {
      for (const [tradId, persp] of Object.entries(e.perspectives)) {
        ref(le, tradId, `perspective key`, 'tradition');
        for (const s of persp.sources) ref(le, s, `perspective[${tradId}] source`, 'source');
      }
    }

    // type-specific references
    if (e.type === 'council') {
      for (const a of e.attendees) ref(le, a, 'attendee', 'person');
      if (e.convenedBy) ref(le, e.convenedBy, 'convenedBy', 'person');
    }
    if (e.type === 'text' && e.author) ref(le, e.author, 'author', 'person');
    if (e.type === 'world') {
      for (const inc of e.includes) ref(le, inc, 'world includes');
      for (const step of e.tour) ref(le, step.entity, 'tour step');
    }

    // deep file must exist on disk
    if (e.deep) {
      const deepPath = join(CONTENT_DIR, e.deep);
      if (!existsSync(deepPath)) {
        errors.push({ level: 'error', file: le.file, message: `deep: file not found at content/${e.deep}` });
      }
    }

    // citation requirement for published, knowledge-bearing entities
    if (e.status === 'published' && CITATION_REQUIRED.has(le.type)) {
      const hasCite = e.citations.length > 0 || e.quotes.length > 0;
      if (!hasCite) {
        errors.push({
          level: 'error',
          file: le.file,
          message: 'published entry has no citations or sourced quotes (set status: draft, or add a citation)',
        });
      }
    }
  }

  // --- Warnings (non-fatal): orphans with no edges in or out. ---
  const hasOutgoing = new Set<string>();
  const hasIncoming = new Set<string>();
  for (const le of byId.values()) {
    for (const r of le.entity.relations as Relation[]) {
      if (byId.has(r.target)) {
        hasOutgoing.add(le.entity.id);
        hasIncoming.add(r.target);
      }
    }
  }
  for (const le of byId.values()) {
    if (le.type === 'source' || le.type === 'tradition' || le.type === 'world') continue;
    if (!hasOutgoing.has(le.entity.id) && !hasIncoming.has(le.entity.id)) {
      warnings.push({ level: 'warning', file: le.file, message: 'orphan: no relations in or out' });
    }
  }

  void typeOf; // reserved for future type-aware checks
  return { byId, errors, warnings };
}
