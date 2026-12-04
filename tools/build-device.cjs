#!/usr/bin/env node
/* Build the on-device app from the demo: inline versedata.json into index.html so the shipped unit runs
 * FULLY OFFLINE (no network ever) and the curated verse data lives inside the app instead of a public URL.
 * Output: dist/device/index.html  — a single self-contained file to load on the panel in kiosk mode.
 * Run:  node tools/build-device.cjs */
var fs = require('fs'), path = require('path');
var root = path.join(__dirname, '..');

var html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
var dataRaw = fs.readFileSync(path.join(root, 'versedata.json'), 'utf8');
JSON.parse(dataRaw); // sanity: refuse to build from malformed data

var MARK = '<!doctype html>';
if (html.indexOf(MARK) < 0) { console.error('ERROR: no <!doctype html> in index.html'); process.exit(1); }

// Guard against a literal "</script>" inside verse text closing our inline tag early. "<\/" is valid in both
// JSON and JS source and parses back to "</", so the data is byte-identical at runtime. Inject right after the
// doctype so window.__VDATA_INLINE is defined before any later script (the engine) runs.
var safe = dataRaw.split('</').join('<\\/');
var inject = MARK + '\n<script id="rw-inline-data">window.__VDATA_INLINE=' + safe + ';window.__KIOSK__=true;</script>';
var out = html.replace(MARK, inject);

if (out.indexOf('__VDATA_INLINE') < 0) { console.error('ERROR: injection failed'); process.exit(1); }

var outDir = path.join(root, 'dist', 'device');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'index.html'), out);
console.log('Built dist/device/index.html  (' + Math.round(out.length / 1024) + ' KB, verse DB inlined, zero network required)');
