export interface Route {
  name: 'home' | 'entity' | 'notfound';
  slug?: string;
}

export function parseHash(hash: string): Route {
  const h = hash.replace(/^#/, '');
  if (h === '' || h === '/') return { name: 'home' };
  const m = h.match(/^\/e\/([a-z0-9-]+)\/?$/);
  if (m) return { name: 'entity', slug: m[1] };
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
