import { getEntity } from '../core/data.js';
import { hrefFor, graphHref } from '../core/router.js';
import { escapeHtml, md, formatDates } from '../core/format.js';
import { getNote, setNote, isBookmarked, toggleBookmark } from '../core/state.js';
import type { AnyEntity, Backlink, EntityDoc, RelationType, TitleMap } from '../core/types.js';

function link(id: string, titles: TitleMap): string {
  const t = titles[id];
  if (!t) return `<code>${escapeHtml(id)}</code>`;
  return `<a class="elink" data-type="${t.type}" href="${hrefFor(id)}">${escapeHtml(t.title)}</a>`;
}

function sourceRef(id: string, locator: string | undefined, titles: TitleMap): string {
  const label = titles[id]?.title ?? id;
  const loc = locator ? `, ${escapeHtml(locator)}` : '';
  return `<a class="cite" href="${hrefFor(id)}">${escapeHtml(label)}${loc}</a>`;
}

function section(title: string, body: string): string {
  if (!body.trim()) return '';
  return `<section class="e-section"><h2>${escapeHtml(title)}</h2>${body}</section>`;
}

function relationsBlock(e: AnyEntity, titles: TitleMap): string {
  if (!e.relations.length) return '';
  const byType = new Map<RelationType, string[]>();
  for (const r of e.relations) {
    const note = r.note ? ` — ${escapeHtml(r.note)}` : '';
    const cite = r.source ? ` <span class="src">[${sourceRef(r.source, undefined, titles)}]</span>` : '';
    const line = `<li>${link(r.target, titles)}${note}${cite}</li>`;
    const arr = byType.get(r.type) ?? [];
    arr.push(line);
    byType.set(r.type, arr);
  }
  const groups = [...byType.entries()]
    .map(([type, lines]) => `<div class="rel-group"><h3>${escapeHtml(type)}</h3><ul>${lines.join('')}</ul></div>`)
    .join('');
  return section('Relations', groups);
}

function backlinksBlock(backlinks: Backlink[], titles: TitleMap): string {
  if (!backlinks.length) return '';
  const items = backlinks
    .map((b) => {
      const note = b.note ? ` — ${escapeHtml(b.note)}` : '';
      return `<li><span class="rel-label">${escapeHtml(b.label)}</span> ${link(b.fromId, titles)}${note}</li>`;
    })
    .join('');
  return section('Referenced by', `<ul class="backlinks">${items}</ul>`);
}

function perspectivesBlock(e: AnyEntity, titles: TitleMap): string {
  if (!e.perspectives || Object.keys(e.perspectives).length === 0) return '';
  const entries = Object.entries(e.perspectives);
  const tabs = entries
    .map(([tid], i) => {
      const label = titles[tid]?.title ?? tid;
      return `<button class="tab${i === 0 ? ' active' : ''}" data-persp="${escapeHtml(tid)}">${escapeHtml(label)}</button>`;
    })
    .join('');
  const panels = entries
    .map(([tid, persp], i) => {
      const srcs = persp.sources.length
        ? `<p class="persp-sources">Sources: ${persp.sources.map((s) => sourceRef(s, undefined, titles)).join('; ')}</p>`
        : '';
      return `<div class="persp-panel${i === 0 ? ' active' : ''}" data-persp="${escapeHtml(tid)}">${md(persp.view)}${srcs}</div>`;
    })
    .join('');
  return section('Perspectives', `<div class="tabs">${tabs}</div><div class="persp-panels">${panels}</div>`);
}

function quotesBlock(e: AnyEntity, titles: TitleMap): string {
  if (!e.quotes.length) return '';
  const items = e.quotes
    .map(
      (q) =>
        `<blockquote class="quote">${escapeHtml(q.text)}<footer>— ${sourceRef(q.source, q.locator, titles)}</footer></blockquote>`,
    )
    .join('');
  return section('Quotations', items);
}

function citationsBlock(e: AnyEntity, titles: TitleMap): string {
  if (!e.citations.length) return '';
  const items = e.citations.map((c) => `<li>${sourceRef(c.source, c.locator, titles)}</li>`).join('');
  return section('Citations', `<ul class="citations">${items}</ul>`);
}

