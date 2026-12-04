#!/usr/bin/env node
/* Build the on-device app from the demo: inline versedata.json AND the premium fonts into index.html so the
 * shipped unit runs FULLY OFFLINE (no network ever) — the curated verse data lives inside the app instead of
 * a public URL, and the fonts are embedded so the kiosk keeps its premium type instead of degrading to system
 * serif the moment it's offline (the whole point of the device build).
 * Output: dist/device/index.html  — a single self-contained file to load on the panel in kiosk mode.
 * Run:  node tools/build-device.cjs   (run `node tools/gen-device-fonts.js` first if fonts changed) */
var fs = require('fs'), path = require('path');
var root = path.join(__dirname, '..');

var html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
var dataRaw = fs.readFileSync(path.join(root, 'versedata.json'), 'utf8');
JSON.parse(dataRaw); // sanity: refuse to build from malformed data
// Semantic invariant gate: a JSON-valid but broken data file (missing flagship/blessing, a gap run longer
// than the fallback list, a pool over pool_max, an entry missing ref/bk/kjv) would freeze or repeat the
// clock. check-data.js exits non-zero on any such regression; fail the build loudly rather than ship it.
require('child_process').execFileSync('node', [path.join(__dirname, 'check-data.js')], { stdio: 'inherit' });

var fontCssPath = path.join(root, 'tools', 'device-fonts.css');
if (!fs.existsSync(fontCssPath)) {
  console.error('ERROR: tools/device-fonts.css missing. Run `node tools/gen-device-fonts.js` first (see its header).');
  process.exit(1);
}
var fontCss = fs.readFileSync(fontCssPath, 'utf8');

var MARK = '<!doctype html>';
if (html.indexOf(MARK) < 0) { console.error('ERROR: no <!doctype html> in index.html'); process.exit(1); }

// Guard against a literal "</script>" inside verse text closing our inline tag early. "<\/" is valid in both
// JSON and JS source and parses back to "</", so the data is byte-identical at runtime. Inject right after the
// doctype so window.__VDATA_INLINE is defined before any later script (the engine) runs.
var safe = dataRaw.split('</').join('<\\/');
var inject = MARK + '\n<script id="rw-inline-data">window.__VDATA_INLINE=' + safe + ';window.__KIOSK__=true;</script>';
var out = html.replace(MARK, inject);

if (out.indexOf('__VDATA_INLINE') < 0) { console.error('ERROR: injection failed'); process.exit(1); }

// Fonts: replace the Google Fonts <link> with an inline <style> of the embedded faces. The offline unit must
// never reach fonts.googleapis.com (it would hang the fetch and fall back to Georgia). Same slot (head), so
// cascade order is unchanged. "</" in the base64/CSS can't occur, so no script-close guard is needed here.
var LINK_RE = /<link\b[^>]*fonts\.googleapis\.com[^>]*>/i;
if (!LINK_RE.test(out)) { console.error('ERROR: expected Google Fonts <link> not found in index.html — did the markup change?'); process.exit(1); }
out = out.replace(LINK_RE, '<style id="rw-device-fonts">\n' + fontCss + '</style>');

// Verify the device build is truly offline-clean.
if (out.indexOf('fonts.googleapis.com') >= 0) { console.error('ERROR: a googleapis font reference survived'); process.exit(1); }
if (out.indexOf('rw-device-fonts') < 0)       { console.error('ERROR: font embed failed'); process.exit(1); }

var outDir = path.join(root, 'dist', 'device');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'index.html'), out);
console.log('Built dist/device/index.html  (' + Math.round(out.length / 1024) + ' KB — verse DB + fonts inlined, zero network required)');
