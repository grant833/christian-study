import { getManifest } from '../core/data.js';
import { hrefFor } from '../core/router.js';
import { escapeHtml, formatDates } from '../core/format.js';
import type { Manifest, ManifestItem } from '../core/types.js';

const TYPE_ORDER = [
  'world',
  'tradition',
  'person',
  'council',
  'event',
  'doctrine',
  'text',
  'passage',
  'argument',
  'place',
  'source',
];

function card(item: ManifestItem): string {
  const d = formatDates(item.dates);
  const draft = item.status === 'draft' ? `<span class="badge draft">draft</span>` : '';
  return `<li class="card" data-hay="${escapeHtml(
    (item.title + ' ' + item.aliases.join(' ') + ' ' + item.summary + ' ' + item.tags.join(' ')).toLowerCase(),
  )}">
      <a href="${hrefFor(item.id)}">
        <span class="card-type">${escapeHtml(item.type)}</span>
        <strong>${escapeHtml(item.title)}</strong> ${draft}
        ${d ? `<span class="card-dates">${escapeHtml(d)}</span>` : ''}
        <span class="card-summary">${escapeHtml(item.summary)}</span>
      </a>
    </li>`;
}

export async function renderHome(container: HTMLElement): Promise<void> {
  document.title = 'Study Atlas';
  container.innerHTML = `<p class="loading">Loading atlas…</p>`;
  let manifest: Manifest;
  try {
    manifest = await getManifest();
  } catch (err) {
    container.innerHTML = `<p class="error">Could not load the atlas. Run <code>npm run content</code> first. (${escapeHtml(
      String(err),
    )})</p>`;
    return;
  }

  const groups = TYPE_ORDER.filter((t) => manifest.entities.some((e) => e.type === t))
    .map((t) => {
      const items = manifest.entities.filter((e) => e.type === t);
      return `<section class="group"><h2>${escapeHtml(t)} <span class="count">${items.length}</span></h2>
        <ul class="cards">${items.map(card).join('')}</ul></section>`;
    })
    .join('');

  container.innerHTML = `
    <div class="home">
      <section class="intro">
        <h1>Study Atlas</h1>
        <p>A personal, sourced atlas of Christian history, doctrine, Scripture, and apologetics.
        ${manifest.count} entities loaded. Seed set: Councils &amp; Schisms (Nicaea I → 1054 → Reformation).</p>
        <input id="filter" type="search" placeholder="Filter entities…" autocomplete="off" />
      </section>
      <div id="groups">${groups}</div>
    </div>
  `;

  const filter = container.querySelector<HTMLInputElement>('#filter');
  filter?.addEventListener('input', () => {
    const q = filter.value.trim().toLowerCase();
    container.querySelectorAll<HTMLElement>('.card').forEach((c) => {
      c.style.display = !q || (c.dataset.hay ?? '').includes(q) ? '' : 'none';
    });
    container.querySelectorAll<HTMLElement>('.group').forEach((g) => {
      const anyVisible = [...g.querySelectorAll<HTMLElement>('.card')].some((c) => c.style.display !== 'none');
      g.style.display = anyVisible ? '' : 'none';
    });
  });
}
