/* What the owner asked (24 Dec 2026, photos 1 to 7 of the company's Version 1 single line): "under single line diagram of splicing for version1, can we use photo1 model (LCP Number on top, followed by
   fiber assignments for that specific LCP, then LCP model block, NAP model block, NAP ID, number of NAP ports and Pole ID it is attaching to)".
   The rule it guards (modules/odn/spldraw.js, sldLine1): in an LCP's box, from the top down: its number (red), its fiber on the leg and on the feeder (F2-12C, F2-72C), its sign (a green capsule, a
   triangle, a red L4) with its N01's right beside it (two green lines, a triangle, N, the green 16 or 8), the NAP's ID and its ports (red), then the pole: its number on the plan and its ID, "(25) - 0570001",
   and its type under it, "CC". A NAP with no LCP has its own sign alone. What is existing is blue. Nothing stands out of its box, and a pole with no number is written by its ID as before.
   Found: 2026-12-24. Fixed in: Beta 7.75 / 2.45.76.
   Changed on purpose in beta 7.83, the owner (29 Dec 2026): "the NAP on the pole shows 1:16 but on the details splicing it shows 2x1:8 ... it should be 1:16 only": one 1:16 in Version 1 too (odn-v1-nap-is-one-1x16.test.cjs);
   this test's network is one set on two 1:8s, as they all were before.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/odn-v1-single-line-model.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), V = require('./_odnv1.cjs'), C = require('./_sheetcheck.cjs');
const RED = '#d71920', GREEN = '#159947';
/** the box round a NAP's ID, and what stands in it: its words from the top down [words, height, color], its closed lines by colour */
function boxOf(s, id) {
  const T = s.prims.filter((p) => p.k === 'tx' && p.part !== 'title'), t = T.find((p) => p.s === id), R = s.prims.filter((p) => p.k === 'pl' && p.close && p.pts.length === 4 && /^SITE_/.test(p.lay)).map((p) => { const x = p.pts.map((q) => q[0]), y = p.pts.map((q) => q[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y), p.lay]; });
  const b = R.filter((q) => q[0] < t.p[0] && q[2] > t.p[0] && q[1] < t.p[1] && q[3] > t.p[1]).sort((p, q) => (p[2] - p[0]) - (q[2] - q[0]))[0], inn = (x, y) => x > b[0] && x < b[2] && y > b[1] && y < b[3];
  const words = T.filter((p) => inn(p.p[0], p.p[1])).sort((p, q) => q.p[1] - p.p[1] || p.p[0] - q.p[0]), lines = s.prims.filter((p) => p.k === 'pl' && p.close && p.pts.length !== 4 && inn(p.pts[0][0], p.pts[0][1])); return { b, words, lines, say: words.map((p) => p.s) };
}
const at = (B, w) => B.words.find((p) => p.s === w), colour = (p) => (p.col && p.col.rgb) || (/_NEW|FIBER_USED/.test(p.lay) ? RED : /_EXIST/.test(p.lay) ? 'blue' : 'black');
const poles = { a2: { seq: 25, pre: 'CC', poleId: 'CC-0570001' }, d1: { seq: 26, pre: 'CC', poleId: 'DEMO-99-0123' }, a4: { seq: 4, pre: 'WP', poleId: 'WP-0570002' }, a5: { seq: 5, pre: '', poleId: 'NPT' } }, box = (id) => poles[id];

