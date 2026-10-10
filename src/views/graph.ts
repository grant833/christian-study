import cytoscape, { type Core, type ElementDefinition } from 'cytoscape';
import { neighborhood, type Neighborhood } from '../core/graph-data.js';
import { hrefFor, graphHref } from '../core/router.js';
import { getEntity } from '../core/data.js';
import { escapeHtml } from '../core/format.js';
import type { EntityType } from '../core/types.js';

const TYPE_COLOR: Record<EntityType, string> = {
  person: '#4e79a7',
  event: '#e15759',
  council: '#b07aa1',
  doctrine: '#59a14f',
  text: '#edc948',
  passage: '#76b7b2',
  place: '#9c755f',
  tradition: '#f28e2b',
  argument: '#ff9da7',
  source: '#bab0ac',
  world: '#8c6bb1',
};

function toElements(nb: Neighborhood): ElementDefinition[] {
  const nodes: ElementDefinition[] = nb.nodes.map((n) => ({
    data: {
      id: n.id,
      label: n.title,
      color: TYPE_COLOR[n.type] ?? '#888',
      etype: n.type,
      year: n.year ?? '',
      center: n.isCenter ? 1 : 0,
    },
  }));
  const edges: ElementDefinition[] = nb.edges.map((e) => ({
    data: { id: e.id, source: e.source, target: e.target, label: e.type, rtype: e.type },
  }));
  return [...nodes, ...edges];
}

// Cytoscape's style DSL is awkward to type precisely; keep it loose here.
function cyStyle(): cytoscape.StylesheetCSS[] {
  return ([
    {
      selector: 'node',
      style: {
        'background-color': 'data(color)',
        label: 'data(label)',
        'font-size': 9,
        color: '#333',
        'text-wrap': 'wrap',
        'text-max-width': '90px',
        'text-valign': 'bottom',
        'text-margin-y': 2,
        width: 18,
        height: 18,
      },
    },
    { selector: 'node[center = 1]', style: { width: 30, height: 30, 'border-width': 3, 'border-color': '#1f1b16', 'font-size': 11, 'font-weight': 'bold' } },
    { selector: 'node:selected', style: { 'border-width': 3, 'border-color': '#8a5a2b' } },
    {
      selector: 'edge',
      style: {
        width: 1.3,
        'line-color': '#c9bfae',
        'target-arrow-color': '#c9bfae',
        'target-arrow-shape': 'triangle',
        'arrow-scale': 0.8,
        'curve-style': 'bezier',
        label: 'data(label)',
        'font-size': 7,
        color: '#9a8f7c',
        'text-rotation': 'autorotate',
      },
    },
    { selector: '.hidden', style: { display: 'none' } },
  ] as unknown) as cytoscape.StylesheetCSS[];
}

function runLayout(cy: Core): void {
  cy.elements().not('.hidden').layout({ name: 'cose', animate: false, padding: 30 }).run();
}

export async function renderGraph(container: HTMLElement, slug: string): Promise<void> {
  const doc = await getEntity(slug);
  if (!doc) {
    container.innerHTML = `<div class="notfound"><h1>Not found</h1><p>No entity <code>${escapeHtml(slug)}</code> to graph.</p><p><a href="#/">← Atlas</a></p></div>`;
    return;
  }
  document.title = `Graph: ${doc.entity.title} · Study Atlas`;

  let depth = 1;
  container.innerHTML = `
    <div class="graph-view">
      <div class="graph-head">
        <h1>${escapeHtml(doc.entity.title)} <span class="sub">neighborhood</span></h1>
        <p class="graph-links"><a href="${hrefFor(slug)}">← Open in Reader</a></p>
      </div>
      <div class="graph-controls">
        <label>Depth
          <select id="g-depth"><option value="1">1 hop</option><option value="2">2 hops</option></select>
        </label>
        <fieldset id="g-reltypes"><legend>Relations</legend></fieldset>
        <label class="era">Era
          <input id="g-era-min" type="number" placeholder="from" /> –
          <input id="g-era-max" type="number" placeholder="to" />
        </label>
      </div>
      <div id="cy" class="cy"></div>
      <div id="g-info" class="graph-info"></div>
      <p class="hint" id="g-note"></p>
    </div>`;

  const cyEl = container.querySelector<HTMLElement>('#cy')!;
  const relFs = container.querySelector<HTMLFieldSetElement>('#g-reltypes')!;
  const info = container.querySelector<HTMLDivElement>('#g-info')!;
  const note = container.querySelector<HTMLParagraphElement>('#g-note')!;
  const eraMin = container.querySelector<HTMLInputElement>('#g-era-min')!;
  const eraMax = container.querySelector<HTMLInputElement>('#g-era-max')!;
  const depthSel = container.querySelector<HTMLSelectElement>('#g-depth')!;

  let cy: Core | null = null;

  function applyFilters(): void {
    if (!cy) return;
    const active = new Set(
      [...relFs.querySelectorAll<HTMLInputElement>('input:checked')].map((i) => i.value),
    );
    const min = eraMin.value === '' ? -Infinity : Number(eraMin.value);
    const max = eraMax.value === '' ? Infinity : Number(eraMax.value);

    cy.batch(() => {
      cy!.edges().forEach((e) => {
        e.toggleClass('hidden', !active.has(e.data('rtype')));
      });
      cy!.nodes().forEach((n) => {
        const yr = n.data('year');
        const inEra = n.data('center') === 1 || yr === '' || (yr >= min && yr <= max);
        const visibleEdges = n.connectedEdges().not('.hidden').length;
        const keep = inEra && (n.data('center') === 1 || visibleEdges > 0);
        n.toggleClass('hidden', !keep);
      });
    });
    runLayout(cy);
  }

  async function load(): Promise<void> {
    note.textContent = 'Building neighborhood…';
    const nb = await neighborhood(slug, depth);
    if (cy) cy.destroy();
    cy = cytoscape({ container: cyEl, elements: toElements(nb), style: cyStyle(), wheelSensitivity: 0.2 });

    // Relation-type checkboxes from the edges present.
    const types = [...new Set(nb.edges.map((e) => e.type))].sort();
    relFs.innerHTML =
      `<legend>Relations</legend>` +
      (types.length
        ? types
            .map(
              (t) =>
                `<label class="chk"><input type="checkbox" value="${t}" checked /> ${escapeHtml(t)}</label>`,
            )
            .join('')
        : `<span class="hint">no edges</span>`);
    relFs.querySelectorAll('input').forEach((i) => i.addEventListener('change', applyFilters));

    cy.on('tap', 'node', (evt) => {
      const n = evt.target;
      const id = n.id();
      info.innerHTML = `<div class="gi-card">
          <span class="card-type">${escapeHtml(n.data('etype'))}</span>
          <strong>${escapeHtml(n.data('label'))}</strong>
          <span class="gi-actions"><a href="${hrefFor(id)}">Reader</a> · <a href="${graphHref(id)}">Center here</a></span>
        </div>`;
    });

    runLayout(cy);
    note.textContent = `${nb.nodes.length} nodes, ${nb.edges.length} edges${nb.truncated ? ' (truncated)' : ''}. Tap a node for links; drag to pan, scroll to zoom.`;
  }

  depthSel.addEventListener('change', () => {
    depth = Number(depthSel.value);
    void load();
  });
  eraMin.addEventListener('input', applyFilters);
  eraMax.addEventListener('input', applyFilters);

  await load();
}
