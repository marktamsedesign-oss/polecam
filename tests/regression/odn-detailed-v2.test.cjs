/* Regression: an ODN's detailed splicing (Version 2): the ODF in rows of twelve with the ports in use, the feeder's closures, then each leg: its closure with a red dot per splice, its
   NAP boxes with their 1:4 and 1:16, the fibers passing by, unused outputs capped, the second cable above its leg. Whole boxes only: nothing is cut by a sheet, no line runs over words.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner's ODN drawings (session 8); drawn so that every fiber can be followed (as Beta 7.71 for CORE and ACCESS).
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, number and place is made up. */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), H = require('./_odnspl.cjs'), C = require('./_sheetcheck.cjs');
const dots = (D) => D.sheets.reduce((n, s) => n + s.prims.filter((p) => p.k === 'ci' && p.lay === 'SPLICE_NEW' && p.r === 0.62).length, 0);

test('the ODF\'s rows of twelve, the closures, the legs, the boxes; a dot for each splice', () => {
  const D = H.draw(null, ['detailed']), T = D.sheets.flatMap(H.texts), has = (w, n) => assert.equal(T.filter((x) => x === w).length >= (n || 1), true, w); assert.ok(D.sheets.every((s) => s.head === 'SPLICING DETAILS')); ['F1-12', 'F13-24', 'F25-72', 'LEG 1', 'LEG 2', 'SPARE FIBERS, NOT ON A PORT', 'F2-3 ONTO F2-3', 'F14 ONTO F2', 'LEG 1 · ODF PORTS 1-12', 'LEG 2 · ODF PORTS 13-24'].forEach((w) => has(w));
  const used = D.sheets[0].prims.filter((p) => p.k === 'tx' && p.bold && /^\d+$/.test(p.s)).map((p) => p.s); assert.deepEqual(used, ['2', '3', '14'], 'the ports in use'); D.B.naps.forEach((z) => has(z.id)); assert.equal(T.filter((w) => w === '1:4').length, 3); assert.equal(T.filter((w) => w === '1:16').length >= 9, true); assert.equal(T.filter((w) => w === 'CAPPED').length, 3);
  /* every splice of the count: a dot in its box; the feeder's sheet has one per leg at its closure */
  const n = D.B.splices.reduce((t, x) => t + x.n, 0); assert.equal(n, 21); assert.equal(dots(D), n + D.B.legs.length); assert.deepEqual(C.problems(D), []);
});
test('a fiber with its light is drawn alone, the spares side by side; changed by hand: the drawing follows', () => {
  const D = H.draw(null, ['detailed']); assert.ok(H.texts(D.sheets[0]).includes('F4-12'), 'F4 to F12 of the leg: one line'); const A = H.X.setOutFiber(D.B, 'a2:1', 1, 8), E = H.draw(null, ['detailed'], null, A), T = E.sheets.flatMap(H.texts); assert.ok(T.includes('F8') && T.includes('F9-12') && T.includes('F4-7')); assert.equal(dots(E), 23); assert.deepEqual(C.problems(E), []);
});
test('no feed, no light, two lights: drawn as it is, and said in the box', () => {
  const B = H.plan(); let D = H.draw(null, ['detailed'], null, H.X.setJoin(B, 'r2', 2, 2)); assert.ok(D.sheets.flatMap(H.texts).includes('NO FEED')); assert.deepEqual(C.problems(D), []); D = H.draw(null, ['detailed'], null, H.X.setOut(B, 'a2:1', 1, '')); assert.ok(D.sheets.flatMap(H.texts).includes('NO LIGHT')); assert.deepEqual(C.problems(D), []);
});
test('a larger network: whole boxes, each NAP once, each letter at two ends, each SEE SHEET right', () => {
  const D = H.draw({ G: require('./_odnbig.cjs').net() }, ['sld', 'detailed']), det = D.sheets.filter((s) => s.vw === 'det'), all = det.flatMap(H.texts); D.B.naps.forEach((z) => assert.equal(all.filter((w) => w === z.id).length, 1, z.id)); assert.equal(dots({ sheets: det }) >= D.B.splices.reduce((t, x) => t + x.n, 0), true);
  let said = 0; D.B.legs.forEach((g) => { const c = D.B.cab[g.fid], w = `${c.name}_12F / `; const i = D.sheets.findIndex((s) => s.vw === 'det' && H.texts(s).some((x) => x.startsWith(w))) + 1; assert.ok(i > 0, w); const tag = det.flatMap((s) => { const L = H.texts(s), k = L.indexOf(`${c.name}_12F`); return k >= 0 && /SEE SHEET|BELOW/.test(L[k + 3] || '') ? [L[k + 3]] : []; }); assert.equal(tag.length, 1, w); assert.ok(tag[0] === `SEE SHEET ${i}` || tag[0].startsWith('BELOW'), `${w} ${tag} ${i}`); said++; }); assert.equal(said, 10);
  const L = det.flatMap((s) => s.prims.filter((p) => p.k === 'tx' && p.h === 2.6 && /^[A-Z]{1,2}$/.test(p.s) && p.p[1] > 66).map((p) => p.s)), n = {}; /* (above the legend) */ assert.ok(L.length >= 20); L.forEach((w) => { n[w] = (n[w] || 0) + 1; }); Object.entries(n).forEach(([w, k]) => assert.equal(k, 2, 'letter ' + w)); assert.deepEqual(C.problems(D), []);
});