test('an LCP with its N01: the number, its two fibers, the two signs side by side, the NAP, its ports, the pole; in this order and these colours', () => {
  const D = V.draw({ box }, ['sld']); assert.deepEqual(C.problems(D), []); const B = boxOf(D.sheets[0], 'L901_N01');
  const rows = []; B.words.forEach((p) => { const y = p.p[1] + (p.va === 'm' ? 0 : p.h / 2), r = rows.find((q) => Math.abs(q.y - y) < 1); if (r) r.w.push(p); else rows.push({ y, w: [p] }); }); assert.deepEqual(rows.map((r) => r.w.sort((p, q) => p.p[0] - q.p[0]).map((p) => p.s).join(' ')), ['L901', 'F2-12C', 'F2-72C', 'L4 N 16', 'L901_N01', '16 PORTS, 2 × 1:8', '(25) - 0570001', 'CC']);
  assert.deepEqual(['L901', 'F2-12C', 'L4', 'N', '16', 'L901_N01', '16 PORTS, 2 × 1:8', '(25) - 0570001', 'CC'].map((w) => colour(at(B, w))), [RED, 'black', RED, 'black', GREEN, RED, RED, 'black', 'black']);
  /* the signs: one capsule and one triangle for the LCP, two of each for the NAP; green; side by side */
  const cap = B.lines.filter((p) => p.pts.length > 10), tri = B.lines.filter((p) => p.pts.length === 3), mid = (p) => p.pts.reduce((t, q) => t + q[0], 0) / p.pts.length, X = at(B, 'L901_N01').p[0]; assert.deepEqual([cap.filter((p) => mid(p) < X).length, cap.filter((p) => mid(p) > X).length, tri.filter((p) => mid(p) < X).length, tri.filter((p) => mid(p) > X).length], [1, 2, 1, 2]); assert.ok(B.lines.every((p) => colour(p) === GREEN));
  const right = Math.max(...cap.filter((p) => mid(p) < X).flatMap((p) => p.pts.map((q) => q[0]))), left = Math.min(...cap.filter((p) => mid(p) > X).flatMap((p) => p.pts.map((q) => q[0]))); assert.ok(Math.abs(right - left) < 0.3, 'side by side');
});
test('a NAP without an LCP: its own sign alone; 8 ports, an existing one, a pole with another number form, with no type, with no number', () => {
  const D = V.draw({ box: (id, r) => ({ ...(box(id) || {}), ...(id === 'b3' ? { status: 'Existing', boq: { ...r.boq, napSt: '' } } : {}) }) }, ['sld']), s = D.sheets[0], say = (id) => boxOf(s, id).say.join('|'); assert.deepEqual(C.problems(D), []);
  assert.equal(say('L901_N02'), 'N|16|L901_N02|16 PORTS, 2 × 1:8|(26) - DEMO-99-0123|CC'); assert.equal(say('L904_N02'), 'N|8|L904_N02|8 OF 16 ACTIVE|DP-A7'); assert.equal(say('L902_N02'), 'N|16|L902_N02|16 PORTS, 2 × 1:8|(5) - NPT'); assert.match(say('L902_N01'), /\(4\) - 0570002\|WP$/);
  const X = boxOf(s, 'L906_N02'); assert.ok(X.lines.length === 4 && X.lines.every((p) => colour(p) === 'blue')); assert.equal(colour(at(X, 'L906_N02')), 'blue'); assert.equal(X.b[4], 'SITE_EXIST');
});
test('nothing stands out of its box, and the boxes are clear of each other; the legend has the signs it needs', () => {
  const D = V.draw({ box }, ['sld']), s = D.sheets[0], w = V.texts(s); const B = D.B.naps.map((z) => boxOf(s, z.id)); B.forEach((q) => { q.lines.forEach((p) => p.pts.forEach(([x, y]) => assert.ok(x > q.b[0] + 0.8 && x < q.b[2] - 0.8 && y > q.b[1] && y < q.b[3], 'a sign in its box'))); });
  for (let i = 0; i < B.length; i++) for (let j = 0; j < i; j++) { const a = B[i].b, b = B[j].b; assert.ok(a[0] > b[2] + 4 || b[0] > a[2] + 4 || a[1] > b[3] + 4 || b[1] > a[3] + 4, 'boxes 4 mm apart'); }
  for (const t of ['LCP, 1:4', 'NAP OF 16 PORTS', 'NAP OF 16 PORTS, 8 ACTIVE (ONE 1:8)', 'THE POLE’S NUMBER ON THE PLAN']) assert.ok(w.includes(t), t); assert.ok(!V.texts(V.draw(null, ['sld']).sheets[0]).includes('THE POLE’S NUMBER ON THE PLAN'), 'no such row where no pole has a number');
});
