#!/usr/bin/env node
/* Data-integrity guard for versedata.json.  Run:  node tools/check-data.js
 * Exits non-zero if any invariant the clock engine relies on is broken, so a bad data edit
 * can't ship silently. This is the "build check" that locks the no-blank-minute guarantee. */
var fs = require('fs'), path = require('path');
var d = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'versedata.json'), 'utf8'));

var fail = 0;
function bad(m){ console.error('  FAIL: ' + m); fail++; }

var mins = d.minutes || {}, fb = d.fallback || [], top = d.top || {};
var TOTAL = 12 * 59; // the engine queries h=1..12, m=1..59 (m=0 is the top-of-hour treatment)

// 1) Every slot the engine can query exists; classify pooled vs empty (empty -> graceful fallback).
var pooled = 0, empties = [];
for (var h = 1; h <= 12; h++) {
  for (var m = 1; m <= 59; m++) {
    var k = h + ':' + (m < 10 ? '0' : '') + m, e = mins[k];
    if (e && e.pool && e.pool.length) pooled++; else empties.push(k);
  }
}
if (Object.keys(mins).length !== TOTAL) bad('minutes key count ' + Object.keys(mins).length + ' != ' + TOTAL);
if (pooled + empties.length !== TOTAL) bad('pooled(' + pooled + ') + empty(' + empties.length + ') != ' + TOTAL);

// 2) Declared coverage must match reality.
var cov = (d.meta && d.meta.coverage) || {};
if (cov.filled !== pooled) bad('meta.coverage.filled ' + cov.filled + ' != actual pooled ' + pooled);
if ((cov.hardgap + cov.softgap) !== empties.length) bad('meta hard+soft ' + (cov.hardgap + cov.softgap) + ' != empty ' + empties.length);

// 3) The fallback list must be at least as long as the longest consecutive run of empty minutes,
//    or a gap run would repeat a verse within the same day (the bug this check exists to prevent).
var byH = {};
empties.forEach(function(k){ var p = k.split(':'); (byH[p[0]] = byH[p[0]] || []).push(+p[1]); });
var longest = 0, longestAt = '';
Object.keys(byH).forEach(function(h){
  var ms = byH[h].sort(function(a,b){ return a - b; }), c = 0, prev = -2;
  ms.forEach(function(m){ c = (m === prev + 1) ? c + 1 : 1; prev = m; if (c > longest) { longest = c; longestAt = h + " o'clock"; } });
});
if (fb.length < longest) bad('fallback length ' + fb.length + ' < longest gap run ' + longest + ' (' + longestAt + ') — a gap run would repeat');

// 4) Every hour needs a top-of-hour flagship (topOfHour mode 0 relies on it).
for (var hh = 1; hh <= 12; hh++) if (!(top[hh] && top[hh].flagship)) bad('hour ' + hh + ' missing top.flagship');

// 5) The named safety nets the engine references must exist.
if (!d.blessing) bad('missing blessing');
if (!d.bestill)  bad('missing bestill');

// 6) No pool exceeds pool_max; every pool/fallback entry has the fields the renderer reads.
var pmax = (d.meta && d.meta.pool_max) || 99;
Object.keys(mins).forEach(function(k){
  var e = mins[k]; if (!e.pool) return;
  if (e.pool.length > pmax) bad(k + ' pool ' + e.pool.length + ' > pool_max ' + pmax);
  e.pool.forEach(function(x, i){ if (!x.ref || !x.bk || !x.kjv) bad(k + ' pool[' + i + '] missing ref/bk/kjv'); });
});
fb.forEach(function(x, i){ if (!x.ref || !x.bk || !x.kjv) bad('fallback[' + i + '] missing ref/bk/kjv'); });

if (fail) { console.error('\n' + fail + ' check(s) FAILED'); process.exit(1); }
console.log('All data invariants passed  (pooled ' + pooled + ', gaps ' + empties.length +
            ', longest run ' + longest + ', fallback ' + fb.length + ', flagships 12/12)');
