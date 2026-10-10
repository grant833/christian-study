# Study Atlas — Project Brief

A personal study atlas of Christian history, doctrine, Scripture, and apologetics, inspired by church-atlas.com but built for far greater depth. Every topic is explorable as linked data, read as long-form text, seen on a graph or in a 3D "world," placed on a timeline and a map, and compared across Catholic, Orthodox, and Protestant positions, with every claim traceable to a source.

Owner: Grant (grant833). Personal study tool first; may be shared later.

## Core principles

1. **Content is data, never code.** All entities live as YAML in `/content`. Components never hardcode names, dates, quotes, or doctrine. If it's knowledge, it goes in `/content`.
2. **Depth in layers.** Every entity supports progressive depth: one-line summary → overview → deep dive → primary sources → debates. Views show the shallow layers first and load deeper ones on demand.
3. **Every claim is sourced.** Facts, quotes, and positions cite a `source` entity (with page/section/chapter). Unsourced statements fail validation unless marked `status: draft`.
4. **Traditions are represented in their own terms.** Positions are written as each tradition would state them, cited to that tradition's own sources (councils, catechisms, confessions, Fathers), not to its critics.
5. **Built to scale to 10,000+ entities.** Content compiles to chunked JSON at build time; the site lazy-loads only what the current view needs.
6. **Validation is the guardrail.** The build fails on schema errors, broken links between entities, missing citations on published entries, or duplicate slugs.

## Stack

- Vite + TypeScript (strict)
- Three.js for 3D worlds; d3-force or Cytoscape.js for 2D graph view
- Zod for content schemas; a Node build script compiles `/content` YAML → `/public/data/*.json` chunks + search index
- Pagefind or MiniSearch for full-text search
- IndexedDB (via `idb-keyval`) for personal state: notes, highlights, bookmarks, quiz/SRS progress; JSON export/import
- Hosting: Cloudflare Pages, auto-deploy from `main`
- No UI framework to start; if component complexity grows, adopt Svelte rather than hand-rolling a mini-framework

## Content model

Every file is one entity: `/content/<type>/<slug>.yaml`. Slugs are kebab-case and globally unique.

### Entity types

| Type | Examples |
|---|---|
| `person` | Athanasius, Arius, Luther, Gregory Palamas |
| `event` | Great Schism (1054), Diet of Worms |
| `council` | Nicaea I, Chalcedon, Trent (subtype of event, with canons and attendees) |
| `doctrine` | Trinity, filioque, essence–energies, sola scriptura, papal primacy |
| `text` | *On the Incarnation*, Augsburg Confession, Tome of Leo |
| `passage` | John 1:1–18, Matthew 16:18 (with variant and interpretation notes) |
| `place` | Alexandria, Constantinople, Wittenberg (with lat/lon) |
| `tradition` | Catholic, Orthodox, Lutheran, Reformed, Oriental Orthodox, Church of the East |
| `argument` | A claim with premises, supporting evidence, and objections; links to doctrines/passages |
| `source` | A bibliographic record: primary or secondary, with edition and public-domain status |
| `world` | A curated 3D/graph scene: which entities it includes, layout, tour steps |

### Shared fields (all types)

```yaml
id: athanasius                 # = filename slug
type: person
title: Athanasius of Alexandria
aliases: [Athanasius the Great]
status: published              # draft | published
summary: One sentence, ≤ 200 chars.
overview: |                    # 1–3 paragraphs, Markdown
deep: deep/athanasius.md       # optional long-form Markdown file
dates: { start: 296, end: 373, precision: approx }   # years; negative = BC
places: [alexandria]
tags: [nicene, alexandrian]
relations:                     # typed edges to other entities
  - { type: opposed, target: arius, source: socrates-eh-1, note: ... }
  - { type: authored, target: on-the-incarnation }
perspectives:                  # optional; keyed by tradition id
  orthodox: { view: ..., sources: [...] }
  catholic: { view: ..., sources: [...] }
  protestant: { view: ..., sources: [...] }
quotes:                        # public-domain or short fair-use only
  - { text: ..., source: npnf2-04, locator: "ch. 54" }
citations: [ { source: ..., locator: ... } ]
```

Type-specific fields extend this (e.g. `council.canons`, `council.attendees`, `passage.reference`, `passage.variants`, `argument.premises`, `argument.objections`).

### Relation types (initial vocabulary; extend deliberately)

`taught`, `opposed`, `condemned`, `affirmed`, `authored`, `attended`, `succeeded`, `influenced`, `cites`, `interprets`, `contradicts`, `responds-to`, `located-in`, `part-of`, `precedes`.

Relations are stored on one side and the build generates the inverse edges.

## Scripture and quotations

- Bundle a public-domain translation (BSB, WEB, or KJV) for verse text so the site works with no API dependency.
- Patristic quotes default to the public-domain Schaff ANF/NPNF translations.
- Never paste long passages from copyrighted modern translations or books. Summarize and cite instead.

## Views

1. **Reader** (`/e/<slug>`): long-form page per entity with depth layers, perspectives tabs, citations, backlinks. Works without the 3D engine (and is the no-JS fallback).
2. **Graph**: 2D force layout of any entity's neighborhood, filterable by relation type, era, and tradition.
3. **Worlds**: curated 3D scenes (Three.js) defined by `world` entities. Camera fly-to, LOD (labels and detail appear as you zoom), and guided tours.
4. **Timeline**: zoomable from millennia to single years, with lanes per tradition.
5. **Map**: geographic view using `place` coordinates, animated over time (spread of Christianity, sees, councils).
6. **Compare**: side-by-side tradition positions on any doctrine.
7. **Study**: notes on any entity, spaced-repetition review generated from entities, quizzes, reading progress.

## Folder layout

```
/content/<type>/*.yaml      knowledge base (source of truth)
/content/deep/*.md          long-form deep dives
/schema/                    Zod schemas per entity type
/scripts/build-content.ts   validate + compile content → /public/data
/scripts/check-links.ts     broken relations, orphans, uncited claims report
/src/core/                  data loading, routing, state (IndexedDB)
/src/views/                 reader, graph, world, timeline, map, compare, study
/src/three/                 scene, camera, LOD, tour engine
/public/data/               generated; do not edit by hand (gitignored)
```

## Commands

- `npm run dev`: content build in watch mode + Vite dev server
- `npm run content`: validate and compile content only
- `npm run check`: link and citation report
- `npm run build`: full production build (fails on any validation error)

## Build phases

1. **Foundation:** schemas, build script, validation, 30 seed entities around the first world, Reader view, deploy to Cloudflare Pages.
2. **Graph + search:** neighborhood graph, full-text search, backlinks.
3. **First 3D world:** Councils and Schisms (Nicaea I → 1054 → Reformation), with tour.
4. **Timeline + map.**
5. **Compare + study:** perspectives view, notes, SRS, quizzes.
6. **More worlds:** canon, Christology, soteriology, apologetics (argument graphs).

Finish and commit each phase before starting the next. Use plan mode for each phase.

## Working conventions for Claude

- Read this file and the relevant `/schema` before changing code or content.
- Never hardcode knowledge in `/src`; add or edit `/content` instead.
- When drafting content entries for Grant, set `status: draft` and include citations; Grant reviews and publishes.
- Represent each tradition's view accurately and charitably, citing its own authoritative sources.
- Keep bundle size in check: each view and world must be its own lazy-loaded chunk.
- Run `npm run build` before declaring any task done.
