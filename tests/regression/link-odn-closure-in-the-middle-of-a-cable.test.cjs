/* Regression test (data links 29, 33 and 38; the owner's list of 29 Dec 2026, gap N6). What the user saw: the cable drum ends at DP-A4, so a closure CL-0009 stands there, in the middle of the cable. The closures' list and
   the plan had it; the splicing page, its drawings, the loss budget and the KMZ did not.
   Found: 2026-12-28. Fixed in: Beta 7.83 / 2.45.85.
   The rule (the owner's choice): in a closure in the middle of a cable every fiber is spliced straight on, one splice (0.15 dB) in the loss budget of each NAP whose light passes. It is on the single line, on the detailed
   splicing (STRAIGHT SPLICING) and in the list by pole. One where a cable starts, or at an LCP or a NAP, is as before; several cables through one: the first from the OLT. None: every sheet, splice and loss as before.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and number is made up (_odnnet.cjs, _odnv1.cjs, _odnbig.cjs).
   Run: node --test tests/regression/link-odn-closure-in-the-middle-of-a-cable.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const H = require('./_odnspl.cjs'), V = require('./_odnv1.cjs'), BIG = require('./_odnbig.cjs'), C = require('./_sheetcheck.cjs'), LS = require('../../app/modules/odn/loss.js');
const clo = (m) => ({ box: (id, r) => (m[id] ? { closure: true, closureId: m[id], boq: { ...r.boq, clo: '12C', cloSt: 'New' } } : null) }), loss = (B) => Object.fromEntries(LS.table(B, null, {}, {}).map((x) => [x.z.id, [x.b.n, x.b.db]]));
const words = (o, v, meta) => { const D = H.draw(o, [v], meta); return { D, T: D.sheets.flatMap(H.texts) }; }, spl = (B) => B.splices.reduce((n, s) => n + s.n, 0), stops = (B) => H.X.works(B).flatMap((g) => g.stops), ALL = (B, k) => Object.fromEntries(B.splices.map((s) => [s.name, s.w])) [k];

test('1 and 4. Version 2: CL-0009 and CL-0008 on both drawings, in the list and in the splices; one splice more for the NAPs behind them, no other', () => {
  const B0 = H.plan(), M = clo({ a4: 'CL-0009', b1: 'CL-0008' }), B = H.plan(M), l0 = loss(B0), l = loss(B); assert.deepEqual([l0.L902_N01, l0.L906_N01, l0.L901_N01], [[3, -22.731], [3, -22.72], [3, -22.696]], 'none: as before'); assert.deepEqual([l.L902_N01, l.L906_N01, l.L901_N01], [[4, -22.881], [4, -22.87], [3, -22.696]]);
  for (const v of ['sld', 'detailed']) { const { D, T } = words(M, v); for (const n of ['CL-0009', 'CL-0008']) assert.equal(T.filter((t) => t.split(' · ').includes(n)).length, 1, `${n} once on ${v}`); assert.deepEqual(C.problems(D), []); } assert.deepEqual(words(M, 'detailed').T.filter((t) => /STRAIGHT/.test(t)), ['DP-A4 · STRAIGHT SPLICING', 'DP-B1 · STRAIGHT SPLICING']);
  assert.equal(spl(B) - spl(B0), 24, '12 more for each, on a 12C cable'); assert.deepEqual(ALL(B, 'CL-0009'), { straight: 12 }); assert.deepEqual(stops(B).filter((s) => s.items.some((x) => x.k === 'straight')).map((s) => [s.name, s.at, s.n]), [['CL-0009', 'DP-A4', 12], ['CL-0008', 'DP-B1', 12]]);
});
test('2. Version 1: at DP-A3', () => { const meta = { ver: 1, sp: 2 }, run = (o) => H.X.recompute(H.project({ G: V.net(o) }), { odn: meta }, { A: {} }).plan, a = loss(run(null)).L902_N01, b = loss(run(clo({ a3: 'CL-0009' }))).L902_N01; assert.deepEqual([a, b], [[3, -19.62], [4, -19.77]]); for (const v of ['sld', 'detailed']) { const D = H.draw({ G: V.net(clo({ a3: 'CL-0009' })) }, [v], meta); assert.ok(D.sheets.flatMap(H.texts).some((t) => t.includes('CL-0009')), v); assert.deepEqual(C.problems(D), []); } });
test('3. on the feeder: on both drawings, 72 splices more, one more for every NAP behind it', () => {
  const M = clo({ f1: 'CL-0011', f3: 'CL-0012' }), B0 = H.plan(), B = H.plan(M), l0 = loss(B0), l = loss(B); for (const k of Object.keys(l)) assert.equal(l[k][0] - l0[k][0], /^L906/.test(k) ? 2 : 1, k); assert.equal(spl(B) - spl(B0), 144); for (const v of ['sld', 'detailed']) { const { D, T } = words(M, v); for (const n of ['CL-0011', 'CL-0012']) assert.ok(T.some((t) => t.includes(n)), `${n} on ${v}`); assert.deepEqual(C.problems(D), []); }
});
test('a closure where a cable starts, at an LCP or at a NAP: as before; two cables through one: counted once', () => {
  const B0 = H.plan(), B = H.plan(clo({ a2: 'CL-0021', a3: 'CL-0022' })); assert.deepEqual(loss(B), loss(B0)); assert.equal(spl(B), spl(B0));
  const two = { runs: [{ fid: 'r9', n: 9, size: 12, ex: false, cid: '', path: ['f2', 'a1', 'a4', 'e1'] }], pts: [['e1', 160, 240, { nap: true, boq: { napType: 'NAP 1x16', napSt: 'New' } }]] }, X0 = H.plan(two), X = H.plan({ ...two, ...clo({ a4: 'CL-0009' }) }); assert.equal(spl(X) - spl(X0), 12); assert.equal(X.cables.filter((c) => Object.keys(c.mids).length).length, 1);
});
test('5. the big network with such closures: no words over words, no line through words, as without them', () => {
  const G = BIG.net(), at = { f3a: 'CL-0031', f6a: 'CL-0032', f7a: 'CL-0033' }; let n = 0; G.records.forEach((r) => { if (r.nap || r.closure || r.element !== 'Pole') return; if (!at[r.id] && (!/_\d$/.test(r.id) || n++ % 9)) return; r.closure = true; r.closureId = at[r.id] || `CL-9${String(n).padStart(3, '0')}`; r.boq = { ...r.boq, clo: '12C', cloSt: 'New' }; }); for (const v of ['sld', 'detailed']) { const D = H.draw({ G }, [v]); assert.deepEqual(C.problems(D), [], v); const T = D.sheets.flatMap(H.texts); for (const k of Object.values(at)) assert.ok(T.some((t) => t.includes(k)), `${k} on ${v}`); }
});
