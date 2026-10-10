# Study Atlas

A personal study atlas of Christian history, doctrine, Scripture, and apologetics —
explorable as linked data, with every claim traceable to a source. See
[`CLAUDE.md`](./CLAUDE.md) for the full project brief and working conventions.

## Status

**Phase 1 — Foundation (complete):** Zod schemas for all entity types, a
validating content build (`/content` YAML → `/public/data/*.json`), a link +
citation checker, ~40 seed entities around the first world (Councils & Schisms,
Nicaea I → 1054 → Reformation), and the **Reader** view with depth layers,
perspectives, citations, quotes, relations, and backlinks.

**Phase 2 — Graph + search (complete):** full-text **Search** (MiniSearch,
indexed client-side from a generated `search.json`) reachable from the header,
and a **Graph** view (Cytoscape) showing any entity's neighborhood from the
compiled per-entity chunks — filterable by relation type and era, with 1–2 hop
depth and click-to-recenter. Reader ↔ Graph links both ways. Each view is its
own lazy-loaded bundle.

Next: Phase 3 — the first 3D world (Councils & Schisms), with a guided tour.

## Quick start

```bash
npm install
npm run dev      # content build (watch) + Vite dev server
```

Open the printed localhost URL. The home page lists every entity; click into any
one to open its Reader page (`#/e/<slug>`).

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Watch-compile content and serve with Vite |
| `npm run content` | Validate + compile `/content` → `/public/data` |
| `npm run check` | Link & citation report (fails on broken links / dup slugs) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run build` | Full production build — **fails on any validation error** |
| `npm run preview` | Serve the production `dist/` locally |

## How it works

- **Content is data, never code.** Every entity is one YAML file at
  `content/<type>/<slug>.yaml`. Components never hardcode names, dates, or
  doctrine. Long-form prose lives in `content/deep/*.md`.
- **Validation is the guardrail.** `scripts/build-content.ts` validates every
  file against `schema/`, checks that all relations / citations / perspective
  sources resolve, forbids duplicate slugs, and requires citations on published
  (non-draft) knowledge entries. A failure stops the build.
- **Relations are stored once.** Each edge is written on one entity; the build
  generates the inverse edges, which the Reader shows as "Referenced by".
- **Everything lazy-loads.** Content compiles to per-entity JSON chunks plus a
  lightweight `manifest.json`; each view is its own dynamically-imported bundle.

## Authoring content

New entity: create `content/<type>/<slug>.yaml` with `id` equal to the filename
slug. Draft entries use `status: draft`; publishing requires at least one
citation or sourced quote. Represent each tradition's view in its own terms,
cited to its own authoritative sources. Run `npm run check` before committing.

Scripture uses a bundled public-domain translation (WEB); patristic quotes use
the public-domain Schaff / NPNF translations. Never paste long passages from
copyrighted modern translations — summarize and cite.

## Deploy (Cloudflare Pages)

- **Build command:** `npm run build`
- **Output directory:** `dist`
- Auto-deploy from `main`. (Not yet connected — see Phase 1 follow-ups.)
