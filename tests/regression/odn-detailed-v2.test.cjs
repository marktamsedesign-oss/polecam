/* Regression: an ODN's detailed splicing (Version 2): the ODF in rows of twelve with the ports in use, the feeder's closures, then each leg: its closure with a red dot per splice, its
   NAP boxes with their 1:4 and 1:16, the fibers passing by, unused outputs capped, the second cable above its leg. Whole boxes only: nothing is cut by a sheet, no line runs over words.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner's ODN drawings (session 8); drawn so that every fiber can be followed (as Beta 7.71 for CORE and ACCESS).
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, number and place is made up. */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), H = require('./_odnspl.cjs'), C = require('./_sheetcheck.cjs');
const dots = (D) => D.sheets.reduce((n, s) => n + s.prims.filter((p) => p.k === 'ci' && p.lay === 'SPLICE_NEW' && p.r === 0.62).length, 0);

test('the ODF\'s rows of twelve, the closures, the legs, the boxes; a dot for each splice', () => {
  const D = H.draw(null, ['detailed']), T = D.sheets.flatMap(H.texts), has = (w, n) => assert.equal(T.filter((x) => x === w).length >= (n || 1), true, w); assert.ok(D.sheets.every((s) => s.head === 'SPLICING DETAILS')); /* (changed on purpose in Beta 7.76, the owner: "can you show the whole ODF ports here? including the spare": each spare fiber on its port) */ ['F1-12', 'F13-24', 'F25-36', 'F61-72', 'NO CABLE', '1', '72', '144', 'LEG 1', 'LEG 2', 'F2-3 ONTO F2-3', 'F14 ONTO F2', 'LEG 1 · ODF PORTS 1-12', 'LEG 2 · ODF PORTS 13-24'].forEach((w) => has(w));
  const used = D.sheets[0].prims.filter((p) => p.k === 'tx' && p.bold && !p.lk /* (not a leg's number at its cable, Beta 7.76) */ && /^\d+$/.test(p.s)).map((p) => p.s); assert.deepEqual(used, ['2', '3', '14'], 'the ports in use'); D.B.naps.forEach((z) => has(z.id)); assert.equal(T.filter((w) => w === '1:4').length, 3); assert.equal(T.filter((w) => w === '1:16').length >= 9, true); assert.equal(T.filter((w) => w === 'CAPPED').length, 3);
  /* every splice of the count: a dot in its box; the feeder's sheet has one per leg at its closure */
  const n = D.B.splices.reduce((t, x) => t + x.n, 0); assert.equal(n, 21); assert.equal(dots(D), n + D.B.legs.length); assert.deepEqual(C.problems(D), []);
});
test('a fiber with its light is drawn alone, the spares side by side; changed by hand: the drawing follows', () => {
  const D = H.draw(null, ['detailed']); assert.ok(D.sheets.some((s) => H.texts(s).includes('F4-12')), 'F4 to F12 of the leg: one line'); /* (changed on purpose in Beta 7.76: the whole ODF is on the first sheet, the leg may be on the next) */ const A = H.X.setOutFiber(D.B, 'a2:1', 1, 8), E = H.draw(null, ['detailed'], null, A), T = E.sheets.flatMap(H.texts); assert.ok(T.includes('F8') && T.includes('F9-12') && T.includes('F4-7')); assert.equal(dots(E), 23); assert.deepEqual(C.problems(E), []);
});
test('no feed, no light, two lights: drawn as it is, and said in the box', () => {
  const B = H.plan(); let D = H.draw(null, ['detailed'], null, H.X.setJoin(B, 'r2', 2, 2)); assert.ok(D.sheets.flatMap(H.texts).includes('NO FEED')); assert.deepEqual(C.problems(D), []); D = H.draw(null, ['detailed'], null, H.X.setOut(B, 'a2:1', 1, '')); assert.ok(D.sheets.flatMap(H.texts).includes('NO LIGHT')); assert.deepEqual(C.problems(D), []);
});
test('a larger network: whole boxes, each NAP once, each letter at two ends, each SEE SHEET right', () => {
  const D = H.draw({ G: require('./_odnbig.cjs').net() }, ['sld', 'detailed']), det = D.sheets.filter((s) => s.vw === 'det'), all = det.flatMap(H.texts); D.B.naps.forEach((z) => assert.equal(all.filter((w) => w === z.id).length, 1, z.id)); assert.equal(dots({ sheets: det }) >= D.B.splices.reduce((t, x) => t + x.n, 0), true);
  let said = 0; D.B.legs.forEach((g) => { const c = D.B.cab[g.fid], w = `${c.name}_12F / `; const i = D.sheets.findIndex((s) => s.vw === 'det' && H.texts(s).some((x) => x.startsWith(w))) + 1; assert.ok(i > 0, w); const tag = det.flatMap((s) => { const L = H.texts(s), k = L.indexOf(`${c.name}_12F`); return k >= 0 && /SEE SHEET|BELOW/.test(L[k + 3] || '') ? [L[k + 3]] : []; }); assert.equal(tag.length, 1, w); assert.ok(tag[0] === `SEE SHEET ${i}` || tag[0].startsWith('BELOW'), `${w} ${tag} ${i}`); said++; }); assert.equal(said, 10);
  const L = det.flatMap((s) => s.prims.filter((p) => p.k === 'tx' && p.h === 2.6 && /^[A-Z]{1,2}$/.test(p.s) && p.p[1] > 66).map((p) => p.s)), n = {}; /* (above the legend) */ assert.ok(L.length >= 10); /* (20 and more until beta 7.74: on one sheet a row is joined to the next by a line) */ L.forEach((w) => { n[w] = (n[w] || 0) + 1; }); Object.entries(n).forEach(([w, k]) => assert.equal(k, 2, 'letter ' + w)); assert.deepEqual(C.problems(D), []);
});
/** A feeder with five closures, a sub-feeder of one LCP from each; the last goes by a 24F cable that only carries it on to a closure of its own. */
function five() {
  const b = H.W.net(), P = (id, x, y, m) => ({ ...b.records.find((r) => r.id === 'f1'), id, poleId: `DP-${id.toUpperCase()}`, x, y, lat: 7.1 + y / 1e5, lon: 125.6 + x / 1e5, ...(m || {}), boq: (m && m.boq) || {} }), of = (id) => { const r = b.records.find((q) => q.id === id); return { nap: r.nap, nap2: r.nap2, closure: r.closure, closureId: '', boq: r.boq }; }, R = b.records.filter((r) => r.id === 'olt' || r.id === 'odf'), runs = [], path = ['olt'];
  [1, 2, 3, 4, 5].forEach((k) => { const f = `f${k}`, u = `u${k}`, v = `v${k}`; path.push(f); R.push(P(f, k * 120, 0, of('f2')), P(u, k * 120, 120, of('a2')), P(v, k * 120, 180, of('a3'))); if (k === 5) { R.push(P('m', 600, 60, of('f2'))); runs.push({ fid: 'c', n: 9, size: 24, ex: false, cid: '', path: [f, 'm'] }, { fid: 's5', n: 6, size: 12, ex: false, cid: '', path: ['m', u, v] }); } else runs.push({ fid: `s${k}`, n: k + 1, size: 12, ex: false, cid: '', path: [f, u, v] }); });
  return { records: R, runs: [{ fid: 'r1', n: 1, size: 72, ex: false, cid: '', path }].concat(runs) };
}
test('five closures on one feeder: on the ODF\'s own sheet, closer together, not one more sheet for the last; each cable says its sheet', () => {
  const D = H.draw({ G: five() }, ['detailed']), one = H.texts(D.sheets[0]); [1, 2, 3, 4, 5].forEach((k) => assert.ok(one.some((w) => w.includes(`DP-F${k}`)), `DP-F${k} on sheet 1`)); assert.equal(D.sheets.some((s) => H.texts(s).some((w) => /^FROM SHEET/.test(w))), false, 'the feeder is on one sheet'); assert.deepEqual(C.problems(D), []);
  const feeder = D.sheets[0].prims.filter((p) => p.k === 'tx' && /^SUB-FEEDER \d+_\d+F$/.test(p.s)), see = D.sheets[0].prims.filter((p) => p.k === 'tx' && /^(SEE SHEET \d+|BELOW, ON THIS SHEET)$/.test(p.s)); [...new Set(D.B.cables.filter((c) => c.up === 'r1').map((c) => `${c.name.toUpperCase()}_${c.cores}F`))].forEach((n) => { const t = feeder.find((p) => p.s === n); assert.ok(t, n); assert.ok(see.some((q) => Math.abs(q.p[0] - t.p[0]) < 0.1 && t.p[1] - q.p[1] > 0 && t.p[1] - q.p[1] < 9), `${n} says its sheet`); });
  /* the one it says: the 24F's own part, with its name at the head */
  const c = D.B.cab.c, w = `${c.name.toUpperCase()}_24F`, t = feeder.find((p) => p.s === w), q = see.find((x) => Math.abs(x.p[0] - t.p[0]) < 0.1 && t.p[1] - x.p[1] > 0 && t.p[1] - x.p[1] < 9).s, n = /\d+/.exec(q); assert.ok(H.texts(D.sheets[n ? +n[0] - 1 : 0]).some((x) => x.startsWith(`${w} FROM `)), q);
  const from = D.sheets.flatMap(H.texts).map((x) => new RegExp(`OF ${c.name.toUpperCase()} · SHEET (\\d+)$`).exec(x)).filter(Boolean); assert.equal(from.length, 1, 'its leg says where it comes from'); assert.ok(H.texts(D.sheets[+from[0][1] - 1]).some((x) => x.startsWith(`${w} FROM `)), from[0][0]);
});
test('each 1:4 and 1:16 stands inside its box, clear of its sides', () => {
  /* an LCP with its four NAPs on one cable: its own NAP's 1:16 is on the top output */
  const G4 = H.W.net(), a7 = G4.records.find((r) => r.id === 'a7'); G4.records.push({ ...a7, id: 'a8', poleId: 'DP-A8', y: 480, lat: a7.lat + 0.0005 }); G4.runs.find((r) => r.fid === 'r2').path.push('a8');
  [H.draw(null, ['detailed']), H.draw({ G: G4 }, ['detailed']), H.draw({ G: five() }, ['detailed'])].forEach((D) => D.sheets.forEach((s) => { const G = s.prims.filter((p) => p.lay === 'SPLITTER' && p.pts && p.pts.length >= 3 && p.part !== 'title'), xs = (p) => p.pts.map((q) => q[0]), ys = (p) => p.pts.map((q) => q[1]), B = s.prims.filter((p) => p.pts && p.pts.length >= 4 && /^SITE_/.test(p.lay)).map((p) => [Math.min(...xs(p)), Math.min(...ys(p)), Math.max(...xs(p)), Math.max(...ys(p))]);
    G.forEach((p) => { const a = [Math.min(...xs(p)), Math.min(...ys(p)), Math.max(...xs(p)), Math.max(...ys(p))]; B.forEach((b) => { const over = a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]; if (over && b[2] - b[0] < 100) assert.ok(b[3] - a[3] >= 0.4 && a[1] - b[1] >= 0.4, `${s.label}: ${a.map((v) => v.toFixed(1))} in ${b.map((v) => v.toFixed(1))}`); }); }); }));
});
