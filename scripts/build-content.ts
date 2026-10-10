import { writeFileSync, mkdirSync, rmSync, readFileSync, existsSync, watch } from 'node:fs';
import { join, resolve } from 'node:path';
import { validateAll, CONTENT_DIR, ROOT } from './validate.js';
import { RELATION_INVERSE, type Relation, type RelationType } from '../schema/index.js';

const OUT_DIR = resolve(ROOT, 'public', 'data');
const ENTITY_DIR = join(OUT_DIR, 'entities');

interface Backlink {
  fromId: string;
  fromTitle: string;
  fromType: string;
  type: RelationType;
  label: string; // inverse label, e.g. "opposed by"
  note?: string;
}

type TitleMap = Record<string, { title: string; type: string }>;

function reportProblems(label: string, problems: { file: string; message: string }[]) {
  for (const p of problems) console.error(`  ${label} ${p.file}: ${p.message}`);
}

function compile(): boolean {
  const { byId, errors, warnings } = validateAll();

  if (errors.length) {
    console.error(`\n✗ content build failed — ${errors.length} error(s):`);
    reportProblems('✗', errors);
    if (warnings.length) {
      console.error(`\n  ${warnings.length} warning(s):`);
      reportProblems('⚠', warnings);
    }
    return false;
  }

  // Build backlink index: target id → inbound edges.
  const backlinks = new Map<string, Backlink[]>();
  for (const le of byId.values()) {
    for (const r of le.entity.relations as Relation[]) {
      if (!byId.has(r.target)) continue;
      const list = backlinks.get(r.target) ?? [];
      list.push({
        fromId: le.entity.id,
        fromTitle: le.entity.title,
        fromType: le.type,
        type: r.type,
        label: RELATION_INVERSE[r.type],
        note: r.note,
      });
      backlinks.set(r.target, list);
    }
  }

  // Reset output.
  rmSync(OUT_DIR, { recursive: true, force: true });
  mkdirSync(ENTITY_DIR, { recursive: true });

  const titleOf = (id: string) => {
    const t = byId.get(id);
    return t ? { title: t.entity.title, type: t.type } : undefined;
  };

  // Per-entity chunk, with a title map for every id it references.
  for (const le of byId.values()) {
    const e = le.entity;
    const titles: TitleMap = {};
    const addTitle = (id: string) => {
      const t = titleOf(id);
      if (t) titles[id] = t;
    };

    for (const r of e.relations as Relation[]) {
      addTitle(r.target);
      if (r.source) addTitle(r.source);
    }
    for (const c of e.citations) addTitle(c.source);
    for (const q of e.quotes) addTitle(q.source);
    for (const p of e.places) addTitle(p);
    if (e.perspectives) {
      for (const [tid, persp] of Object.entries(e.perspectives)) {
        addTitle(tid);
        for (const s of persp.sources) addTitle(s);
      }
    }
    if (e.type === 'council') {
      e.attendees.forEach(addTitle);
      if (e.convenedBy) addTitle(e.convenedBy);
    }
    if (e.type === 'text' && e.author) addTitle(e.author);
    if (e.type === 'world') {
      e.includes.forEach(addTitle);
      e.tour.forEach((s) => addTitle(s.entity));
    }

    const bl = backlinks.get(e.id) ?? [];
    for (const b of bl) addTitle(b.fromId);

    let deepContent: string | undefined;
    if (e.deep) {
      const deepPath = join(CONTENT_DIR, e.deep);
      if (existsSync(deepPath)) deepContent = readFileSync(deepPath, 'utf8');
    }

    const out = { entity: e, backlinks: bl, deepContent, titles };
    writeFileSync(join(ENTITY_DIR, `${e.id}.json`), JSON.stringify(out));
  }

  // Manifest: lightweight list for the home page and (Phase 2) search.
  const entities = [...byId.values()]
    .map((le) => {
      const e = le.entity;
      return {
        id: e.id,
        type: le.type,
        title: e.title,
        aliases: e.aliases,
        summary: e.summary,
        status: e.status,
        dates: e.dates ?? null,
        tags: e.tags,
      };
    })
    .sort((a, b) => a.title.localeCompare(b.title));

  const byType: Record<string, number> = {};
  for (const e of entities) byType[e.type] = (byType[e.type] ?? 0) + 1;

  const manifest = {
    generatedAt: new Date().toISOString(),
    count: entities.length,
    byType,
    entities,
  };
  writeFileSync(join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest));

  // Full-text search documents (Phase 2). Indexed client-side by MiniSearch.
  const searchDocs = [...byId.values()].map((le) => {
    const e = le.entity;
    return {
      id: e.id,
      type: le.type,
      title: e.title,
      aliases: e.aliases.join(' '),
      summary: e.summary,
      overview: e.overview ?? '',
      tags: e.tags.join(' '),
    };
  });
  writeFileSync(join(OUT_DIR, 'search.json'), JSON.stringify(searchDocs));

  console.log(`✓ compiled ${entities.length} entities → public/data (${Object.keys(byType).length} types)`);
  if (warnings.length) {
    console.warn(`  ${warnings.length} warning(s):`);
    reportProblems('⚠', warnings);
  }
  return true;
}

function run(): boolean {
  try {
    return compile();
  } catch (e) {
    console.error('✗ unexpected build error:', (e as Error).stack ?? e);
    return false;
  }
}

const isWatch = process.argv.includes('--watch');
const ok = run();

if (isWatch) {
  console.log('… watching content/ for changes (Ctrl+C to stop)');
  let timer: NodeJS.Timeout | null = null;
  watch(CONTENT_DIR, { recursive: true }, () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      console.log('— change detected, rebuilding —');
      run();
    }, 150);
  });
} else if (!ok) {
  process.exit(1);
}
