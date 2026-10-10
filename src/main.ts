import { onRoute, searchHref, type Route } from './core/router.js';

const app = document.getElementById('app')!;
const nav = document.getElementById('site-nav')!;

nav.innerHTML = `
  <form id="nav-search" role="search">
    <input id="nav-q" type="search" placeholder="Search…" aria-label="Search the atlas" autocomplete="off" />
  </form>
  <a href="#/">Atlas</a>`;

const navForm = document.getElementById('nav-search') as HTMLFormElement;
const navQ = document.getElementById('nav-q') as HTMLInputElement;
navForm.addEventListener('submit', (e) => {
  e.preventDefault();
  location.hash = searchHref(navQ.value);
});

// Each view is its own lazy chunk (per the brief: keep bundle size in check).
async function handle(route: Route): Promise<void> {
  window.scrollTo(0, 0);
  switch (route.name) {
    case 'home': {
      const { renderHome } = await import('./views/home.js');
      await renderHome(app);
      break;
    }
    case 'entity': {
      const { renderReader } = await import('./views/reader.js');
      await renderReader(app, route.slug!);
      break;
    }
    case 'graph': {
      const { renderGraph } = await import('./views/graph.js');
      await renderGraph(app, route.slug!);
      break;
    }
    case 'search': {
      const { renderSearch } = await import('./views/search.js');
      if (navQ.value !== route.query) navQ.value = route.query ?? '';
      await renderSearch(app, route.query ?? '');
      break;
    }
    default:
      app.innerHTML = `<div class="notfound"><h1>Not found</h1><p><a href="#/">← Back to the atlas</a></p></div>`;
  }
}

onRoute((route) => {
  void handle(route).catch((err) => {
    app.innerHTML = `<p class="error">${String(err)}</p>`;
  });
});
