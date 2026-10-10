export interface Route {
  name: 'home' | 'entity' | 'graph' | 'search' | 'notfound';
  slug?: string;
  query?: string;
}

export function parseHash(hash: string): Route {
  const h = hash.replace(/^#/, '');
  if (h === '' || h === '/') return { name: 'home' };
  const e = h.match(/^\/e\/([a-z0-9-]+)\/?$/);
  if (e) return { name: 'entity', slug: e[1] };
  const g = h.match(/^\/g\/([a-z0-9-]+)\/?$/);
  if (g) return { name: 'graph', slug: g[1] };
  const s = h.match(/^\/s\/(.*)$/);
  if (s) return { name: 'search', query: decodeURIComponent(s[1]) };
  if (h === '/s') return { name: 'search', query: '' };
  return { name: 'notfound' };
}

/** Subscribe to hash changes; fires once immediately for the current URL. */
export function onRoute(handler: (route: Route) => void): void {
  const fire = () => handler(parseHash(location.hash));
  window.addEventListener('hashchange', fire);
  fire();
}

export function hrefFor(slug: string): string {
  return `#/e/${slug}`;
}

export function graphHref(slug: string): string {
  return `#/g/${slug}`;
}

export function searchHref(query: string): string {
  return `#/s/${encodeURIComponent(query)}`;
}
