import { onRoute, type Route } from './core/router.js';

const app = document.getElementById('app')!;
const nav = document.getElementById('site-nav')!;

nav.innerHTML = `<a href="#/">Atlas</a>`;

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
    default:
      app.innerHTML = `<div class="notfound"><h1>Not found</h1><p><a href="#/">← Back to the atlas</a></p></div>`;
  }
}

onRoute((route) => {
  void handle(route).catch((err) => {
    app.innerHTML = `<p class="error">${String(err)}</p>`;
  });
});