function typeSpecificBlock(e: AnyEntity, titles: TitleMap): string {
  switch (e.type) {
    case 'council': {
      const meta: string[] = [];
      if (e.convenedBy) meta.push(`<p><strong>Convened by:</strong> ${link(e.convenedBy, titles)}</p>`);
      if (e.attendees.length)
        meta.push(`<p><strong>Attendees:</strong> ${e.attendees.map((a) => link(a, titles)).join(', ')}</p>`);
      const canons = e.canons.length
        ? `<h3>Canons</h3><ol class="canons">${e.canons
            .map((c) => {
              const t = c.title ? `<strong>${escapeHtml(c.title)}.</strong> ` : '';
              return `<li value="${typeof c.number === 'number' ? c.number : ''}">${t}${escapeHtml(c.text ?? '')}</li>`;
            })
            .join('')}</ol>`
        : '';
      return section('Council', meta.join('') + canons);
    }
    case 'passage': {
      const parts: string[] = [`<p class="reference">${escapeHtml(e.reference)}</p>`];
      if (e.verseText)
        parts.push(
          `<blockquote class="verse">${escapeHtml(e.verseText)}<footer>${escapeHtml(e.translation ?? '')}</footer></blockquote>`,
        );
      if (e.variants.length)
        parts.push(
          `<h3>Textual variants</h3><ul>${e.variants
            .map((v) => `<li>${escapeHtml(v.note)}${v.witnesses.length ? ` (${v.witnesses.map(escapeHtml).join(', ')})` : ''}</li>`)
            .join('')}</ul>`,
        );
      if (e.interpretationNotes) parts.push(`<h3>Interpretation</h3>${md(e.interpretationNotes)}`);
      return section('Passage', parts.join(''));
    }
    case 'argument': {
      const prem = e.premises.length
        ? `<h3>Premises</h3><ol>${e.premises.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ol>`
        : '';
      const obj = e.objections.length
        ? `<h3>Objections</h3>${e.objections
            .map(
              (o) =>
                `<div class="objection"><p class="obj">${escapeHtml(o.text)}</p>${o.response ? `<p class="resp"><strong>Reply:</strong> ${escapeHtml(o.response)}</p>` : ''}</div>`,
            )
            .join('')}`
        : '';
      return section('Argument', `<p class="claim"><strong>Claim:</strong> ${escapeHtml(e.claim)}</p>${prem}${obj}`);
    }
    case 'source': {
      const rows: string[] = [`<p><strong>Kind:</strong> ${e.kind}</p>`];
      if (e.author) rows.push(`<p><strong>Author:</strong> ${escapeHtml(e.author)}</p>`);
      if (e.edition) rows.push(`<p><strong>Edition:</strong> ${escapeHtml(e.edition)}</p>`);
      rows.push(`<p><strong>Public domain:</strong> ${e.publicDomain ? 'yes' : 'no'}</p>`);
      if (e.url) rows.push(`<p><a href="${escapeHtml(e.url)}" target="_blank" rel="noopener">source link ↗</a></p>`);
      return section('Bibliographic record', rows.join(''));
    }
    case 'place': {
      const rows: string[] = [];
      if (e.modernName) rows.push(`<p><strong>Modern name:</strong> ${escapeHtml(e.modernName)}</p>`);
      if (e.coords) rows.push(`<p><strong>Coordinates:</strong> ${e.coords.lat}, ${e.coords.lon}</p>`);
      return section('Place', rows.join(''));
    }
    case 'text': {
      const rows: string[] = [];
      if (e.author) rows.push(`<p><strong>Author:</strong> ${link(e.author, titles)}</p>`);
      if (e.language) rows.push(`<p><strong>Language:</strong> ${escapeHtml(e.language)}</p>`);
      if (e.composed) rows.push(`<p><strong>Composed:</strong> ${formatDates(e.composed)}</p>`);
      return section('Text', rows.join(''));
    }
    case 'world': {
      const incl = `<p><strong>Layout:</strong> ${e.layout}</p><p><strong>Includes ${e.includes.length}:</strong> ${e.includes
        .map((i) => link(i, titles))
        .join(', ')}</p>`;
      const tour = e.tour.length
        ? `<h3>Tour</h3><ol>${e.tour.map((s) => `<li>${link(s.entity, titles)} — ${escapeHtml(s.text)}</li>`).join('')}</ol>`
        : '';
      const note = `<p class="notice">The 3D scene for this world arrives in Phase 3. For now it lists its entities.</p>`;
      return section('World', incl + tour + note);
    }
    default:
      return '';
  }
}

