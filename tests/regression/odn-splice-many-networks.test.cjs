/* The two splicing drawings of an ODN project on many made-up networks, each unlike the others: one or two legs of two to seven boxes, one to three cables more from any of them, both versions.
   Seen on the owner's Version 2 reference and on such networks: a branch's name off the sheet or across a box, "SEE SHEET 3" on its letter's frame, a line through a splitter, words on words.
   The rule it guards: on every sheet of every one of them, nothing off the sheet, no line through words, no words on words, no line through a splitter; the drawing is always made, and every NAP and every LCP of the network stands on it (a cable from a box on a branch's own row was left out).
   And no two lights are drawn on one line: a branch's feed that ends in an LCP's box, and the LCP's output that rides the same fiber from there on, lay on top of each other (the owner's reference has it). Networks with two lights on one fiber (a fault the app says) are left out of that check.
   The networks come from a number each (a fault says which), so a fault can be drawn again.
   Found: 2026-12-24. Fixed in: Beta 7.73 / 2.45.74.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const H2 = require('./_odnspl.cjs'), H1 = require('./_odnv1.cjs'), C = require('./_sheetcheck.cjs');
const LN = { nap: true, nap2: true, boq: { napType: 'LCP 1x4', napSt: 'New', nap2Type: 'NAP 1x16', nap2St: 'New' } }, NP = { nap: true, boq: { napType: 'NAP 1x16', napSt: 'New' } };
function town(seed, size) {
  let s = seed; const R = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }, pick = (n) => Math.floor(R() * n), pts = [], runs = [], at = []; let id = 0, fid = 0, lc = 0;
  const add = (x, y, k) => { const i = `z${++id}`; pts.push([i, x, y, k]); return i; }, run = (path) => { fid += 1; runs.push({ fid: `x${fid}`, n: 10 + fid, size, ex: false, cid: '', path }); };
  for (let g = 0, legs = 1 + pick(2); g < legs; g++) { const y = 300 + g * 400, p = [g ? 'f4' : 'f2'], L = 2 + pick(6); for (let i = 0; i < L; i++) { const k = i === 0 || (R() < 0.35 && lc < 8) ? LN : NP; if (k === LN) lc++; const q = add(60 + i * 60, y, k); p.push(q); at.push([q, 60 + i * 60, y]); } run(p); }
  for (let b = 0, nb = 1 + pick(3); b < nb; b++) { const [q, x, y] = at[pick(at.length)], L = 1 + pick(5), p = [q], dy = 40 + b * 40; for (let i = 0; i < L; i++) { const k = i === 0 && R() < 0.7 ? LN : NP, a = add(x + 20 + i * 50, y + dy, k); p.push(a); if (R() < 0.3) at.push([a, x + 20 + i * 50, y + dy]); } run(p); }
  return { pts, runs };
}
/** The lit fibers' lines up and down that go through a splitter (a wedge: three corners). */
const through = (s) => { const W = s.prims.filter((p) => p.k === 'pl' && p.pts.length === 3 && p.lay === 'SPLITTER').map((p) => p.pts), V = s.prims.filter((p) => p.k === 'pl' && p.lay === 'FIBER_USED').flatMap((p) => p.pts.slice(1).map((q, n) => [p.pts[n], q])).filter(([a, b]) => Math.abs(a[0] - b[0]) < 0.01 && Math.abs(a[1] - b[1]) > 1);
  return W.filter((t) => { const x = t.map((q) => q[0]), y = t.map((q) => q[1]), ym = (Math.min(...y) + Math.max(...y)) / 2; return V.some(([a, b]) => a[0] > Math.min(...x) + 0.2 && a[0] < Math.max(...x) - 0.05 && Math.min(a[1], b[1]) < ym && Math.max(a[1], b[1]) > ym); }).length; };
/** What the network has and a drawing does not name: its NAPs and LCPs, on the single line (Version 2: an LCP there by its N01's name) and on the detailed splicing. */
const missing = (D) => ['SINGLE LINE DIAGRAM', 'SPLICING DETAILS'].flatMap((t) => { const W = ' ' + D.sheets.map((s) => s.prims.filter((p) => p.k === 'tx').map((p) => p.s)).filter((w) => w.includes(t)).flat().join(' ') + ' '; return D.B.naps.concat(D.B.lcps).filter((z) => z.id && !new RegExp(`[ (]${z.id.replace(/[^A-Za-z0-9_-]/g, '.')}[ ),${D.B.lcps.includes(z) ? '_' : ''}]`, 'i').test(W)).map((z) => `${t}: ${z.id}`); });
/** The lit lines of a sheet that lie on top of each other (more than 0.6 mm of them), each of a drawing of its own. */
const over = (s) => { const L = [], R = []; s.prims.forEach((p, n) => { if (p.k === 'pl' && p.lay === 'FIBER_USED') p.pts.slice(1).forEach((q, i) => L.push([p.pts[i], q, n])); });
  L.forEach(([p, q, n], i) => L.slice(i + 1).forEach(([r, t, m]) => { if (n !== m) for (const a of [0, 1]) { const b = 1 - a; if (Math.abs(p[b] - q[b]) < 0.01 && Math.abs(r[b] - t[b]) < 0.01 && Math.abs(p[b] - r[b]) < 0.15 && Math.min(Math.max(p[a], q[a]), Math.max(r[a], t[a])) - Math.max(Math.min(p[a], q[a]), Math.min(r[a], t[a])) > 0.6) R.push(`${p} to ${q}`); } })); return R; };
const seeds = (n, more) => more.concat(Array.from({ length: n }, (_, i) => 1000 + i * 7919));
for (const [name, H, no, size, more] of [['Version 2', H2, ['r2', 'r4'], 12, [1348521536, 1976413696]], ['Version 1', H1, ['r2', 'r3', 'r4', 'r5'], 6, []], ['Version 1, 12C light cable' /* (beta 7.75: no 6C for a new one) */, H1, ['r2', 'r3', 'r4', 'r5'], 12, []]]) test(`${name}: 150 networks, every sheet clean`, () => {
  let branches = 0, clear = 0; for (const n of seeds(150, more)) { const D = H.draw({ no, ...town(n, size) }, ['sld', 'detailed']); assert.ok(D.sheets.length, `network ${n}`); if (D.B.cables.some((c) => /BRANCH/.test(c.name))) branches++; assert.deepEqual(C.problems(D), [], `network ${n}`); assert.deepEqual(missing(D), [], `network ${n}: not drawn`); D.sheets.forEach((s, i) => assert.equal(through(s), 0, `network ${n}, sheet ${i + 1}: a line through a splitter`)); if (!D.B.issues.some((x) => x.k === 'lights')) { clear++; /* (changed on purpose in Beta 7.76: on Version 2's single line a cable is one line in its box too, the owner's photo 7) */ D.sheets.filter((s) => name !== 'Version 2' || s.vw === 'det').forEach((s, i) => assert.deepEqual(over(s), [], `network ${n}, sheet ${i + 1}: two lights drawn on one line`)); } }
  assert.ok(branches > 60, `with branches: ${branches}`); assert.ok(clear > 60, `with one light on each fiber: ${clear}`);
});
