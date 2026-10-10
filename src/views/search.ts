import { search, type Hit } from '../core/search.js';
import { hrefFor } from '../core/router.js';
import { escapeHtml } from '../core/format.js';

function resultItem(h: Hit): string {
  return `<li class="result">
      <a href="${hrefFor(h.id)}">
        <span class="card-type">${escapeHtml(h.type)}</span>
        <strong>${escapeHtml(h.title)}</strong>
        <span class="card-summary">${escapeHtml(h.summary)}</span>
      </a>
    </li>`;
}

export async function renderSearch(container: HTMLElement, query: string): Promise<void> {
  document.title = query ? `“${query}” · Study Atlas` : 'Search · Study Atlas';
  container.innerHTML = `
    <div class="search-view">
      <h1>Search</h1>
      <input id="s-input" type="search" placeholder="Search the atlas…" value="${escapeHtml(query)}" autocomplete="off" />
      <div id="s-results"><p class="loading">${query ? 'Searching…' : 'Type to search.'}</p></div>
    </div>`;

  const input = container.querySelector<HTMLInputElement>('#s-input')!;
  const results = container.querySelector<HTMLDivElement>('#s-results')!;
  input.focus();
  input.setSelectionRange(input.value.length, input.value.length);

  async function run(q: string): Promise<void> {
    if (!q.trim()) {
      results.innerHTML = `<p class="loading">Type to search.</p>`;
      return;
    }
    try {
      const hits = await search(q);
      results.innerHTML = hits.length
        ? `<p class="count">${hits.length} result${hits.length === 1 ? '' : 's'}</p><ul class="results">${hits
            .map(resultItem)
            .join('')}</ul>`
        : `<p class="loading">No matches for “${escapeHtml(q)}”.</p>`;
    } catch (err) {
      results.innerHTML = `<p class="error">Search failed: ${escapeHtml(String(err))}</p>`;
    }
  }

  let timer: number | undefined;
  input.addEventListener('input', () => {
    window.clearTimeout(timer);
    const q = input.value;
    timer = window.setTimeout(() => {
      // Keep the URL in sync so results are shareable/back-navigable.
      const target = `#/s/${encodeURIComponent(q)}`;
      if (location.hash !== target) history.replaceState(null, '', target);
      void run(q);
    }, 180);
  });

  await run(query);
}