function render(doc: EntityDoc): string {
  const e = doc.entity;
  const { titles } = doc;
  const dateStr = formatDates(e.dates);
  const draft = e.status === 'draft' ? `<span class="badge draft">draft</span>` : '';
  const aliases = e.aliases.length ? `<p class="aliases">also: ${e.aliases.map(escapeHtml).join(', ')}</p>` : '';
  const places = e.places.length
    ? `<p class="places">📍 ${e.places.map((p) => link(p, titles)).join(', ')}</p>`
    : '';
  const tags = e.tags.length
    ? `<p class="tags">${e.tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</p>`
    : '';

  const deep = doc.deepContent
    ? `<details class="deep"><summary>Deep dive</summary><div class="deep-body">${md(doc.deepContent)}</div></details>`
    : '';

  return `
    <article class="reader">
      <header class="e-head">
        <p class="kicker"><a href="#/">Atlas</a> › <span class="type">${escapeHtml(e.type)}</span> ${draft}
          <a class="graph-link" href="${graphHref(e.id)}">graph ⤳</a></p>
        <h1>${escapeHtml(e.title)}</h1>
        ${dateStr ? `<p class="dates">${escapeHtml(dateStr)}</p>` : ''}
        ${aliases}
        <p class="summary">${escapeHtml(e.summary)}</p>
        ${places}${tags}
      </header>
      ${e.overview ? section('Overview', md(e.overview)) : ''}
      ${deep}
      ${typeSpecificBlock(e, titles)}
      ${perspectivesBlock(e, titles)}
      ${quotesBlock(e, titles)}
      ${relationsBlock(e, titles)}
      ${backlinksBlock(doc.backlinks, titles)}
      ${citationsBlock(e, titles)}
      <section class="e-section study">
        <h2>My notes</h2>
        <div class="study-controls">
          <button id="bm-btn" class="bm">☆ Bookmark</button>
        </div>
        <textarea id="note-box" placeholder="Private notes on this entity (saved locally)…"></textarea>
        <p class="hint">Saved in your browser only (IndexedDB). Phase 5 builds review &amp; quizzes on this.</p>
      </section>
    </article>
  `;
}

function wireInteractivity(container: HTMLElement, id: string): void {
  // Perspective tabs
  const tabs = container.querySelectorAll<HTMLButtonElement>('.tab');
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const key = tab.dataset.persp;
      container.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t === tab));
      container.querySelectorAll<HTMLElement>('.persp-panel').forEach((p) => {
        p.classList.toggle('active', p.dataset.persp === key);
      });
    });
  });

  // Notes
  const box = container.querySelector<HTMLTextAreaElement>('#note-box');
  if (box) {
    void getNote(id).then((t) => (box.value = t));
    let timer: number | undefined;
    box.addEventListener('input', () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void setNote(id, box.value), 400);
    });
  }

  // Bookmark
  const bm = container.querySelector<HTMLButtonElement>('#bm-btn');
  if (bm) {
    const paint = (on: boolean) => {
      bm.textContent = on ? '★ Bookmarked' : '☆ Bookmark';
      bm.classList.toggle('on', on);
    };
    void isBookmarked(id).then(paint);
    bm.addEventListener('click', async () => paint(await toggleBookmark(id)));
  }
}

export async function renderReader(container: HTMLElement, slug: string): Promise<void> {
  container.innerHTML = `<p class="loading">Loading…</p>`;
  let doc: EntityDoc | null;
  try {
    doc = await getEntity(slug);
  } catch (err) {
    container.innerHTML = `<p class="error">Failed to load "${escapeHtml(slug)}": ${escapeHtml(String(err))}</p>`;
    return;
  }
  if (!doc) {
    container.innerHTML = `<div class="notfound"><h1>Not found</h1><p>No entity with id <code>${escapeHtml(
      slug,
    )}</code>.</p><p><a href="#/">← Back to the atlas</a></p></div>`;
    return;
  }
  document.title = `${doc.entity.title} · Study Atlas`;
  container.innerHTML = render(doc);
  wireInteractivity(container, slug);
}
