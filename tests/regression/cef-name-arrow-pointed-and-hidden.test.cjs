/* Regression test. The owner, 30 Dec 2026 (photo 3): "allow the user to point the labels arrow where it should be based on user preference. allow also the user to hide the labels arrow (this is applicable to all labels on the plan and CEF)." The CEF plan's part.
   Found: 2026-12-30. Fixed in: Beta 7.86 / 2.45.88.
   The rules (modules/cef/30_core.js labArw): S.lab[<name>].t_<view> [dx, dy] (measured from its item, as its place is): its arrow points there, on the top view (p), each isometric (i0 to i3), the sheets and the DXF; S.lab[<name>].na: no arrow on any view, its words stay. Neither: the drawing as before.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up (_cef.cjs).
   Run: node --test tests/regression/cef-name-arrow-pointed-and-hidden.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), C = require('./_cef.cjs'), E = C.engine(), S0 = C.named(E), D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const look = (S, v) => C.run(E, `(() => { ${v ? 'ARG.iso = ' + (v - 1) + ';' : ''} const r = ${v ? 'buildIso(ARG, { th: 0.5 })' : 'buildTop(ARG, { th: 0.3, labels: true, dims: true })'}; return { v: r.sc ? 'i' + r.sc.k : 'p', labs: (r.labs || []).map((l) => ({ key: l.key, c: l.c, ap: l.ap, tip: l.tip || null })), fl: r.prims.filter((p) => p.k === 'fl' && p.pts.length === 3).map((p) => p.pts[0]), tx: r.prims.filter((p) => p.k === 'tx').map((p) => p.s).sort() }; })()`, S);
for (const v of [0, 1, 2, 3, 4]) test(`${v ? 'isometric ' + v : 'the top view'}: every name's arrow pointed, and hidden`, () => {
  const A = look(S0, v); assert.ok(A.labs.length > 5); const own = A.labs.filter((l) => l.tip); assert.ok(own.length, 'arrows of its own'); let n = 0;
  for (const l of A.labs) { const off = [l.c[0] - l.ap[0], l.c[1] - l.ap[1]], to = [off[0] + 3, off[1] + 3.5], lab = { ...((S0.lab || {})[l.key] || {}), [A.v]: off, ['t_' + A.v]: to }, B = look({ ...S0, lab: { ...S0.lab, [l.key]: lab } }, v), b = B.labs.find((x) => x.key === l.key && x.tip); if (!b) continue; n++; const at = [b.ap[0] + to[0], b.ap[1] + to[1]];
    assert.ok(D(b.tip, at) < 0.01, `${l.key}: ${JSON.stringify([b.tip, at])}`); assert.ok(B.fl.some((q) => D(q, at) < 0.01), `${l.key}: an arrowhead there`);
    const H = look({ ...S0, lab: { ...S0.lab, [l.key]: { ...lab, na: 1 } } }, v), h = H.labs.find((x) => x.key === l.key); assert.ok(h && !h.tip, `${l.key}: hidden`); assert.equal(H.fl.some((q) => D(q, at) < 0.01), false); }
  assert.ok(n >= A.labs.length - 2, `${n} of ${A.labs.length} names`);
  /* the arrows the drawing gives, hidden: the words stay */
  const lab = { ...S0.lab }; own.forEach((l) => { lab[l.key] = { ...(lab[l.key] || {}), na: 1 }; }); const H = look({ ...S0, lab }, v); for (const l of own) { const h = H.labs.filter((x) => x.key === l.key); assert.ok(h.length, `${l.key} still written`); assert.ok(h.every((x) => !x.tip), `${l.key}: no arrow`); } const words = (L) => L.join(' ').split(/\s+/).sort(); assert.deepEqual(words(H.tx), words(A.tx), 'the same words');
});
test('on the sheets too, and a plan with neither draws as before', () => {
  const sheet = (S) => C.run(E, 'buildSheets(ARG, { details: false, photos: false }).map((s) => ({ labs: (s.labs || []).map((l) => ({ key: l.key, v: l.v, ap: l.ap, s: l.s, off: l.off })), fl: s.prims.filter((p) => p.k === \'fl\' && p.pts.length === 3).map((p) => p.pts[0]) }))', S), A = sheet(S0), P = A.find((s) => s.labs.some((l) => l.v === 'p')), l = P.labs.filter((x) => x.v === 'p')[2], to = [l.off[0] - 2.5, l.off[1] - 3];
  const B = sheet({ ...S0, lab: { ...S0.lab, [l.key]: { p: l.off, t_p: to } } }).find((s) => s.labs.some((x) => x.v === 'p')), b = B.labs.find((x) => x.key === l.key && x.v === 'p'), at = [b.ap[0] + to[0] * b.s, b.ap[1] + to[1] * b.s]; assert.ok(B.fl.some((q) => D(q, at) < 0.05), 'the arrow on the sheet'); assert.deepEqual(sheet({ ...S0, lab: { ...S0.lab, zz: {} } }), A);
});
