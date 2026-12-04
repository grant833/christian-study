/* Resting Word — offline-resilience service worker.
   Network-first for the page so online visitors always get the newest build; the verse database is served
   cache-first (stale-while-revalidate) so a reboot with no network still shows the full clock rather than
   degrading to the built-in seed list. Bump CACHE to force a clean replacement on a breaking change. */
var CACHE = 'rw-cache-v1';
var CORE  = ['./', './index.html', './versedata.json'];

self.addEventListener('install', function(e){
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(CORE).catch(function(){}); }));
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){ return k === CACHE ? null : caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return; // let cross-origin requests (fonts, etc.) pass through untouched

  // Verse database: stale-while-revalidate — serve the cached copy instantly, refresh in the background.
  if (url.pathname.indexOf('versedata.json') >= 0) {
    e.respondWith(caches.open(CACHE).then(function(c){
      return c.match(req, {ignoreSearch:true}).then(function(hit){
        var net = fetch(req).then(function(r){ if (r && r.ok) c.put(req, r.clone()); return r; })
                            .catch(function(){ return null; });
        return hit || net.then(function(r){ return r || c.match('./versedata.json'); });
      });
    }));
    return;
  }

  // Page and everything else same-origin: network-first, fall back to cache only when offline.
  e.respondWith(
    fetch(req).then(function(r){
      if (r && r.ok) { var cp = r.clone(); caches.open(CACHE).then(function(c){ c.put(req, cp); }); }
      return r;
    }).catch(function(){
      return caches.match(req, {ignoreSearch:true}).then(function(m){ return m || caches.match('./index.html'); });
    })
  );
});
